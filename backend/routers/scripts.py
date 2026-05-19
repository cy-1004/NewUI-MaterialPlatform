import json
import uuid
import os
from typing import Optional
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from db import get_db

router = APIRouter(prefix="/api/scripts", tags=["scripts"])
tasks_router = APIRouter(prefix="/api/tasks", tags=["scripts"])


class ScriptCreate(BaseModel):
    name: str = "Untitled script"
    notes: str = ""
    duration: str = "30s"
    product_id: Optional[str] = None


class ScriptUpdate(BaseModel):
    name: Optional[str] = None
    notes: Optional[str] = None
    status: Optional[str] = None
    duration: Optional[str] = None
    product_id: Optional[str] = None
    hook_strength: Optional[int] = None
    scene_count: Optional[int] = None
    scenes: Optional[list] = None


def _row_to_dict(row) -> dict:
    d = dict(row)
    if isinstance(d.get("scenes"), str):
        try:
            d["scenes"] = json.loads(d["scenes"])
        except Exception:
            d["scenes"] = []
    return d


@tasks_router.get("/{task_id}/scripts")
def list_scripts(task_id: int):
    with get_db() as conn:
        task = conn.execute("SELECT id FROM tasks WHERE id = ?", (task_id,)).fetchone()
        if not task:
            raise HTTPException(404, "Task not found")
        rows = conn.execute(
            "SELECT * FROM scripts WHERE task_id = ? ORDER BY created_at ASC",
            (task_id,)
        ).fetchall()
    return [_row_to_dict(r) for r in rows]


@tasks_router.post("/{task_id}/scripts")
def create_script(task_id: int, body: ScriptCreate):
    with get_db() as conn:
        task = conn.execute("SELECT id FROM tasks WHERE id = ?", (task_id,)).fetchone()
        if not task:
            raise HTTPException(404, "Task not found")
        sid = str(uuid.uuid4())[:8]
        conn.execute(
            """INSERT INTO scripts (id, task_id, name, notes, duration, product_id)
               VALUES (?, ?, ?, ?, ?, ?)""",
            (sid, task_id, body.name, body.notes, body.duration, body.product_id)
        )
        conn.commit()
        row = conn.execute("SELECT * FROM scripts WHERE id = ?", (sid,)).fetchone()
    return _row_to_dict(row)


@router.get("/{script_id}")
def get_script(script_id: str):
    with get_db() as conn:
        row = conn.execute("SELECT * FROM scripts WHERE id = ?", (script_id,)).fetchone()
    if not row:
        raise HTTPException(404, "Script not found")
    return _row_to_dict(row)


@router.put("/{script_id}")
def update_script(script_id: str, body: ScriptUpdate):
    with get_db() as conn:
        row = conn.execute("SELECT id FROM scripts WHERE id = ?", (script_id,)).fetchone()
        if not row:
            raise HTTPException(404, "Script not found")
        updates = body.model_dump(exclude_none=True)
        if "scenes" in updates:
            updates["scenes"] = json.dumps(updates["scenes"], ensure_ascii=False)
        if not updates:
            row = conn.execute("SELECT * FROM scripts WHERE id = ?", (script_id,)).fetchone()
            return _row_to_dict(row)
        updates["updated_at"] = "datetime('now', 'localtime')"
        set_clause = ", ".join(
            f"{k} = datetime('now', 'localtime')" if k == "updated_at" else f"{k} = ?"
            for k in updates
        )
        vals = [v for k, v in updates.items() if k != "updated_at"]
        vals.append(script_id)
        conn.execute(f"UPDATE scripts SET {set_clause} WHERE id = ?", vals)
        conn.commit()
        row = conn.execute("SELECT * FROM scripts WHERE id = ?", (script_id,)).fetchone()
    return _row_to_dict(row)


@router.delete("/{script_id}")
def delete_script(script_id: str):
    with get_db() as conn:
        row = conn.execute("SELECT id FROM scripts WHERE id = ?", (script_id,)).fetchone()
        if not row:
            raise HTTPException(404, "Script not found")
        conn.execute("DELETE FROM scripts WHERE id = ?", (script_id,))
        conn.commit()
    return {"ok": True}


@router.post("/{script_id}/generate")
async def generate_script(script_id: str, request: Request):
    """
    Generate scene content for a script using LLM.
    Returns the updated script with scenes populated.
    This endpoint reads: notes, duration, product_id from the script,
    optionally a trending template (script_reference) from request body.
    """
    with get_db() as conn:
        script_row = conn.execute("SELECT * FROM scripts WHERE id = ?", (script_id,)).fetchone()
        if not script_row:
            raise HTTPException(404, "Script not found")
        script = _row_to_dict(script_row)

        # Fetch product info if linked
        product_info = ""
        if script.get("product_id"):
            prod = conn.execute(
                "SELECT title, description FROM products WHERE id = ?",
                (script["product_id"],)
            ).fetchone()
            if prod:
                product_info = f"Product: {prod['title']}. {prod['description']}"

        # Fetch trending template if provided in body
        body = {}
        try:
            body = await request.json()
        except Exception:
            pass
        template_ref_id = body.get("template_ref_id")
        template_info = ""
        if template_ref_id:
            ref = conn.execute(
                "SELECT title, text_speech, text_visual, text_drama FROM script_references WHERE id = ?",
                (template_ref_id,)
            ).fetchone()
            if ref:
                template_info = f"Reference template: {ref['title']}. Structure: {ref['text_drama']}"

    # Build prompt
    notes = script.get("notes", "")
    duration = script.get("duration", "30s")
    prompt_parts = [
        f"Create a TikTok short video script with {duration} duration.",
    ]
    if product_info:
        prompt_parts.append(product_info)
    if template_info:
        prompt_parts.append(template_info)
    if notes:
        prompt_parts.append(f"User notes: {notes}")
    prompt_parts.append(
        "Return a JSON array of 4-6 scenes. Each scene has: "
        "id (string like 's1'), beat (one of: hook/demo/proof/cta), "
        "title (short), line (voiceover text), notes (director notes)."
        " Only return the JSON array, no other text."
    )
    full_prompt = "\n".join(prompt_parts)

    # Call LLM via OpenRouter
    import httpx
    api_key = os.environ.get("OPENROUTER_API_KEY", "")
    model = os.environ.get("OPENROUTER_MODEL", "google/gemini-flash-1.5")
    if not api_key:
        # Return placeholder scenes if no API key
        scenes = [
            {"id": "s1", "beat": "hook", "title": "Hook", "line": "Opening hook line here.", "notes": "Quick zoom-in."},
            {"id": "s2", "beat": "demo", "title": "Demo", "line": "Product demonstration.", "notes": "Close-up shot."},
            {"id": "s3", "beat": "proof", "title": "Proof", "line": "Social proof or results.", "notes": "Split screen."},
            {"id": "s4", "beat": "cta", "title": "CTA", "line": "Call to action.", "notes": "Text overlay."},
        ]
    else:
        try:
            async with httpx.AsyncClient(timeout=30) as client:
                resp = await client.post(
                    "https://openrouter.ai/api/v1/chat/completions",
                    headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
                    json={
                        "model": model,
                        "messages": [{"role": "user", "content": full_prompt}],
                        "temperature": 0.8,
                    }
                )
                resp.raise_for_status()
                content = resp.json()["choices"][0]["message"]["content"]
                # Extract JSON from response
                import re
                match = re.search(r'\[.*\]', content, re.DOTALL)
                if match:
                    scenes = json.loads(match.group())
                else:
                    scenes = json.loads(content)
        except Exception as e:
            raise HTTPException(500, f"LLM generation failed: {str(e)}")

    # Save scenes to script
    with get_db() as conn:
        conn.execute(
            """UPDATE scripts SET scenes = ?, status = 'ready', scene_count = ?,
               hook_strength = ?, updated_at = datetime('now', 'localtime')
               WHERE id = ?""",
            (json.dumps(scenes, ensure_ascii=False), len(scenes), 85, script_id)
        )
        conn.commit()
        row = conn.execute("SELECT * FROM scripts WHERE id = ?", (script_id,)).fetchone()
    return _row_to_dict(row)
