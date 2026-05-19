import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { Share2, Download, MoreHorizontal, Sun, Moon, ChevronRight } from "lucide-react"
import { useTheme } from "@/contexts/ThemeContext"
import { TASK_STAGES } from "@/config/options"
import TikTokButtons from "@/components/TikTok/TikTokButtons"

interface TaskNavProps {
  title: string
  activeTabId?: string
  onTabChange: (tabId: string) => void
  onBack: () => void
  showChat: boolean
  onToggleChat: () => void
  onExport?: () => void
}

const BrandMark = () => (
  <div style={{
    width: 26, height: 26, borderRadius: 7, flexShrink: 0,
    background: 'conic-gradient(from 210deg at 50% 50%, oklch(0.68 0.13 195) 0deg, oklch(0.78 0.16 200) 120deg, oklch(0.7 0.13 295) 200deg, oklch(0.72 0.17 0) 280deg, oklch(0.68 0.13 195) 360deg)',
    display: 'grid', placeItems: 'center',
    color: 'white', fontWeight: 800, fontSize: 12,
    boxShadow: 'inset 0 0 0 1.5px rgba(255,255,255,0.3)',
  }}>T</div>
)

export default function TaskNav({
  title,
  activeTabId,
  onTabChange,
  onExport,
}: TaskNavProps) {
  const navigate = useNavigate()
  const { t, i18n } = useTranslation()
  const { theme, toggleTheme } = useTheme()
  const [menuOpen, setMenuOpen] = useState(false)

  const stages = TASK_STAGES.stages

  return (
    <nav style={{
      height: 56, flexShrink: 0,
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '0 16px',
      borderBottom: '1px solid var(--tkmax-border)',
      background: 'color-mix(in oklch, var(--tkmax-surface) 90%, transparent)',
      backdropFilter: 'saturate(1.4) blur(8px)',
      position: 'sticky', top: 0, zIndex: 40,
      gap: 12,
    }}>
      {/* Left: brand + breadcrumb */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: '0 0 auto' }}>
        <BrandMark />
        <span style={{ fontWeight: 700, fontSize: 14, color: 'var(--tkmax-ink)', letterSpacing: '-0.01em' }}>
          <b>TK</b><em style={{ color: 'oklch(0.6 0.14 195)', fontStyle: 'normal' }}>Max</em>
        </span>
        <ChevronRight size={14} style={{ color: 'var(--tkmax-ink-3)', flexShrink: 0 }} />
        <button
          onClick={() => navigate('/')}
          style={{ fontSize: 13, color: 'var(--tkmax-ink-2)', whiteSpace: 'nowrap', cursor: 'pointer', background: 'none', border: 'none' }}
        >
          {t('nav.projects')}
        </button>
        <ChevronRight size={14} style={{ color: 'var(--tkmax-ink-3)', flexShrink: 0 }} />
        <span style={{
          fontSize: 13, fontWeight: 500, color: 'var(--tkmax-ink)',
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 180,
        }}>
          {title}
        </span>
      </div>

      {/* Center: Tab switcher */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 2,
        background: 'var(--tkmax-surface-2)',
        border: '1px solid var(--tkmax-border)',
        borderRadius: 10, padding: 3,
      }}>
        {stages.map((stage) => {
          const isActive = activeTabId === stage.id
          return (
            <button
              key={stage.id}
              onClick={() => onTabChange(stage.id)}
              style={{
                display: 'flex', alignItems: 'center', gap: 5,
                padding: '5px 12px', borderRadius: 7,
                fontSize: 13, fontWeight: 500,
                border: 'none', cursor: 'pointer',
                background: isActive ? 'var(--tkmax-teal)' : 'transparent',
                color: isActive ? 'white' : 'var(--tkmax-ink-2)',
                transition: 'all 0.15s',
              }}
            >
              {stage.icon}
              {stage.label}
            </button>
          )
        })}
      </div>

      {/* Right: actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
        {onExport && (
          <button
            onClick={onExport}
            title="Export"
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '6px 10px', borderRadius: 8, fontSize: 12, fontWeight: 500,
              border: '1px solid var(--tkmax-border)',
              background: 'var(--tkmax-surface)',
              color: 'var(--tkmax-ink)',
              cursor: 'pointer',
            }}
          >
            <Download size={12} />
            Export
          </button>
        )}

        <button
          title="Share"
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            padding: '6px 10px', borderRadius: 8, fontSize: 12, fontWeight: 500,
            border: '1px solid var(--tkmax-border)',
            background: 'var(--tkmax-surface)',
            color: 'var(--tkmax-ink)',
            cursor: 'pointer',
          }}
        >
          <Share2 size={12} />
          Share
        </button>

        <TikTokButtons taskTitle={title} />

        {/* More menu */}
        <div style={{ position: 'relative' }}>
          <button
            onClick={() => setMenuOpen(o => !o)}
            style={{
              width: 32, height: 32, borderRadius: 8,
              display: 'grid', placeItems: 'center',
              border: '1px solid transparent',
              background: 'none', color: 'var(--tkmax-ink-2)',
              cursor: 'pointer',
            }}
          >
            <MoreHorizontal size={16} />
          </button>
          {menuOpen && (
            <>
              <div onClick={() => setMenuOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 20 }} />
              <div style={{
                position: 'absolute', top: 'calc(100% + 6px)', right: 0, zIndex: 21,
                minWidth: 180, background: 'var(--tkmax-surface)',
                border: '1px solid var(--tkmax-border)', borderRadius: 12,
                padding: 6, boxShadow: 'var(--tkmax-shadow-md)',
              }}>
                <button
                  onClick={() => { toggleTheme(); setMenuOpen(false) }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    width: '100%', textAlign: 'left',
                    padding: '7px 10px', borderRadius: 8,
                    fontSize: 13, color: 'var(--tkmax-ink-1)',
                    background: 'transparent', border: 'none', cursor: 'pointer',
                  }}
                >
                  {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
                  {theme === 'dark' ? t('nav.lightMode') : t('nav.darkMode')}
                </button>
                <button
                  onClick={() => { i18n.changeLanguage(i18n.language === 'en' ? 'zh' : 'en'); setMenuOpen(false) }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    width: '100%', textAlign: 'left',
                    padding: '7px 10px', borderRadius: 8,
                    fontSize: 13, color: 'var(--tkmax-ink-1)',
                    background: 'transparent', border: 'none', cursor: 'pointer',
                  }}
                >
                  🌐 {i18n.language === 'en' ? '中文' : 'English'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </nav>
  )
}
