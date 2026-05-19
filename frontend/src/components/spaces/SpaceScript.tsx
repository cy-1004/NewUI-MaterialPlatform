import { useState, useEffect } from "react"
import { useTranslation } from "react-i18next"
import {
  ChevronLeft, ChevronRight, ChevronDown, ScrollText,
  Copy, Film, Mic, Check, Sparkles
} from "lucide-react"
import { apiFetch } from "@/lib/api"

// ─── Types ───────────────────────────────────────────────────────────────────

interface SubtitleSegment {
  text: string
  time_begin: number
  time_end: number
}

interface NarationItem {
  id: string
  title: string
  content: string
  tts_done: "0" | "1"
  duration: number | null
  uri: string | null
  created_at: string | null
}

interface NarationDetail extends NarationItem {
  audio: string | null
  segments?: SubtitleSegment[]
}

// ── Structured video-project JSON (parsed from naration.content) ──

interface StoryboardScene {
  scene_id: number
  segment_type: string
  time_range: string
  voiceover: string
  visual_description: string
  text_stickers: string[]
  post_production_notes: string
}

interface VideoProjectData {
  metadata: {
    platform: string
    product_name: string
    target_audience: string[]
    estimated_duration: string
    audio_config: {
      bgm_style: string
      audio_priority: string
      voiceover_tone: string
    }
  }
  storyboard: StoryboardScene[]
  publishing_strategy: {
    video_title: string
    hashtags: string[]
    best_posting_time: string
    operation_tips: string
  }
}

interface ParsedNarationContent {
  video_project: VideoProjectData
  score?: number
}

interface Product {
  id: string
  product_id: string
  title: string
  description: string
  category: string
  cover_image: string
}

interface ScriptReference {
  id: number
  origin_url: string
  title: string | null
  mediatype: string | null
  thumbnail: string | null
  text_speech: string | null
  text_drama: string | null
  like_count: number
  view_count: number
}

interface SpaceScriptProps {
  taskId?: number
}

// ─── Beat style helper ────────────────────────────────────────────────────────

function getBeat(segmentType: string) {
  const s = segmentType.toLowerCase()
  if (s.includes("hook") || s.includes("黄金"))
    return { label: "HOOK", accent: "oklch(0.60 0.22 25)", tagBg: "oklch(0.95 0.06 25)", tagText: "oklch(0.42 0.2 25)" }
  if (s.includes("pain") || s.includes("痛点") || s.includes("curiosity") || s.includes("好奇"))
    return { label: "PAIN", accent: "oklch(0.60 0.18 65)", tagBg: "oklch(0.95 0.06 65)", tagText: "oklch(0.42 0.15 65)" }
  if (s.includes("demo") || s.includes("产品") || s.includes("product"))
    return { label: "DEMO", accent: "oklch(0.52 0.18 240)", tagBg: "oklch(0.93 0.06 240)", tagText: "oklch(0.38 0.15 240)" }
  if (s.includes("proof") || s.includes("证明"))
    return { label: "PROOF", accent: "oklch(0.52 0.18 145)", tagBg: "oklch(0.93 0.08 145)", tagText: "oklch(0.36 0.16 145)" }
  if (s.includes("cta") || s.includes("逼单") || s.includes("转化"))
    return { label: "CTA", accent: "oklch(0.52 0.18 290)", tagBg: "oklch(0.93 0.06 290)", tagText: "oklch(0.38 0.15 290)" }
  return { label: "SCENE", accent: "var(--tkmax-teal)", tagBg: "var(--tkmax-teal-50)", tagText: "var(--tkmax-teal-600)" }
}

function tryParseProject(content: string): ParsedNarationContent | null {
  try {
    const obj = JSON.parse(content)
    if (obj?.video_project?.storyboard) return obj as ParsedNarationContent
  } catch { /* not JSON */ }
  return null
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function SpaceScript({ taskId }: SpaceScriptProps) {
  const { t } = useTranslation()

  const [narations, setNarations] = useState<NarationItem[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [detail, setDetail] = useState<NarationDetail | null>(null)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [view, setView] = useState<"scenes" | "voice">("scenes")

  // Right panel state
  const [products, setProducts] = useState<Product[]>([])
  const [references, setReferences] = useState<ScriptReference[]>([])
  const [briefProductId, setBriefProductId] = useState<string | null>(null)
  const [briefTemplateId, setBriefTemplateId] = useState<number | null>(null)
  const [briefDuration, setBriefDuration] = useState("30s")
  const [briefNotes, setBriefNotes] = useState("")
  const [productPickerOpen, setProductPickerOpen] = useState(false)
  const [templatePickerOpen, setTemplatePickerOpen] = useState(false)

  useEffect(() => {
    apiFetch("/api/narations")
      .then((r) => r.json())
      .then((list: NarationItem[]) => {
        setNarations(list)
        if (list.length > 0) setActiveId(list[0].id)
      })
      .catch(console.error)
  }, [])

  useEffect(() => {
    if (!activeId) return
    setLoadingDetail(true)
    setDetail(null)
    apiFetch(`/api/narations/${activeId}`)
      .then((r) => r.json())
      .then((d: NarationDetail) => setDetail(d))
      .catch(console.error)
      .finally(() => setLoadingDetail(false))
  }, [activeId])

  useEffect(() => {
    apiFetch("/api/products").then((r) => r.json()).then(setProducts).catch(() => {})
    apiFetch("/api/script-references").then((r) => r.json()).then(setReferences).catch(() => {})
  }, [])

  const selectedProduct = products.find((p) => p.id === briefProductId) ?? null
  const selectedTemplate = references.find((r) => r.id === briefTemplateId) ?? null

  const handleSendToStoryboard = () => {
    if (!activeId || taskId == null) return
    apiFetch(`/api/tasks/${taskId}/narations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ naration_id: activeId }),
    }).catch(() => {})
  }

  return (
    <div className="flex h-full overflow-hidden" style={{ background: "var(--tkmax-surface)" }}>

      {/* ── Left sidebar ─────────────────────────────────────────────────────── */}
      <aside style={{
        width: sidebarCollapsed ? 40 : 200, flexShrink: 0,
        borderRight: "1px solid var(--tkmax-border)",
        display: "flex", flexDirection: "column",
        background: "var(--tkmax-surface)",
        transition: "width 0.2s ease",
      }}>
        {sidebarCollapsed ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "10px 0", gap: 8 }}>
            <button onClick={() => setSidebarCollapsed(false)} title="Expand" style={iconBtnStyle}>
              <ChevronRight size={13} />
            </button>
            <span style={{ fontSize: 10, color: "var(--tkmax-ink-3)", writingMode: "vertical-rl", marginTop: 4 }}>
              {narations.length}
            </span>
          </div>
        ) : (
          <>
            <div style={{ height: 44, display: "flex", alignItems: "center", gap: 6, padding: "0 10px", borderBottom: "1px solid var(--tkmax-border)", flexShrink: 0 }}>
              <button onClick={() => setSidebarCollapsed(true)} style={iconBtnStyle} title="Collapse">
                <ChevronLeft size={13} />
              </button>
              <span style={{ fontSize: 12, fontWeight: 600, color: "var(--tkmax-ink)" }}>Scripts</span>
              <span style={{ fontSize: 10, color: "var(--tkmax-ink-3)", background: "var(--tkmax-surface-2)", padding: "1px 5px", borderRadius: 6 }}>{narations.length}</span>
            </div>
            <div style={{ flex: 1, overflowY: "auto" }}>
              {narations.length === 0 ? (
                <div style={{ padding: "24px 12px", textAlign: "center", color: "var(--tkmax-ink-3)", fontSize: 12 }}>
                  <ScrollText size={18} style={{ margin: "0 auto 8px", display: "block" }} />
                  No scripts yet
                </div>
              ) : narations.map((n) => {
                const isActive = activeId === n.id
                return (
                  <div
                    key={n.id}
                    onClick={() => { setActiveId(n.id); setView("scenes") }}
                    style={{
                      padding: "9px 10px 8px", cursor: "pointer",
                      background: isActive ? "var(--tkmax-teal-50)" : "transparent",
                      borderLeft: isActive ? "2px solid var(--tkmax-teal)" : "2px solid transparent",
                      transition: "all 0.1s",
                    }}
                  >
                    <div style={{ fontSize: 12, fontWeight: 600, color: isActive ? "var(--tkmax-teal-600)" : "var(--tkmax-ink)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", lineHeight: 1.3 }}>
                      {n.title}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 3 }}>
                      <span style={{
                        display: "inline-block", width: 6, height: 6, borderRadius: "50%", flexShrink: 0,
                        background: n.tts_done === "1" ? "oklch(0.55 0.18 160)" : "oklch(0.7 0.12 80)",
                      }} />
                      <span style={{ fontSize: 10, color: "var(--tkmax-ink-3)" }}>
                        {n.tts_done === "1" ? "TTS ready" : "Draft"}
                        {n.duration != null ? ` · ${n.duration.toFixed(1)}s` : ""}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </aside>

      {/* ── Middle: content area ──────────────────────────────────────────────── */}
      <section style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0, overflow: "hidden" }}>
        {/* Header */}
        <div style={{ flexShrink: 0, borderBottom: "1px solid var(--tkmax-border)" }}>
          {detail ? (
            <>
              <div style={{ padding: "10px 18px 8px", borderBottom: "1px solid oklch(0.92 0.01 195 / 0.6)", display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "var(--tkmax-ink)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", letterSpacing: "-0.01em" }}>
                    {detail.title}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 3 }}>
                    <span style={{
                      fontSize: 10, fontWeight: 700, letterSpacing: "0.04em", textTransform: "uppercase",
                      padding: "1px 6px", borderRadius: 4,
                      background: detail.tts_done === "1" ? "oklch(0.92 0.08 160)" : "oklch(0.94 0.05 80)",
                      color: detail.tts_done === "1" ? "oklch(0.4 0.16 160)" : "oklch(0.5 0.12 80)",
                    }}>
                      {detail.tts_done === "1" ? "TTS Ready" : "Draft"}
                    </span>
                    {detail.duration != null && (
                      <span style={{ fontSize: 11, color: "var(--tkmax-ink-3)" }}>{detail.duration.toFixed(1)}s</span>
                    )}
                  </div>
                </div>
              </div>
              <div style={{ height: 40, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 16px", gap: 10 }}>
                <div style={{ display: "flex", background: "var(--tkmax-surface-2)", border: "1px solid var(--tkmax-border)", borderRadius: 8, padding: 2, gap: 1 }}>
                  {(["scenes", "voice"] as const).map((v) => (
                    <button key={v} onClick={() => setView(v)} style={{
                      display: "flex", alignItems: "center", gap: 4,
                      padding: "4px 10px", borderRadius: 6, fontSize: 11, fontWeight: 500,
                      background: view === v ? "var(--tkmax-surface)" : "transparent",
                      color: view === v ? "var(--tkmax-ink)" : "var(--tkmax-ink-3)",
                      border: "none", cursor: "pointer",
                      boxShadow: view === v ? "var(--tkmax-shadow-sm)" : "none",
                      transition: "all 0.12s",
                    }}>
                      {v === "scenes" ? <ScrollText size={11} /> : <Mic size={11} />}
                      {v === "scenes" ? "Scenes" : "Voice · Direction"}
                    </button>
                  ))}
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                  <button
                    onClick={() => detail && navigator.clipboard.writeText(detail.content).catch(() => {})}
                    style={smBtnStyle}
                  >
                    <Copy size={11} /> Copy
                  </button>
                  {detail.tts_done === "1" && detail.uri && taskId != null && (
                    <button
                      onClick={handleSendToStoryboard}
                      style={{ ...smBtnStyle, background: "var(--tkmax-teal)", color: "white", border: "none" }}
                    >
                      <Film size={11} /> Send to Storyboard
                    </button>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div style={{ height: 44, display: "flex", alignItems: "center", padding: "0 18px" }}>
              <span style={{ fontSize: 13, color: "var(--tkmax-ink-3)" }}>
                {narations.length === 0 ? t("script.noScripts") : t("script.noScriptSelected")}
              </span>
            </div>
          )}
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: "auto", padding: "16px 20px" }}>
          {!detail && !loadingDetail && (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", gap: 12, color: "var(--tkmax-ink-3)", padding: 40 }}>
              <ScrollText size={36} />
              <p style={{ fontSize: 14, textAlign: "center", margin: 0 }}>
                {narations.length === 0 ? "No scripts yet" : "Select a script to view its content"}
              </p>
            </div>
          )}
          {loadingDetail && <NarationLoading />}
          {detail && view === "scenes" && <ScenesView detail={detail} />}
          {detail && view === "voice" && <VoiceView detail={detail} />}
        </div>
      </section>

      {/* ── Right: Script Brief panel ─────────────────────────────────────────── */}
      <aside style={{
        width: 288, flexShrink: 0,
        borderLeft: "1px solid var(--tkmax-border)",
        display: "flex", flexDirection: "column",
        background: "var(--tkmax-surface)",
      }}>
        <div style={{ height: 44, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 14px", borderBottom: "1px solid var(--tkmax-border)", flexShrink: 0 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: "var(--tkmax-ink)" }}>Script Brief</span>
          <span style={{ fontSize: 10, color: "var(--tkmax-ink-3)", background: "var(--tkmax-surface-2)", border: "1px solid var(--tkmax-border)", padding: "2px 7px", borderRadius: 6 }}>AI context</span>
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: "10px 12px", display: "flex", flexDirection: "column", gap: 8 }}>

          {/* Product */}
          <div style={{ border: "1px solid var(--tkmax-border)", borderRadius: 10, overflow: "hidden", background: "var(--tkmax-surface)" }}>
            <div style={{ padding: "8px 10px", display: "flex", alignItems: "center", gap: 6, borderBottom: "1px solid var(--tkmax-border)", background: "var(--tkmax-surface-2)" }}>
              <span style={{ fontSize: 13 }}>📦</span>
              <span style={{ fontSize: 12, fontWeight: 600, color: "var(--tkmax-ink)", flex: 1 }}>{t("script.product")}</span>
              <span style={{ fontSize: 10, color: "var(--tkmax-ink-3)" }}>Optional</span>
            </div>
            {selectedProduct ? (
              <div style={{ padding: "8px 10px", display: "flex", alignItems: "center", gap: 8 }}>
                {selectedProduct.cover_image && (
                  <img src={`/media/${selectedProduct.cover_image}`} alt="" style={{ width: 32, height: 32, borderRadius: 6, objectFit: "cover", flexShrink: 0 }} />
                )}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12, fontWeight: 500, color: "var(--tkmax-ink)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{selectedProduct.title}</div>
                  <div style={{ fontSize: 10, color: "var(--tkmax-ink-3)", marginTop: 1 }}>{selectedProduct.category}</div>
                </div>
                <button onClick={() => setBriefProductId(null)} style={{ ...iconBtnStyle, width: 20, height: 20, fontSize: 11, color: "var(--tkmax-ink-3)" }}>✕</button>
              </div>
            ) : (
              <div style={{ padding: "8px 10px" }}>
                <div style={{ fontSize: 12, color: "var(--tkmax-ink-3)" }}>{t("script.noProductAttached")}</div>
                <div style={{ fontSize: 11, color: "var(--tkmax-ink-4)", marginTop: 2 }}>{t("script.noProductDesc")}</div>
              </div>
            )}
            <button
              onClick={() => { setProductPickerOpen((o) => !o); if (!productPickerOpen) setTemplatePickerOpen(false) }}
              style={{ width: "100%", padding: "6px 10px", display: "flex", alignItems: "center", gap: 4, background: productPickerOpen ? "var(--tkmax-teal-50)" : "transparent", border: "none", borderTop: "1px solid var(--tkmax-border)", cursor: "pointer", fontSize: 11, color: productPickerOpen ? "var(--tkmax-teal-600)" : "var(--tkmax-ink-3)" }}
            >
              <ChevronDown size={11} style={{ transform: productPickerOpen ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.15s" }} />
              {productPickerOpen ? "Collapse" : `Browse products · ${products.length}`}
            </button>
            {productPickerOpen && (
              <div style={{ borderTop: "1px solid var(--tkmax-border)", maxHeight: 220, overflowY: "auto" }}>
                {products.length === 0 ? (
                  <div style={{ padding: "12px 10px", fontSize: 12, color: "var(--tkmax-ink-3)", textAlign: "center" }}>No products</div>
                ) : products.map((p) => (
                  <div key={p.id} onClick={() => { setBriefProductId(p.id === briefProductId ? null : p.id); setProductPickerOpen(false) }}
                    style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 10px", cursor: "pointer", background: briefProductId === p.id ? "var(--tkmax-teal-50)" : "transparent", borderBottom: "1px solid var(--tkmax-border)" }}
                  >
                    {p.cover_image && <img src={`/media/${p.cover_image}`} alt="" style={{ width: 28, height: 28, borderRadius: 5, objectFit: "cover", flexShrink: 0 }} />}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 12, fontWeight: 500, color: "var(--tkmax-ink)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.title}</div>
                      <div style={{ fontSize: 10, color: "var(--tkmax-ink-3)" }}>{p.category}</div>
                    </div>
                    {briefProductId === p.id && <Check size={12} style={{ color: "var(--tkmax-teal)", flexShrink: 0 }} />}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Template */}
          <div style={{ border: "1px solid var(--tkmax-border)", borderRadius: 10, overflow: "hidden", background: "var(--tkmax-surface)" }}>
            <div style={{ padding: "8px 10px", display: "flex", alignItems: "center", gap: 6, borderBottom: "1px solid var(--tkmax-border)", background: "var(--tkmax-surface-2)" }}>
              <span style={{ fontSize: 13 }}>🎬</span>
              <span style={{ fontSize: 12, fontWeight: 600, color: "var(--tkmax-ink)", flex: 1 }}>{t("script.trendingTemplate")}</span>
              <span style={{ fontSize: 10, color: "var(--tkmax-ink-3)" }}>{t("script.trendingOpt")}</span>
            </div>
            {selectedTemplate ? (
              <div style={{ padding: "8px 10px", display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12, fontWeight: 500, color: "var(--tkmax-ink)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{selectedTemplate.title ?? selectedTemplate.origin_url}</div>
                  {selectedTemplate.like_count > 0 && <div style={{ fontSize: 10, color: "var(--tkmax-ink-3)", marginTop: 1 }}>♥ {selectedTemplate.like_count.toLocaleString()}</div>}
                </div>
                <button onClick={() => setBriefTemplateId(null)} style={{ ...iconBtnStyle, width: 20, height: 20, fontSize: 11, color: "var(--tkmax-ink-3)" }}>✕</button>
              </div>
            ) : (
              <div style={{ padding: "8px 10px" }}>
                <div style={{ fontSize: 12, color: "var(--tkmax-ink-3)" }}>No template — free-form script</div>
                <div style={{ fontSize: 11, color: "var(--tkmax-ink-4)", marginTop: 2 }}>Pick a trending structure to shape the script, or skip.</div>
              </div>
            )}
            <button
              onClick={() => { setTemplatePickerOpen((o) => !o); if (!templatePickerOpen) setProductPickerOpen(false) }}
              style={{ width: "100%", padding: "6px 10px", display: "flex", alignItems: "center", gap: 4, background: templatePickerOpen ? "var(--tkmax-teal-50)" : "transparent", border: "none", borderTop: "1px solid var(--tkmax-border)", cursor: "pointer", fontSize: 11, color: templatePickerOpen ? "var(--tkmax-teal-600)" : "var(--tkmax-ink-3)" }}
            >
              <ChevronDown size={11} style={{ transform: templatePickerOpen ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.15s" }} />
              {templatePickerOpen ? "Collapse" : `Browse references · ${references.length}`}
            </button>
            {templatePickerOpen && (
              <div style={{ borderTop: "1px solid var(--tkmax-border)", maxHeight: 220, overflowY: "auto" }}>
                {references.length === 0 ? (
                  <div style={{ padding: "12px 10px", fontSize: 12, color: "var(--tkmax-ink-3)", textAlign: "center" }}>No references</div>
                ) : references.map((r) => (
                  <div key={r.id} onClick={() => { setBriefTemplateId(r.id === briefTemplateId ? null : r.id); setTemplatePickerOpen(false) }}
                    style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 10px", cursor: "pointer", background: briefTemplateId === r.id ? "var(--tkmax-teal-50)" : "transparent", borderBottom: "1px solid var(--tkmax-border)" }}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 12, fontWeight: 500, color: "var(--tkmax-ink)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.title ?? r.origin_url}</div>
                      {r.like_count > 0 && <div style={{ fontSize: 10, color: "var(--tkmax-ink-3)" }}>♥ {r.like_count.toLocaleString()}</div>}
                    </div>
                    {briefTemplateId === r.id && <Check size={12} style={{ color: "var(--tkmax-teal)", flexShrink: 0 }} />}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Bottom: duration + notes + generate */}
        <div style={{ padding: "10px 12px", borderTop: "1px solid var(--tkmax-border)", display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ fontSize: 11, color: "var(--tkmax-ink-3)", flexShrink: 0 }}>Duration</span>
            <div style={{ display: "flex", gap: 4, flex: 1 }}>
              {["15s", "30s", "60s"].map((d) => (
                <button key={d} onClick={() => setBriefDuration(d)} style={{
                  flex: 1, padding: "4px 0", borderRadius: 6, fontSize: 11, fontWeight: 500, cursor: "pointer",
                  border: "1px solid",
                  borderColor: briefDuration === d ? "var(--tkmax-teal)" : "var(--tkmax-border)",
                  background: briefDuration === d ? "var(--tkmax-teal-50)" : "transparent",
                  color: briefDuration === d ? "var(--tkmax-teal-600)" : "var(--tkmax-ink-3)",
                  transition: "all 0.1s",
                }}>
                  {d}
                </button>
              ))}
            </div>
          </div>
          <textarea
            value={briefNotes}
            onChange={(e) => setBriefNotes(e.target.value)}
            placeholder={t("script.notesPlaceholder")}
            rows={3}
            style={{
              width: "100%", resize: "none",
              border: "1px solid var(--tkmax-border)",
              borderRadius: 10, padding: "8px 10px", fontSize: 12,
              background: "var(--tkmax-surface-2)", color: "var(--tkmax-ink)",
              outline: "none", lineHeight: 1.5,
            }}
          />
          <button style={{
            width: "100%", padding: "10px 0", borderRadius: 10, fontSize: 13, fontWeight: 600,
            background: "var(--tkmax-teal)", color: "white", border: "none", cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
          }}>
            <Sparkles size={14} />
            {t("script.generateNew")}
          </button>
        </div>
      </aside>
    </div>
  )
}

// ─── Loading skeleton ─────────────────────────────────────────────────────────

function NarationLoading() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {[1, 2, 3].map((i) => (
        <div key={i} style={{ padding: "14px 16px", borderRadius: 12, border: "1px solid var(--tkmax-border)", background: "var(--tkmax-surface-2)", animation: "pulse 2s infinite" }}>
          <div style={{ height: 10, background: "var(--tkmax-border)", borderRadius: 6, marginBottom: 8, width: "40%" }} />
          <div style={{ height: 8, background: "var(--tkmax-border)", borderRadius: 6, marginBottom: 6 }} />
          <div style={{ height: 8, background: "var(--tkmax-border)", borderRadius: 6, width: "70%" }} />
        </div>
      ))}
    </div>
  )
}

// ─── Scenes tab — 画面内容 ────────────────────────────────────────────────────
// Shows visual_description, text_stickers, post_production_notes per scene.

function ScenesView({ detail }: { detail: NarationDetail }) {
  const parsed = tryParseProject(detail.content)

  if (!parsed) {
    // Plain text fallback
    const paragraphs = detail.content.split(/\n+/).filter(Boolean)
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {paragraphs.map((p, i) => (
          <div key={i} style={{
            padding: "14px 16px", borderRadius: 12,
            border: "1px solid var(--tkmax-border)",
            background: "var(--tkmax-surface)",
            fontSize: 14, lineHeight: 1.75, color: "var(--tkmax-ink)",
            borderLeft: "3px solid var(--tkmax-teal)",
          }}>
            {p}
          </div>
        ))}
      </div>
    )
  }

  const { metadata, storyboard, publishing_strategy } = parsed.video_project
  const [metaOpen, setMetaOpen] = useState(true)

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>

      {/* Metadata card */}
      <div style={{ borderRadius: 12, border: "1px solid var(--tkmax-border)", overflow: "hidden", background: "var(--tkmax-surface)" }}>
        <button
          onClick={() => setMetaOpen((v) => !v)}
          style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", background: "none", border: "none", cursor: "pointer", textAlign: "left" }}
        >
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: "var(--tkmax-ink)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {metadata.product_name}
            </div>
            <div style={{ fontSize: 11, color: "var(--tkmax-ink-3)", marginTop: 2 }}>
              {metadata.platform} · {metadata.estimated_duration}
            </div>
          </div>
          {parsed.score != null && (
            <span style={{
              fontSize: 11, fontWeight: 700, padding: "3px 9px", borderRadius: 6, flexShrink: 0,
              background: parsed.score >= 8 ? "oklch(0.92 0.1 145)" : parsed.score >= 6 ? "oklch(0.93 0.08 75)" : "oklch(0.93 0.06 25)",
              color: parsed.score >= 8 ? "oklch(0.36 0.16 145)" : parsed.score >= 6 ? "oklch(0.42 0.14 75)" : "oklch(0.42 0.18 25)",
            }}>
              Hook {parsed.score}/10
            </span>
          )}
          <ChevronDown size={14} style={{ color: "var(--tkmax-ink-3)", flexShrink: 0, transform: metaOpen ? "rotate(180deg)" : "none", transition: "transform 0.15s" }} />
        </button>
        {metaOpen && (
          <div style={{ borderTop: "1px solid var(--tkmax-border)", padding: "10px 14px", display: "flex", flexDirection: "column", gap: 8, background: "var(--tkmax-surface-2)" }}>
            <MetaRow icon="🎯" label="Target">
              <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 2 }}>
                {metadata.target_audience.map((a, i) => (
                  <span key={i} style={{ fontSize: 10, padding: "2px 8px", borderRadius: 10, background: "var(--tkmax-surface)", border: "1px solid var(--tkmax-border)", color: "var(--tkmax-ink-2)" }}>{a}</span>
                ))}
              </div>
            </MetaRow>
            <MetaRow icon="🎵" label="BGM">{metadata.audio_config.bgm_style}</MetaRow>
            <MetaRow icon="🔊" label="Audio">{metadata.audio_config.audio_priority}</MetaRow>
          </div>
        )}
      </div>

      {/* Section label */}
      <SectionLabel>{`Storyboard · ${storyboard.length} scenes`}</SectionLabel>

      {/* Scene cards — visual content only */}
      {storyboard.map((scene) => {
        const beat = getBeat(scene.segment_type)
        const hasNotes = scene.post_production_notes
          && !["无", "N/A", "."].includes(scene.post_production_notes.trim())
        return (
          <div key={scene.scene_id} style={{ borderRadius: 12, border: "1px solid var(--tkmax-border)", borderLeft: `3px solid ${beat.accent}`, background: "var(--tkmax-surface)", overflow: "hidden" }}>
            {/* Card header */}
            <div style={{ padding: "8px 14px", borderBottom: "1px solid var(--tkmax-border)", background: "var(--tkmax-surface-2)", display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ width: 22, height: 22, borderRadius: "50%", background: beat.accent, color: "white", display: "grid", placeItems: "center", fontSize: 11, fontWeight: 700, flexShrink: 0 }}>
                {scene.scene_id}
              </span>
              <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.06em", padding: "2px 7px", borderRadius: 5, background: beat.tagBg, color: beat.tagText, flexShrink: 0 }}>
                {beat.label}
              </span>
              <span style={{ flex: 1, fontSize: 12, fontWeight: 600, color: "var(--tkmax-ink)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {scene.segment_type}
              </span>
              <span style={{ fontSize: 10, color: "var(--tkmax-ink-3)", background: "var(--tkmax-surface)", border: "1px solid var(--tkmax-border)", padding: "2px 8px", borderRadius: 6, flexShrink: 0 }}>
                {scene.time_range}
              </span>
            </div>
            {/* Card body — visual only */}
            <div style={{ padding: "12px 14px", display: "flex", flexDirection: "column", gap: 10 }}>
              <div>
                <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.06em", color: "var(--tkmax-ink-3)", marginBottom: 6 }}>📷 DIRECTIONS</div>
                <p style={{ margin: 0, fontSize: 13, color: "var(--tkmax-ink)", lineHeight: 1.7 }}>{scene.visual_description}</p>
              </div>
              {scene.text_stickers.length > 0 && (
                <div>
                  <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.06em", color: "var(--tkmax-ink-3)", marginBottom: 6 }}>📝 TEXT STICKERS</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                    {scene.text_stickers.map((s, i) => (
                      <span key={i} style={{ fontSize: 11, padding: "4px 10px", borderRadius: 6, background: "oklch(0.18 0.02 240)", color: "white", fontWeight: 500, lineHeight: 1.4 }}>
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {hasNotes && (
                <div style={{ padding: "8px 12px", borderRadius: 8, background: "oklch(0.97 0.03 80)", border: "1px solid oklch(0.88 0.07 80)", display: "flex", gap: 8, alignItems: "flex-start" }}>
                  <span style={{ fontSize: 13, flexShrink: 0, marginTop: 1 }}>🎬</span>
                  <p style={{ margin: 0, fontSize: 11, color: "oklch(0.42 0.1 75)", lineHeight: 1.6 }}>{scene.post_production_notes}</p>
                </div>
              )}
            </div>
          </div>
        )
      })}

      {/* Publishing strategy */}
      <SectionLabel top>Publishing Strategy</SectionLabel>
      <div style={{ borderRadius: 12, border: "1px solid var(--tkmax-border)", padding: "14px", background: "var(--tkmax-surface)", display: "flex", flexDirection: "column", gap: 12 }}>
        <div>
          <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.05em", textTransform: "uppercase", color: "var(--tkmax-ink-3)", marginBottom: 4 }}>📝 Title</div>
          <div style={{ fontSize: 13, color: "var(--tkmax-ink)", lineHeight: 1.55 }}>{publishing_strategy.video_title}</div>
        </div>
        <div>
          <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.05em", textTransform: "uppercase", color: "var(--tkmax-ink-3)", marginBottom: 6 }}>🏷 Hashtags</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
            {publishing_strategy.hashtags.map((h, i) => (
              <span key={i} style={{ fontSize: 11, padding: "3px 9px", borderRadius: 20, background: "oklch(0.93 0.06 195 / 0.5)", color: "var(--tkmax-teal-600)", border: "1px solid oklch(0.85 0.07 195)", fontWeight: 500 }}>
                #{h}
              </span>
            ))}
          </div>
        </div>
        <MetaRow icon="⏰" label="Best Time">{publishing_strategy.best_posting_time}</MetaRow>
        <div>
          <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.05em", textTransform: "uppercase", color: "var(--tkmax-ink-3)", marginBottom: 4 }}>💡 Tips</div>
          <div style={{ fontSize: 12, color: "var(--tkmax-ink-2)", lineHeight: 1.65 }}>{publishing_strategy.operation_tips}</div>
        </div>
      </div>
    </div>
  )
}

// ─── Voice tab — 文字口播 ─────────────────────────────────────────────────────
// Shows TTS audio player at top, then voiceover text per scene, then director notes.

function VoiceView({ detail }: { detail: NarationDetail }) {
  const parsed = tryParseProject(detail.content)
  const segments = detail.segments ?? []
  const hasTTS = detail.tts_done === "1" && !!detail.uri

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>

      {/* TTS player section */}
      <div style={{ borderRadius: 12, border: "1px solid var(--tkmax-border)", overflow: "hidden", background: "var(--tkmax-surface)" }}>
        <div style={{ padding: "8px 14px", borderBottom: "1px solid var(--tkmax-border)", background: "var(--tkmax-surface-2)", display: "flex", alignItems: "center", gap: 6 }}>
          <Mic size={13} style={{ color: "var(--tkmax-teal)", flexShrink: 0 }} />
          <span style={{ fontSize: 12, fontWeight: 600, color: "var(--tkmax-ink)" }}>Voice over · TTS Input</span>
          {detail.duration != null && <span style={{ fontSize: 11, color: "var(--tkmax-ink-3)" }}>{detail.duration.toFixed(1)}s</span>}
          <span style={{ marginLeft: "auto", fontSize: 10, fontWeight: 700, padding: "2px 7px", borderRadius: 5,
            background: hasTTS ? "oklch(0.92 0.08 160)" : "oklch(0.94 0.05 80)",
            color: hasTTS ? "oklch(0.4 0.16 160)" : "oklch(0.5 0.12 80)",
          }}>
            {hasTTS ? "Ready" : "Not generated"}
          </span>
        </div>
        <div style={{ padding: "10px 14px", display: "flex", flexDirection: "column", gap: 8 }}>
          {hasTTS ? (
            <>
              <audio controls src={`/media/${detail.uri}`} style={{ width: "100%", height: 36 }} />
              {segments.length > 0 && <SegmentStrip segments={segments} duration={detail.duration} />}
            </>
          ) : (
            <div style={{ padding: "6px 0", fontSize: 12, color: "var(--tkmax-ink-3)" }}>
              No TTS generated yet. Use the backend TTS endpoint to generate audio.
            </div>
          )}
        </div>
      </div>

      {/* Voiceover scripts per scene */}
      {parsed ? (
        <>
          <SectionLabel>{`Voiceover · ${parsed.video_project.storyboard.length} lines`}</SectionLabel>
          {parsed.video_project.storyboard.map((scene) => {
            const beat = getBeat(scene.segment_type)
            return (
              <div key={scene.scene_id} style={{ borderRadius: 12, border: "1px solid var(--tkmax-border)", borderLeft: `3px solid ${beat.accent}`, background: "var(--tkmax-surface)", padding: "12px 14px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 10 }}>
                  <span style={{ width: 20, height: 20, borderRadius: "50%", background: beat.accent, color: "white", display: "grid", placeItems: "center", fontSize: 10, fontWeight: 700, flexShrink: 0 }}>
                    {scene.scene_id}
                  </span>
                  <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.06em", padding: "2px 7px", borderRadius: 5, background: beat.tagBg, color: beat.tagText }}>
                    {beat.label}
                  </span>
                  <span style={{ fontSize: 10, color: "var(--tkmax-ink-3)", marginLeft: "auto" }}>{scene.time_range}</span>
                </div>
                <p style={{ margin: 0, fontSize: 15, color: "var(--tkmax-ink)", lineHeight: 1.8, fontWeight: 400 }}>
                  {scene.voiceover}
                </p>
              </div>
            )
          })}

          {/* Director notes */}
          {parsed.video_project.storyboard.some((s) => s.post_production_notes && !["无", "N/A", "."].includes(s.post_production_notes.trim())) && (
            <>
              <SectionLabel top>Direction notes · for the editor</SectionLabel>
              {parsed.video_project.storyboard
                .filter((s) => s.post_production_notes && !["无", "N/A", "."].includes(s.post_production_notes.trim()))
                .map((scene) => {
                  const beat = getBeat(scene.segment_type)
                  return (
                    <div key={scene.scene_id} style={{ display: "flex", gap: 10, padding: "10px 14px", borderRadius: 10, border: "1px solid var(--tkmax-border)", background: "var(--tkmax-surface)" }}>
                      <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.05em", padding: "2px 6px", borderRadius: 4, background: beat.tagBg, color: beat.tagText, flexShrink: 0, height: "fit-content", marginTop: 2 }}>
                        {beat.label}
                      </span>
                      <p style={{ margin: 0, fontSize: 12, color: "var(--tkmax-ink-2)", lineHeight: 1.65 }}>
                        {scene.post_production_notes}
                      </p>
                    </div>
                  )
                })}
            </>
          )}
        </>
      ) : (
        // Plain text fallback for non-structured content
        segments.length > 0 ? (
          <>
            <SectionLabel>{`Segments · ${segments.length}`}</SectionLabel>
            {segments.map((seg, i) => (
              <div key={i} style={{ display: "flex", gap: 10, padding: "8px 12px", borderRadius: 10, border: "1px solid var(--tkmax-border)", background: "var(--tkmax-surface)" }}>
                <span style={{ fontSize: 11, color: "var(--tkmax-ink-3)", width: 18, flexShrink: 0, paddingTop: 2 }}>{i + 1}</span>
                <p style={{ fontSize: 13, color: "var(--tkmax-ink)", margin: 0, lineHeight: 1.6, flex: 1 }}>{seg.text}</p>
                <span style={{ fontSize: 10, color: "var(--tkmax-ink-3)", flexShrink: 0, paddingTop: 3 }}>
                  {((seg.time_end - seg.time_begin) / 1000).toFixed(1)}s
                </span>
              </div>
            ))}
          </>
        ) : null
      )}
    </div>
  )
}

// ─── Shared helpers ───────────────────────────────────────────────────────────

function SectionLabel({ children, top }: { children: React.ReactNode; top?: boolean }) {
  return (
    <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--tkmax-ink-3)", padding: top ? "6px 2px 0" : "2px 2px 0" }}>
      {children}
    </div>
  )
}

function MetaRow({ icon, label, children }: { icon: string; label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
      <span style={{ fontSize: 12, flexShrink: 0, lineHeight: 1.5 }}>{icon}</span>
      <span style={{ fontSize: 11, fontWeight: 600, color: "var(--tkmax-ink-3)", flexShrink: 0, minWidth: 44, paddingTop: 1 }}>{label}</span>
      <span style={{ fontSize: 11, color: "var(--tkmax-ink-2)", lineHeight: 1.55, flex: 1 }}>{children}</span>
    </div>
  )
}

function SegmentStrip({ segments, duration }: { segments: SubtitleSegment[]; duration?: number | null }) {
  const totalMs = segments[segments.length - 1].time_end
  return (
    <div>
      <div style={{ display: "flex", height: 26, borderRadius: 6, overflow: "hidden", border: "1px solid var(--tkmax-border)", background: "var(--tkmax-surface-2)" }}>
        {segments.map((seg, idx) => {
          const widthPct = ((seg.time_end - seg.time_begin) / totalMs) * 100
          return (
            <div
              key={idx}
              title={`${seg.text} · ${((seg.time_end - seg.time_begin) / 1000).toFixed(1)}s`}
              style={{
                width: `${widthPct}%`, minWidth: 1, height: "100%",
                background: idx % 2 === 0 ? "oklch(0.93 0.06 195 / 0.5)" : "oklch(0.88 0.08 195 / 0.4)",
                borderRight: idx < segments.length - 1 ? "1px solid oklch(0.8 0.08 195 / 0.35)" : "none",
                display: "flex", alignItems: "center", justifyContent: "center", padding: "0 2px", overflow: "hidden",
              }}
            >
              <span style={{ fontSize: 10, color: "oklch(0.35 0.1 195)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", lineHeight: 1 }}>
                {seg.text}
              </span>
            </div>
          )
        })}
      </div>
      <div style={{ fontSize: 10, color: "var(--tkmax-ink-3)", marginTop: 2, textAlign: "right" }}>
        {duration != null ? `${duration.toFixed(1)}s` : ""} · {segments.length} {segments.length === 1 ? "segment" : "segments"}
      </div>
    </div>
  )
}

// ─── Style helpers ────────────────────────────────────────────────────────────

const iconBtnStyle: React.CSSProperties = {
  width: 28, height: 28, borderRadius: 7,
  display: "grid", placeItems: "center",
  border: "none", background: "none", cursor: "pointer",
  color: "var(--tkmax-ink-2)",
}

const smBtnStyle: React.CSSProperties = {
  display: "inline-flex", alignItems: "center", gap: 5,
  padding: "5px 10px", borderRadius: 8, fontSize: 12, fontWeight: 500,
  border: "1px solid var(--tkmax-border)",
  background: "var(--tkmax-surface)",
  color: "var(--tkmax-ink)", cursor: "pointer",
}
