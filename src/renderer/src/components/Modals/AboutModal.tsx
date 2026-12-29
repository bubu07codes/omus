import { X, Globe, Sliders, Palette, PictureInPicture2, MicVocal, Bug } from 'lucide-react'
import { useEffect, useState } from 'react'

export interface AboutStats {
  tracks: number
  liked: number
  playlists: number
  themes: number
}

interface AboutModalProps {
  isOpen: boolean
  onClose: () => void
  openExternal?: (url: string) => void
  stats?: AboutStats
}

const GITHUB_URL = 'https://github.com/bubu07codes/omus'
const ISSUES_URL = 'https://github.com/bubu07codes/omus/issues'

const HIGHLIGHTS = [
  {
    icon: Palette,
    title: 'Theme Studio',
    desc: 'Custom palettes, studio tools & shareable packs.'
  },
  {
    icon: MicVocal,
    title: 'Lyrics & Timing Studio',
    desc: 'Synced lyrics with a built-in lyric timing editor.'
  },
  {
    icon: PictureInPicture2,
    title: 'Library & Stats',
    desc: 'Playlists, albums & listening insights.'
  },
  {
    icon: Sliders,
    title: '10-Band EQ & Ambience',
    desc: '10-band equalizer, presets & seamless transitions.'
  }
]

export function AboutModal({ isOpen, onClose, openExternal }: AboutModalProps) {
  const [appVersion, setAppVersion] = useState('')
  const [logoClicks, setLogoClicks] = useState(0)
  const [isSpinning, setIsSpinning] = useState(false)
  const [prevOpen, setPrevOpen] = useState(isOpen)
  if (prevOpen !== isOpen) {
    setPrevOpen(isOpen)
    if (!isOpen) {
      setIsSpinning(false)
      setLogoClicks(0)
    }
  }

  useEffect(() => {
    window.api
      ?.getAppVersion?.()
      .then(setAppVersion)
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (!isOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const go = (url: string) => {
    if (openExternal) openExternal(url)
    else window.open(url, '_blank')
  }

  const handleLogoClick = () => {
    if (isSpinning) {
      setIsSpinning(false)
      setLogoClicks(0)
      return
    }
    const nextClicks = logoClicks + 1
    if (nextClicks >= 4) {
      setIsSpinning(true)
      setLogoClicks(0)
    } else {
      setLogoClicks(nextClicks)
    }
  }

  return (
    <div className="about-overlay" onClick={onClose}>
      <style>{`
        .about-overlay {
          position: fixed;
          inset: 0;
          z-index: 2000;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          background: rgba(0, 0, 0, 0.62);
          backdrop-filter: blur(14px) saturate(120%);
          -webkit-backdrop-filter: blur(14px) saturate(120%);
          animation: aboutFadeIn 0.18s ease;
        }
        @keyframes aboutFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        .about-card {
          position: relative;
          width: 100%;
          max-width: 470px;
          max-height: 88vh;
          overflow-y: auto;
          border-radius: 22px;
          padding: 24px 24px 20px;
          background: color-mix(in srgb, var(--card-bg, #18181b) 92%, transparent);
          border: 1px solid color-mix(in srgb, var(--text-primary, #fff) 10%, transparent);
          box-shadow: 0 28px 70px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.06);
          backdrop-filter: blur(28px) saturate(1.3);
          -webkit-backdrop-filter: blur(28px) saturate(1.3);
          text-align: left;
          animation: aboutCardIn 0.32s cubic-bezier(0.22, 1, 0.36, 1) both;
          scrollbar-width: thin;
          scrollbar-color: rgba(255, 255, 255, 0.14) transparent;
        }
        .about-card::-webkit-scrollbar {
          width: 6px;
        }
        .about-card::-webkit-scrollbar-track {
          background: transparent;
        }
        .about-card::-webkit-scrollbar-thumb {
          background: color-mix(in srgb, var(--text-primary) 16%, transparent);
          border-radius: 999px;
        }
        @keyframes aboutCardIn {
          from { opacity: 0; transform: translateY(14px) scale(0.97); }
          to { opacity: 1; transform: none; }
        }

        .about-close {
          position: absolute;
          top: 16px;
          right: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 30px;
          height: 30px;
          border-radius: 50%;
          cursor: pointer;
          background: color-mix(in srgb, var(--text-primary) 7%, transparent);
          border: 1px solid var(--glass-edge, rgba(128, 128, 128, 0.16));
          color: var(--text-secondary, #a1a1aa);
          transition: background 0.15s ease, color 0.15s ease, transform 0.18s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .about-close:hover {
          background: color-mix(in srgb, var(--text-primary) 14%, transparent);
          color: var(--text-primary, #f4f4f5);
          transform: scale(1.06);
        }

        .about-hero {
          display: flex;
          align-items: center;
          gap: 14px;
          padding-right: 32px;
        }

        .about-logo-wrapper {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 58px;
          height: 58px;
          flex-shrink: 0;
          border-radius: 16px;
          background: color-mix(in srgb, var(--text-primary) 5%, transparent);
          border: 1px solid var(--glass-edge, rgba(128, 128, 128, 0.16));
          box-shadow: 0 10px 24px rgba(0, 0, 0, 0.25), inset 0 1px 0 var(--glass-sheen, rgba(255, 255, 255, 0.08));
          cursor: pointer;
          transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.2s ease;
        }
        .about-logo-wrapper:hover {
          transform: scale(1.04);
          border-color: color-mix(in srgb, var(--accent, #6366f1) 45%, transparent);
        }
        .about-logo-wrapper:active {
          transform: scale(0.94);
        }
        .about-logo-wrapper.spinning {
          animation: logoSpin 1.6s linear infinite;
          border-color: var(--accent, #6366f1);
          box-shadow: 0 0 22px color-mix(in srgb, var(--accent, #6366f1) 35%, transparent);
        }
        @keyframes logoSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        .about-logo-img {
          width: 78%;
          height: 78%;
          object-fit: contain;
          user-select: none;
        }

        .about-title-row {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }
        .about-title {
          font-size: 19px;
          font-weight: 700;
          letter-spacing: -0.02em;
          color: var(--text-primary, #f4f4f5);
          margin: 0;
        }
        .about-version-pill {
          font-size: 11px;
          font-weight: 600;
          font-variant-numeric: tabular-nums;
          padding: 2px 8px;
          border-radius: 999px;
          color: var(--accent, #6366f1);
          background: color-mix(in srgb, var(--accent, #6366f1) 14%, transparent);
          border: 1px solid color-mix(in srgb, var(--accent, #6366f1) 28%, transparent);
        }
        .about-author {
          font-size: 11px;
          color: var(--text-secondary, #a1a1aa);
          background: none;
          border: none;
          padding: 0;
          cursor: pointer;
          transition: color 0.15s ease;
        }
        .about-author:hover {
          color: var(--text-primary, #f4f4f5);
        }
        .about-desc {
          font-size: 12.5px;
          line-height: 1.45;
          color: var(--text-secondary, #a1a1aa);
          margin: 4px 0 0;
        }

        .about-highlights {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
          margin-top: 18px;
        }
        .about-highlight {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          padding: 11px 12px;
          border-radius: 12px;
          background: color-mix(in srgb, var(--text-primary) 4%, transparent);
          border: 1px solid var(--glass-edge, rgba(128, 128, 128, 0.14));
          transition: background 0.15s ease, border-color 0.15s ease;
        }
        .about-highlight:hover {
          background: color-mix(in srgb, var(--text-primary) 8%, transparent);
          border-color: color-mix(in srgb, var(--text-primary) 16%, transparent);
        }
        .about-highlight-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 28px;
          height: 28px;
          border-radius: 8px;
          flex-shrink: 0;
          color: var(--accent, #6366f1);
          background: color-mix(in srgb, var(--accent, #6366f1) 13%, transparent);
        }
        .about-highlight-title {
          font-size: 12.5px;
          font-weight: 600;
          color: var(--text-primary, #f4f4f5);
          line-height: 1.3;
        }
        .about-highlight-desc {
          font-size: 11px;
          line-height: 1.4;
          color: var(--text-secondary, #a1a1aa);
          margin-top: 2px;
        }

        .about-footer-info {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          flex-wrap: wrap;
          margin-top: 14px;
          padding: 0 2px;
          font-size: 11.5px;
          font-variant-numeric: tabular-nums;
          color: var(--text-secondary, #a1a1aa);
        }
        .about-kbd {
          font-family: inherit;
          font-size: 10.5px;
          font-weight: 600;
          padding: 1px 5px;
          border-radius: 5px;
          color: var(--text-primary, #f4f4f5);
          background: rgba(255, 255, 255, 0.08);
          border: 1px solid rgba(255, 255, 255, 0.12);
        }

        .about-actions {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-top: 14px;
        }
        .about-btn-primary {
          flex: 1;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          padding: 10px 14px;
          border-radius: 11px;
          cursor: pointer;
          font-size: 13px;
          font-weight: 600;
          color: var(--btn-primary-fg, var(--bg, #09090b));
          background: var(--accent, #6366f1);
          border: none;
          transition: opacity 0.15s ease, transform 0.18s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .about-btn-primary:hover {
          opacity: 0.92;
          transform: translateY(-1px);
        }
        .about-btn-secondary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 10px 14px;
          border-radius: 11px;
          cursor: pointer;
          font-size: 12.5px;
          font-weight: 500;
          color: var(--text-primary, #f4f4f5);
          background: color-mix(in srgb, var(--text-primary) 6%, transparent);
          border: 1px solid var(--glass-edge, rgba(128, 128, 128, 0.16));
          transition: background 0.15s ease, transform 0.18s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .about-btn-secondary:hover {
          background: color-mix(in srgb, var(--text-primary) 12%, transparent);
          transform: translateY(-1px);
        }

        @media (max-width: 480px) {
          .about-highlights {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <div className="about-card" onClick={(e) => e.stopPropagation()}>
        <button className="about-close" onClick={onClose} title="Close (Esc)">
          <X size={15} />
        </button>

        <div className="about-hero">
          <div
            className={`about-logo-wrapper ${isSpinning ? 'spinning' : ''}`}
            onClick={handleLogoClick}
            title={isSpinning ? 'Click to stop' : 'omus'}
          >
            <img
              src="./app.svg"
              alt="omus logo"
              className="about-logo-img"
              draggable={false}
              onError={(e) => {
                const parent = e.currentTarget.parentElement
                if (parent) parent.style.display = 'none'
              }}
            />
          </div>

          <div>
            <div className="about-title-row">
              <h2 className="about-title">omus</h2>
              <span className="about-version-pill">{appVersion ? `v${appVersion}` : 'v2.0.0'}</span>
              <button
                className="about-author"
                title="Opens in browser"
                onClick={() => go('https://github.com/bubu07codes')}
              >
                by bubu07
              </button>
            </div>
            <p className="about-desc">
              Offline desktop music player built for speed, customizability, and zero bloat. With
              tons of features.
            </p>
          </div>
        </div>

        <div className="about-highlights">
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon
            return (
              <div key={item.title} className="about-highlight">
                <div className="about-highlight-icon">
                  <Icon size={15} />
                </div>
                <div>
                  <div className="about-highlight-title">{item.title}</div>
                  <div className="about-highlight-desc">{item.desc}</div>
                </div>
              </div>
            )
          })}
        </div>
        <div className="about-actions">
          <button
            className="about-btn-primary"
            title="Opens GitHub repository in browser"
            onClick={() => go(GITHUB_URL)}
          >
            <Globe size={15} /> GitHub
          </button>
          <button
            className="about-btn-secondary"
            title="Opens issue tracker in browser"
            onClick={() => go(ISSUES_URL)}
          >
            <Bug size={14} /> Report Bug
          </button>
        </div>
      </div>
    </div>
  )
}
