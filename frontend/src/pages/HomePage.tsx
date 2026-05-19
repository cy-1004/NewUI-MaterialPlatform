import { useEffect, useState, useRef, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { Sun, Moon, MoreHorizontal, Plus, ArrowUp, Sparkles, Grid3X3, Clock, ChevronDown, Paperclip, Users, LogOut, LogIn } from "lucide-react"
import { apiFetch } from "@/lib/api"
import { useAuth } from "@/contexts/AuthContext"
import { useTheme } from "@/contexts/ThemeContext"
import { TASK_STAGES } from "@/config/options"

interface Task {
  id: number
  title: string
  description: string
  status: string
  cover_image: string
}

const CATEGORIES = [
  { id: "beauty", emoji: "💄", name: "Beauty" },
  { id: "tech", emoji: "📱", name: "Tech" },
  { id: "food", emoji: "🍔", name: "Food" },
  { id: "fashion", emoji: "👗", name: "Fashion" },
  { id: "fitness", emoji: "💪", name: "Fitness" },
  { id: "home", emoji: "🏠", name: "Home" },
  { id: "pets", emoji: "🐾", name: "Pets" },
  { id: "travel", emoji: "✈️", name: "Travel" },
  { id: "gaming", emoji: "🎮", name: "Gaming" },
]

const DURATIONS = ["15s", "30s", "60s", "90s"]
const STYLES = ["Trending", "Cinematic", "Casual POV", "Unboxing", "Tutorial"]
const SUGGESTIONS = [
  "Unbox a skincare kit",
  "Demo a tech gadget",
  "3 reasons to buy this",
  "Before/after transformation",
  "Day-in-the-life with product",
]

const CARD_GRADIENTS = [
  "linear-gradient(135deg, oklch(0.75 0.12 195) 0%, oklch(0.65 0.15 260) 100%)",
  "linear-gradient(135deg, oklch(0.78 0.14 25) 0%, oklch(0.68 0.18 340) 100%)",
  "linear-gradient(135deg, oklch(0.76 0.13 80) 0%, oklch(0.66 0.16 140) 100%)",
  "linear-gradient(135deg, oklch(0.72 0.16 280) 0%, oklch(0.68 0.13 195) 100%)",
]

const BrandMark = () => (
  <div style={{
    width: 26, height: 26, borderRadius: 7, flexShrink: 0,
    background: "conic-gradient(from 210deg at 50% 50%, oklch(0.68 0.13 195) 0deg, oklch(0.78 0.16 200) 120deg, oklch(0.7 0.13 295) 200deg, oklch(0.72 0.17 0) 280deg, oklch(0.68 0.13 195) 360deg)",
    display: "grid", placeItems: "center",
    color: "white", fontWeight: 800, fontSize: 12,
    boxShadow: "inset 0 0 0 1.5px rgba(255,255,255,0.3)",
  }}>T</div>
)

function DropdownPicker({
  trigger, children, open, onToggle,
}: { trigger: React.ReactNode; children: React.ReactNode; open: boolean; onToggle: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onToggle()
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [open, onToggle])
  return (
    <div ref={ref} style={{ position: "relative" }}>
      {trigger}
      {open && children}
    </div>
  )
}

export default function HomePage() {
  const navigate = useNavigate()
  const { t, i18n } = useTranslation()
  const { theme, toggleTheme } = useTheme()
  const { user, isLoginEnabled, logout } = useAuth()

  const [tasks, setTasks] = useState<Task[]>([])
  const [prompt, setPrompt] = useState("")
  const [selectedCat, setSelectedCat] = useState<string | null>(null)
  const [duration, setDuration] = useState("30s")
  const [style, setStyle] = useState("Trending")
  const [filter, setFilter] = useState("All")
  const [menuOpen, setMenuOpen] = useState(false)
  const [catOpen, setCatOpen] = useState(false)
  const [durOpen, setDurOpen] = useState(false)
  const [styleOpen, setStyleOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    apiFetch("/api/tasks")
      .then((r) => r.json())
      .then(setTasks)
      .catch(console.error)
  }, [])

  useEffect(() => {
    if (!menuOpen) return
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false)
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [menuOpen])

  const handleDelete = useCallback(async (e: React.MouseEvent, taskId: number) => {
    e.stopPropagation()
    if (!window.confirm("确定删除该项目？此操作不可恢复。")) return
    const res = await apiFetch(`/api/tasks/${taskId}`, { method: "DELETE" })
    if (res.ok) setTasks((prev) => prev.filter((t) => t.id !== taskId))
  }, [])

  const handleCreateProject = useCallback(async () => {
    const title = prompt.trim().slice(0, 80) || "Untitled project"
    const res = await apiFetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, description: prompt }),
    })
    if (res.ok) {
      const task: Task = await res.json()
      navigate(`/task/${task.id}/${TASK_STAGES.stages[0].id}`)
    }
  }, [prompt, navigate])

  const handleNewBlankProject = useCallback(async () => {
    const res = await apiFetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Untitled project", description: "" }),
    })
    if (res.ok) {
      const task: Task = await res.json()
      navigate(`/task/${task.id}/${TASK_STAGES.stages[0].id}`)
    }
  }, [navigate])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") handleCreateProject()
  }

  const filtered = filter === "All" ? tasks
    : filter === "Draft" ? tasks.filter((t) => t.status !== "published")
    : tasks.filter((t) => t.status === "published")

  const cat = CATEGORIES.find((c) => c.id === selectedCat)

  const chipStyle: React.CSSProperties = {
    display: "inline-flex", alignItems: "center", gap: 5,
    padding: "5px 10px", borderRadius: 999,
    fontSize: 12, fontWeight: 500,
    border: "1px solid var(--tkmax-border)",
    background: "var(--tkmax-surface)",
    color: "var(--tkmax-ink-2)",
    cursor: "pointer", whiteSpace: "nowrap",
  }

  const chipActiveStyle: React.CSSProperties = {
    ...chipStyle,
    background: "oklch(0.94 0.04 195)",
    borderColor: "var(--tkmax-teal)",
    color: "var(--tkmax-teal-600)",
  }

  return (
    <div style={{ minHeight: "100vh", background: "var(--tkmax-bg)", color: "var(--tkmax-ink)" }}>
      {/* Topbar */}
      <header style={{
        height: 52, display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "0 20px",
        borderBottom: "1px solid var(--tkmax-border)",
        background: "color-mix(in oklch, var(--tkmax-surface) 92%, transparent)",
        backdropFilter: "saturate(1.4) blur(8px)",
        position: "sticky", top: 0, zIndex: 40,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <BrandMark />
          <span style={{ fontWeight: 700, fontSize: 14, color: "var(--tkmax-ink)", letterSpacing: "-0.01em" }}>
            <b>TK</b><em style={{ color: "oklch(0.6 0.14 195)", fontStyle: "normal" }}>Max</em>
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {/* More menu */}
          <div ref={menuRef} style={{ position: "relative" }}>
            <button
              onClick={() => setMenuOpen((o) => !o)}
              style={{
                width: 32, height: 32, borderRadius: 8,
                display: "grid", placeItems: "center",
                border: "1px solid transparent",
                background: "none", color: "var(--tkmax-ink-2)", cursor: "pointer",
              }}
            >
              <MoreHorizontal size={16} />
            </button>
            {menuOpen && (
              <div style={{
                position: "absolute", top: "calc(100% + 6px)", right: 0, zIndex: 50,
                minWidth: 200, background: "var(--tkmax-surface)",
                border: "1px solid var(--tkmax-border)", borderRadius: 12,
                padding: 6, boxShadow: "var(--tkmax-shadow-md)",
              }}>
                {/* Theme toggle */}
                <button
                  onClick={() => { toggleTheme(); setMenuOpen(false) }}
                  style={{
                    display: "flex", alignItems: "center", gap: 10,
                    width: "100%", textAlign: "left",
                    padding: "7px 10px", borderRadius: 8,
                    fontSize: 13, color: "var(--tkmax-ink-1)",
                    background: "transparent", border: "none", cursor: "pointer",
                  }}
                >
                  {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
                  {theme === "dark" ? t("nav.lightMode") : t("nav.darkMode")}
                </button>
                {/* Lang toggle */}
                <button
                  onClick={() => { i18n.changeLanguage(i18n.language === "en" ? "zh" : "en"); setMenuOpen(false) }}
                  style={{
                    display: "flex", alignItems: "center", gap: 10,
                    width: "100%", textAlign: "left",
                    padding: "7px 10px", borderRadius: 8,
                    fontSize: 13, color: "var(--tkmax-ink-1)",
                    background: "transparent", border: "none", cursor: "pointer",
                  }}
                >
                  🌐 {i18n.language === "en" ? "中文" : "English"}
                </button>
                {isLoginEnabled && user?.role === "admin" && (
                  <button
                    onClick={() => { navigate("/admin/users"); setMenuOpen(false) }}
                    style={{
                      display: "flex", alignItems: "center", gap: 10,
                      width: "100%", textAlign: "left",
                      padding: "7px 10px", borderRadius: 8,
                      fontSize: 13, color: "var(--tkmax-ink-1)",
                      background: "transparent", border: "none", cursor: "pointer",
                    }}
                  >
                    <Users size={14} /> {t("nav.users")}
                  </button>
                )}
                {isLoginEnabled && (
                  <>
                    <div style={{ height: 1, background: "var(--tkmax-border)", margin: "4px 6px" }} />
                    {user ? (
                      <button
                        onClick={() => { logout(); navigate("/login"); setMenuOpen(false) }}
                        style={{
                          display: "flex", alignItems: "center", gap: 10,
                          width: "100%", textAlign: "left",
                          padding: "7px 10px", borderRadius: 8,
                          fontSize: 13, color: "var(--tkmax-ink-1)",
                          background: "transparent", border: "none", cursor: "pointer",
                        }}
                      >
                        <LogOut size={14} /> {t("nav.logout")}
                      </button>
                    ) : (
                      <button
                        onClick={() => { navigate("/login"); setMenuOpen(false) }}
                        style={{
                          display: "flex", alignItems: "center", gap: 10,
                          width: "100%", textAlign: "left",
                          padding: "7px 10px", borderRadius: 8,
                          fontSize: 13, color: "var(--tkmax-ink-1)",
                          background: "transparent", border: "none", cursor: "pointer",
                        }}
                      >
                        <LogIn size={14} /> Login
                      </button>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          {/* Avatar */}
          <div style={{
            width: 32, height: 32, borderRadius: 999,
            background: "var(--tkmax-teal)", color: "white",
            display: "grid", placeItems: "center",
            fontSize: 12, fontWeight: 700, cursor: "default",
            flexShrink: 0,
          }}>
            {user?.name ? user.name.slice(0, 2).toUpperCase() : "TK"}
          </div>
        </div>
      </header>

      {/* Main content */}
      <main style={{ maxWidth: 720, margin: "0 auto", padding: "60px 24px 80px" }}>
        {/* Hero */}
        <div style={{ textAlign: "center", marginBottom: 40 }}>
          <div style={{
            display: "inline-flex", alignItems: "center", gap: 6,
            padding: "4px 12px", borderRadius: 999,
            background: "oklch(0.94 0.04 195)",
            border: "1px solid oklch(0.84 0.08 195)",
            fontSize: 12, fontWeight: 500,
            color: "var(--tkmax-teal-600)",
            marginBottom: 20,
          }}>
            <span style={{ width: 6, height: 6, borderRadius: 3, background: "var(--tkmax-teal)", display: "inline-block" }} />
            {t("home.eyebrow")}
          </div>
          <h1 style={{
            fontSize: 40, fontWeight: 800, lineHeight: 1.15,
            letterSpacing: "-0.02em", color: "var(--tkmax-ink)",
            margin: "0 0 16px",
          }}>
            {t("home.title")}<br />
            <em style={{ color: "var(--tkmax-teal-600)", fontStyle: "italic", fontFamily: "var(--tkmax-font-serif)", fontWeight: 400, fontSize: "1.05em" }}>{t("home.titleEm")}</em>{" "}
            {t("home.titleEnd")}
          </h1>
          <p style={{ fontSize: 15, color: "var(--tkmax-ink-2)", lineHeight: 1.6, maxWidth: 520, margin: "0 auto" }}>
            {t("home.subtitle")}
          </p>
        </div>

        {/* Prompt box */}
        <div style={{
          background: "var(--tkmax-surface)",
          border: "1.5px solid var(--tkmax-border)",
          borderRadius: 16,
          boxShadow: "var(--tkmax-shadow-sm)",
          marginBottom: 16,
        }}>
          <textarea
            placeholder={t("home.placeholder")}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={3}
            style={{
              width: "100%", border: "none", outline: "none", resize: "none",
              padding: "16px 16px 12px",
              fontSize: 14, lineHeight: 1.6,
              background: "transparent", color: "var(--tkmax-ink)",
              fontFamily: "inherit",
            }}
          />
          <div style={{
            display: "flex", alignItems: "center", flexWrap: "wrap", gap: 6,
            padding: "10px 12px",
            borderTop: "1px solid var(--tkmax-border)",
          }}>
            {/* Category picker */}
            <DropdownPicker
              open={catOpen}
              onToggle={() => setCatOpen((o) => !o)}
              trigger={
                <button style={selectedCat ? chipActiveStyle : chipStyle} onClick={() => setCatOpen((o) => !o)}>
                  {cat ? <>{cat.emoji} {cat.name}</> : <><Grid3X3 size={12} /> {t("home.category")}</>}
                  <ChevronDown size={11} />
                </button>
              }
            >
              <div style={{
                position: "absolute", top: "calc(100% + 6px)", left: 0, zIndex: 30,
                background: "var(--tkmax-surface)", border: "1px solid var(--tkmax-border)",
                borderRadius: 12, padding: 8, boxShadow: "var(--tkmax-shadow-md)",
                display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 4, minWidth: 240,
              }}>
                {CATEGORIES.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => { setSelectedCat(c.id); setCatOpen(false) }}
                    style={{
                      ...chipStyle, justifyContent: "center",
                      background: selectedCat === c.id ? "oklch(0.94 0.04 195)" : "transparent",
                      borderColor: selectedCat === c.id ? "var(--tkmax-teal)" : "transparent",
                      color: selectedCat === c.id ? "var(--tkmax-teal-600)" : "var(--tkmax-ink-2)",
                    }}
                  >
                    {c.emoji} {c.name}
                  </button>
                ))}
              </div>
            </DropdownPicker>

            {/* Duration picker */}
            <DropdownPicker
              open={durOpen}
              onToggle={() => setDurOpen((o) => !o)}
              trigger={
                <button style={chipStyle} onClick={() => setDurOpen((o) => !o)}>
                  <Clock size={12} /> {duration} <ChevronDown size={11} />
                </button>
              }
            >
              <div style={{
                position: "absolute", top: "calc(100% + 6px)", left: 0, zIndex: 30,
                background: "var(--tkmax-surface)", border: "1px solid var(--tkmax-border)",
                borderRadius: 10, padding: 4, boxShadow: "var(--tkmax-shadow-md)", minWidth: 90,
              }}>
                {DURATIONS.map((d) => (
                  <button
                    key={d}
                    onClick={() => { setDuration(d); setDurOpen(false) }}
                    style={{
                      display: "block", width: "100%", textAlign: "left",
                      padding: "6px 10px", borderRadius: 6, fontSize: 12,
                      background: d === duration ? "var(--tkmax-surface-2)" : "transparent",
                      border: "none", cursor: "pointer", color: "var(--tkmax-ink-1)",
                    }}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </DropdownPicker>

            {/* Style picker */}
            <DropdownPicker
              open={styleOpen}
              onToggle={() => setStyleOpen((o) => !o)}
              trigger={
                <button style={chipStyle} onClick={() => setStyleOpen((o) => !o)}>
                  <Sparkles size={12} /> {style} <ChevronDown size={11} />
                </button>
              }
            >
              <div style={{
                position: "absolute", top: "calc(100% + 6px)", left: 0, zIndex: 30,
                background: "var(--tkmax-surface)", border: "1px solid var(--tkmax-border)",
                borderRadius: 10, padding: 4, boxShadow: "var(--tkmax-shadow-md)", minWidth: 130,
              }}>
                {STYLES.map((s) => (
                  <button
                    key={s}
                    onClick={() => { setStyle(s); setStyleOpen(false) }}
                    style={{
                      display: "block", width: "100%", textAlign: "left",
                      padding: "6px 10px", borderRadius: 6, fontSize: 12,
                      background: s === style ? "var(--tkmax-surface-2)" : "transparent",
                      border: "none", cursor: "pointer", color: "var(--tkmax-ink-1)",
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </DropdownPicker>

            <button style={chipStyle}>
              <Paperclip size={12} /> {t("home.productShot")}
            </button>

            <div style={{ flex: 1 }} />
            <span style={{ fontSize: 11, color: "var(--tkmax-ink-3)" }}>{t("home.cmdEnter")}</span>
            <button
              onClick={handleCreateProject}
              style={{
                width: 32, height: 32, borderRadius: 8,
                display: "grid", placeItems: "center",
                background: prompt.trim() ? "var(--tkmax-teal)" : "var(--tkmax-surface-2)",
                color: prompt.trim() ? "white" : "var(--tkmax-ink-3)",
                border: "none", cursor: prompt.trim() ? "pointer" : "default",
                transition: "all 0.15s",
              }}
            >
              <ArrowUp size={16} />
            </button>
          </div>
        </div>

        {/* Quick suggestions */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 48 }}>
          {SUGGESTIONS.map((s) => (
            <button key={s} onClick={() => setPrompt(s)} style={chipStyle}>
              <Sparkles size={12} /> {s}
            </button>
          ))}
        </div>

        {/* Projects section */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <div>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: "var(--tkmax-ink)", margin: 0 }}>
              {t("home.yourProjects")}
              <span style={{ fontSize: 12, fontWeight: 400, color: "var(--tkmax-ink-3)", marginLeft: 8 }}>
                {tasks.length} {t("home.total")}
              </span>
            </h2>
          </div>
          <div style={{
            display: "flex", gap: 2,
            background: "var(--tkmax-surface-2)",
            border: "1px solid var(--tkmax-border)",
            borderRadius: 8, padding: 3,
          }}>
            {[t("home.allFilter"), t("home.draftFilter"), t("home.doneFilter")].map((label, i) => {
              const key = ["All", "Draft", "Done"][i]
              const isActive = filter === key
              return (
                <button
                  key={key}
                  onClick={() => setFilter(key)}
                  style={{
                    padding: "4px 10px", borderRadius: 5, fontSize: 12, fontWeight: 500,
                    border: "none", cursor: "pointer",
                    background: isActive ? "var(--tkmax-surface)" : "transparent",
                    color: isActive ? "var(--tkmax-ink)" : "var(--tkmax-ink-3)",
                    boxShadow: isActive ? "var(--tkmax-shadow-sm)" : "none",
                    transition: "all 0.15s",
                  }}
                >
                  {label}
                </button>
              )
            })}
          </div>
        </div>

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))",
          gap: 16,
        }}>
          {/* New project card */}
          <div
            onClick={handleNewBlankProject}
            style={{
              aspectRatio: "3 / 4", borderRadius: 12,
              border: "1.5px dashed var(--tkmax-border)",
              display: "flex", flexDirection: "column",
              alignItems: "center", justifyContent: "center", gap: 8,
              cursor: "pointer", transition: "border-color 0.15s, background 0.15s",
              background: "transparent",
            }}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = "var(--tkmax-teal)"; e.currentTarget.style.background = "oklch(0.97 0.02 195)" }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--tkmax-border)"; e.currentTarget.style.background = "transparent" }}
          >
            <div style={{
              width: 36, height: 36, borderRadius: 10,
              background: "var(--tkmax-surface-2)",
              display: "grid", placeItems: "center",
              color: "var(--tkmax-ink-3)",
            }}>
              <Plus size={18} />
            </div>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: "var(--tkmax-ink-2)" }}>{t("home.newProject")}</div>
              <div style={{ fontSize: 11, color: "var(--tkmax-ink-3)", marginTop: 2 }}>{t("home.startScratch")}</div>
            </div>
          </div>

          {filtered.map((task, idx) => (
            <div
              key={task.id}
              onClick={() => navigate(`/task/${task.id}/${TASK_STAGES.stages[0].id}`)}
              style={{
                aspectRatio: "3 / 4", borderRadius: 12,
                overflow: "hidden", cursor: "pointer",
                border: "1px solid var(--tkmax-border)",
                display: "flex", flexDirection: "column",
                position: "relative",
                transition: "transform 0.15s, box-shadow 0.15s",
              }}
              onMouseEnter={(e) => { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.boxShadow = "var(--tkmax-shadow-md)" }}
              onMouseLeave={(e) => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = "none" }}
            >
              {/* Thumbnail */}
              <div style={{ flex: "0 0 65%", position: "relative", overflow: "hidden" }}>
                {task.cover_image ? (
                  <img
                    src={`/media/${task.cover_image}`}
                    alt={task.title}
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                ) : (
                  <div style={{
                    width: "100%", height: "100%",
                    background: CARD_GRADIENTS[idx % CARD_GRADIENTS.length],
                  }} />
                )}
                {/* Overlay */}
                <div style={{
                  position: "absolute", inset: 0,
                  background: "linear-gradient(to top, rgba(0,0,0,0.35) 0%, transparent 50%)",
                }} />
                {/* Status badge */}
                <div style={{
                  position: "absolute", top: 8, left: 8,
                  display: "inline-flex", alignItems: "center", gap: 4,
                  padding: "3px 8px", borderRadius: 999,
                  fontSize: 10, fontWeight: 600,
                  background: "rgba(0,0,0,0.45)", backdropFilter: "blur(4px)",
                  color: "white",
                }}>
                  <span style={{
                    width: 5, height: 5, borderRadius: "50%",
                    background: task.status === "published" ? "oklch(0.6 0.18 160)" : "oklch(0.7 0.15 80)",
                    display: "inline-block",
                  }} />
                  {task.status === "published" ? "Published" : "Draft"}
                </div>
                {/* Delete button */}
                <button
                  onClick={(e) => handleDelete(e, task.id)}
                  style={{
                    position: "absolute", top: 8, right: 8,
                    width: 24, height: 24, borderRadius: 6,
                    background: "rgba(0,0,0,0.45)", backdropFilter: "blur(4px)",
                    border: "none", color: "white", cursor: "pointer",
                    display: "grid", placeItems: "center",
                    opacity: 0, transition: "opacity 0.15s",
                  }}
                  className="delete-btn"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6" /><path d="M14 11v6" /><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                  </svg>
                </button>
              </div>

              {/* Meta */}
              <div style={{
                flex: "0 0 35%", padding: "10px 12px",
                background: "var(--tkmax-surface)",
                display: "flex", flexDirection: "column", justifyContent: "center",
              }}>
                <div style={{
                  fontSize: 13, fontWeight: 600, color: "var(--tkmax-ink)",
                  overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                  marginBottom: 4,
                }}>
                  {task.title}
                </div>
                {task.description && (
                  <div style={{
                    fontSize: 11, color: "var(--tkmax-ink-3)",
                    overflow: "hidden", display: "-webkit-box",
                    WebkitLineClamp: 2, WebkitBoxOrient: "vertical",
                    lineHeight: 1.4,
                  }}>
                    {task.description}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {tasks.length === 0 && (
          <div style={{ textAlign: "center", padding: "48px 0", color: "var(--tkmax-ink-3)" }}>
            <p style={{ fontSize: 14 }}>{t("home.noProjects")}</p>
          </div>
        )}
      </main>

      {/* Hover show delete button via global CSS */}
      <style>{`
        div:hover .delete-btn { opacity: 1 !important; }
      `}</style>
    </div>
  )
}
