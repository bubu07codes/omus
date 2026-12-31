import React, { useEffect, useState } from 'react'
import {
  Check,
  ChevronRight,
  Download,
  FolderPlus,
  ListMusic,
  Maximize2,
  Play,
  Search,
  X
} from 'lucide-react'
import { PRESET_THEMES } from '../../constants/presets'
import { Theme } from '../../types'
import logoSvg from '../../assets/logo.svg'

interface OnboardingProps {
  currentThemeId: string
  onThemeChange: (theme: Theme) => void
  uiScale: number
  onScaleChange: (value: number) => void
  onComplete: () => void
  onStartImportLocal?: () => void
  onStartDiscover?: () => void
  onStartImportPlaylist?: () => void
}

const SCALE_OPTIONS = [0.8, 1, 1.25, 1.5]
const TOTAL_STEPS = 3

const CSS = `
  .onb-root {
    position: fixed; inset: 0; z-index: 10050;
    display: flex; align-items: center; justify-content: center; padding: 24px;
    background: rgba(0, 0, 0, 0.62);
    backdrop-filter: blur(14px) saturate(120%);
    -webkit-backdrop-filter: blur(14px) saturate(120%);
    -webkit-app-region: no-drag;
    animation: onbFade 0.18s ease;
  }
  @keyframes onbFade { from { opacity: 0; } to { opacity: 1; } }

  .onb-card {
    width: min(560px, 100%);
    display: flex; flex-direction: column; overflow: hidden;
    background: var(--glass-panel);
    border: 1px solid var(--glass-edge);
    border-radius: 16px;
    box-shadow: var(--glass-rim), 0 24px 64px rgba(0, 0, 0, 0.56);
    backdrop-filter: blur(var(--glass-blur)) saturate(180%);
    -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(180%);
    animation: onbCardIn 0.24s cubic-bezier(0.22, 1, 0.36, 1);
  }
  @keyframes onbCardIn {
    from { opacity: 0; transform: translateY(12px) scale(0.98); }
    to { opacity: 1; transform: none; }
  }
  @keyframes onbStepIn {
    from { opacity: 0; transform: translateY(6px); }
    to { opacity: 1; transform: none; }
  }

  .onb-top {
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
    padding: 16px 22px 0;
  }
  .onb-dots { display: flex; gap: 6px; align-items: center; }
  .onb-dot {
    width: 7px; height: 7px; border-radius: 999px; border: none; padding: 0; cursor: pointer;
    background: rgba(128, 128, 128, 0.28);
    transition: width 0.2s cubic-bezier(0.22, 1, 0.36, 1), background 0.18s ease;
  }
  .onb-dot[data-active="true"] { width: 20px; background: var(--accent); }
  .onb-step-label {
    font-size: 11.5px; font-weight: 700; color: var(--text-secondary);
    font-variant-numeric: tabular-nums;
  }

  .onb-body {
    padding: 20px 22px 22px; min-height: 290px;
    display: flex; flex-direction: column; justify-content: flex-start; text-align: left;
  }
  .onb-pane {
    display: flex; flex-direction: column;
    animation: onbStepIn 0.2s cubic-bezier(0.22, 1, 0.36, 1) both;
  }
  .onb-brand {
    display: inline-flex; align-items: center; gap: 10px; margin-bottom: 12px;
  }
  .onb-title {
    margin: 0 0 6px; font-size: 22px; font-weight: 900;
    letter-spacing: -0.025em; line-height: 1.2; color: var(--text-primary);
  }
  .onb-sub {
    margin: 0; font-size: 13.5px; line-height: 1.5; color: var(--text-secondary);
  }

  .onb-action-list {
    display: flex; flex-direction: column; gap: 8px; margin-top: 16px;
  }
  .onb-action-card {
    display: flex; align-items: center; gap: 12px; width: 100%;
    padding: 12px 14px; border-radius: 12px; cursor: pointer;
    background: rgba(128, 128, 128, 0.05);
    border: 1px solid var(--hairline);
    color: var(--text-primary); font-family: var(--font); text-align: left;
    transition: background 0.16s ease, border-color 0.16s ease, transform 0.14s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .onb-action-card:hover {
    background: rgba(128, 128, 128, 0.1);
    border-color: color-mix(in srgb, var(--text-primary) 22%, var(--hairline));
    transform: translateY(-1px);
  }
  .onb-action-card:active { transform: scale(0.99); }
  .onb-action-ico {
    width: 36px; height: 36px; border-radius: 9px; flex-shrink: 0;
    display: flex; align-items: center; justify-content: center;
    background: rgba(128, 128, 128, 0.1);
    border: 1px solid var(--hairline);
    color: var(--text-primary);
  }
  .onb-action-title { font-size: 13.5px; font-weight: 800; color: var(--text-primary); }
  .onb-action-desc { font-size: 12px; color: var(--text-secondary); margin-top: 2px; line-height: 1.35; }
  .onb-action-chev {
    color: var(--text-secondary); opacity: 0.55; flex-shrink: 0;
    transition: transform 0.16s ease, opacity 0.16s ease;
  }
  .onb-action-card:hover .onb-action-chev {
    transform: translateX(2px); opacity: 1; color: var(--text-primary);
  }

  .onb-themes {
    display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px;
    margin: 16px 0;
  }
  .onb-theme-card {
    padding: 6px; border-radius: 10px; cursor: pointer;
    background: rgba(128, 128, 128, 0.05);
    border: 1px solid var(--hairline);
    display: flex; flex-direction: column; gap: 5px;
    font-family: var(--font); text-align: left;
    transition: background 0.16s ease, border-color 0.16s ease, transform 0.12s ease;
  }
  .onb-theme-card:hover {
    border-color: color-mix(in srgb, var(--text-primary) 22%, var(--hairline));
    background: rgba(128, 128, 128, 0.1);
  }
  .onb-theme-card[data-active="true"] {
    border-color: color-mix(in srgb, var(--text-primary) 38%, var(--hairline));
    background: rgba(128, 128, 128, 0.12);
  }
  .onb-mini-win {
    height: 28px; border-radius: 6px; overflow: hidden; display: flex; position: relative;
    border: 1px solid rgba(128, 128, 128, 0.2);
  }
  .onb-mini-rail { width: 14px; height: 100%; flex-shrink: 0; }
  .onb-mini-main { flex: 1; padding: 4px 5px; display: flex; flex-direction: column; gap: 3px; }
  .onb-mini-card { height: 8px; border-radius: 2px; width: 76%; }
  .onb-mini-pill { height: 5px; border-radius: 999px; width: 32%; }
  .onb-mini-check {
    position: absolute; top: 3px; right: 3px; width: 14px; height: 14px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
  }
  .onb-scale-row {
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
    padding-top: 12px;
    border-top: 1px solid var(--hairline);
  }

  .onb-list { display: flex; flex-direction: column; gap: 8px; margin-top: 16px; }
  .onb-row {
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
    padding: 10px 14px; border-radius: 10px;
    background: rgba(128, 128, 128, 0.05); border: 1px solid var(--hairline);
  }
  .onb-row-left { display: flex; align-items: center; gap: 10px; font-size: 13px; font-weight: 700; color: var(--text-primary); }
  .onb-kbd-row { display: inline-flex; align-items: center; gap: 4px; }
  .onb-kbd {
    display: inline-flex; align-items: center; justify-content: center;
    min-width: 24px; height: 22px; padding: 0 7px; border-radius: 6px;
    font-family: var(--font); font-size: 11px; font-weight: 800; color: var(--text-primary);
    background: rgba(128, 128, 128, 0.14);
    border: 1px solid var(--hairline);
  }

  .onb-foot {
    display: flex; align-items: center; justify-content: space-between; gap: 10px;
    padding: 14px 22px 18px;
    border-top: 1px solid var(--hairline);
  }
`

export function Onboarding({
  currentThemeId,
  onThemeChange,
  uiScale,
  onScaleChange,
  onComplete,
  onStartImportLocal,
  onStartDiscover,
  onStartImportPlaylist
}: OnboardingProps): React.ReactElement {
  const [step, setStep] = useState(0)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onComplete()
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        if (step < TOTAL_STEPS - 1) setStep((s) => s + 1)
        else onComplete()
      } else if (e.key === 'Enter') {
        const target = e.target as HTMLElement | null
        if (target?.closest('button, a, input, [role="button"]')) return
        e.preventDefault()
        if (step < TOTAL_STEPS - 1) setStep((s) => s + 1)
        else onComplete()
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        if (step > 0) setStep((s) => s - 1)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [step, onComplete])

  const launchOption = (cb?: () => void): void => {
    onComplete()
    cb?.()
  }

  return (
    <div className="onb-root">
      <style>{CSS}</style>
      <div className="onb-card">
        <div className="onb-top">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="onb-dots" aria-label={`Step ${step + 1} of ${TOTAL_STEPS}`}>
              {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
                <button
                  key={i}
                  type="button"
                  className="onb-dot"
                  data-active={i === step}
                  aria-label={`Go to step ${i + 1}`}
                  onClick={() => setStep(i)}
                />
              ))}
            </div>
            <span className="onb-step-label">
              {step + 1} / {TOTAL_STEPS}
            </span>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onComplete}
            aria-label="Skip setup"
            title="Skip setup"
          >
            <X size={15} />
          </button>
        </div>

        <div className="onb-body">
          {step === 0 && (
            <div key="step-0" className="onb-pane">
              <div className="onb-brand">
                <img
                  src={logoSvg}
                  alt="omus"
                  draggable={false}
                  style={{
                    height: 18,
                    width: 'auto',
                    display: 'block',
                    filter: currentThemeId === 'paper' ? 'invert(1)' : 'none'
                  }}
                />
              </div>
              <h2 className="onb-title">Welcome to omus</h2>
              <p className="onb-sub">
                Start with your own files, discover music online, or bring in playlists from another
                app.
              </p>

              <div className="onb-action-list">
                <button
                  type="button"
                  className="onb-action-card"
                  onClick={() => launchOption(onStartImportLocal)}
                >
                  <span className="onb-action-ico">
                    <FolderPlus size={17} />
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="onb-action-title">Import local music</div>
                    <div className="onb-action-desc">
                      Add audio or video files, or scan a music folder on your PC
                    </div>
                  </div>
                  <ChevronRight size={16} className="onb-action-chev" />
                </button>

                <button
                  type="button"
                  className="onb-action-card"
                  onClick={() => launchOption(onStartDiscover)}
                >
                  <span className="onb-action-ico">
                    <Download size={17} />
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="onb-action-title">Discover online</div>
                    <div className="onb-action-desc">
                      Search, preview, and download songs straight into your library
                    </div>
                  </div>
                  <ChevronRight size={16} className="onb-action-chev" />
                </button>

                <button
                  type="button"
                  className="onb-action-card"
                  onClick={() => launchOption(onStartImportPlaylist)}
                >
                  <span className="onb-action-ico">
                    <ListMusic size={17} />
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="onb-action-title">Import your playlist or library</div>
                    <div className="onb-action-desc">
                      Migrate Spotify CSVs, pasted track lists, YouTube links, or .m3u files
                    </div>
                  </div>
                  <ChevronRight size={16} className="onb-action-chev" />
                </button>
              </div>
            </div>
          )}

          {step === 1 && (
            <div key="step-1" className="onb-pane">
              <h2 className="onb-title">Pick your look</h2>
              <p className="onb-sub">
                Choose a theme and scale now — customize everything anytime in Settings.
              </p>

              <div className="onb-themes">
                {PRESET_THEMES.map((t) => {
                  const isActive = currentThemeId === t.id
                  return (
                    <button
                      key={t.id}
                      type="button"
                      className="onb-theme-card"
                      data-active={isActive}
                      onClick={() => onThemeChange(t)}
                    >
                      <div className="onb-mini-win" style={{ background: t.bg }}>
                        <div className="onb-mini-rail" style={{ background: t.sidebarBg }} />
                        <div className="onb-mini-main">
                          <div className="onb-mini-card" style={{ background: t.cardBg }} />
                          <div className="onb-mini-pill" style={{ background: t.accent }} />
                        </div>
                        {isActive && (
                          <span
                            className="onb-mini-check"
                            style={{ background: t.accent, color: t.bg }}
                          >
                            <Check size={9} strokeWidth={3} />
                          </span>
                        )}
                      </div>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          color: 'var(--text-primary)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}
                      >
                        {t.name}
                      </span>
                    </button>
                  )
                })}
              </div>

              <div className="onb-scale-row">
                <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
                  Interface scale
                </span>
                <div className="seg">
                  {SCALE_OPTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      data-active={Math.abs(uiScale - s) < 0.05}
                      onClick={() => onScaleChange(s)}
                    >
                      {Math.round(s * 100)}%
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div key="step-2" className="onb-pane">
              <h2 className="onb-title">Quick shortcuts</h2>
              <p className="onb-sub">Everything is a click or keystroke away.</p>

              <div className="onb-list">
                <div className="onb-row">
                  <span className="onb-row-left">
                    <Play size={15} /> Play / pause
                  </span>
                  <span className="onb-kbd-row">
                    <kbd className="onb-kbd">Space</kbd>
                  </span>
                </div>
                <div className="onb-row">
                  <span className="onb-row-left">
                    <FolderPlus size={15} /> Add music
                  </span>
                  <span className="onb-kbd-row">
                    <kbd className="onb-kbd">+</kbd>
                  </span>
                </div>
                <div className="onb-row">
                  <span className="onb-row-left">
                    <Search size={15} /> Quick search
                  </span>
                  <span className="onb-kbd-row">
                    <kbd className="onb-kbd">Ctrl</kbd>
                    <kbd className="onb-kbd">K</kbd>
                  </span>
                </div>
                <div className="onb-row">
                  <span className="onb-row-left">
                    <Maximize2 size={15} /> Fullscreen player
                  </span>
                  <span className="onb-kbd-row">
                    <kbd className="onb-kbd">F</kbd>
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="onb-foot">
          {step > 0 ? (
            <button type="button" className="btn btn-ghost" onClick={() => setStep((s) => s - 1)}>
              Back
            </button>
          ) : (
            <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              ← / → to navigate · Esc to skip
            </span>
          )}

          {step < TOTAL_STEPS - 1 ? (
            <button type="button" className="btn btn-primary" onClick={() => setStep((s) => s + 1)}>
              Continue <ChevronRight size={15} />
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={onComplete}>
              <Check size={15} /> Open omus
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
