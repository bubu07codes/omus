import React, { useEffect, useState } from 'react'
import { Check, ChevronRight, FolderPlus, Maximize2, Play, Search, X } from 'lucide-react'
import { PRESET_THEMES } from '../../constants/presets'
import { Theme } from '../../types'
import logoSvg from '../../../public/logo.svg'

interface OnboardingProps {
  currentThemeId: string
  onThemeChange: (theme: Theme) => void
  uiScale: number
  onScaleChange: (value: number) => void
  onComplete: () => void
}

const SCALE_OPTIONS = [0.8, 1, 1.25, 1.5]
const TOTAL_STEPS = 3

const CSS = `
  .onb-root {
    position: fixed; inset: 0; z-index: 10050;
    display: flex; align-items: center; justify-content: center; padding: 24px;
    background: rgba(4, 4, 8, 0.72);
    backdrop-filter: blur(22px) saturate(1.2);
    -webkit-app-region: no-drag;
    animation: onbFade .2s ease;
  }
  @keyframes onbFade { from { opacity: 0; } to { opacity: 1; } }

  .onb-card {
    width: min(520px, 100%);
    display: flex; flex-direction: column; overflow: hidden;
    background: color-mix(in srgb, var(--bg) 88%, var(--card-bg));
    border: 1px solid color-mix(in srgb, var(--text-primary) 12%, transparent);
    border-radius: 20px;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 28px 80px rgba(0, 0, 0, 0.6);
    backdrop-filter: blur(var(--glass-blur)) saturate(1.25);
    -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(1.25);
    animation: onbCardIn .28s cubic-bezier(.16, 1, .3, 1);
  }
  @keyframes onbCardIn {
    from { opacity: 0; transform: translateY(14px) scale(0.98); }
    to { opacity: 1; transform: none; }
  }

  .onb-top {
    display: flex; align-items: center; justify-content: space-between;
    padding: 16px 22px 0;
  }
  .onb-dots { display: flex; gap: 6px; align-items: center; }
  .onb-dot {
    width: 7px; height: 7px; border-radius: 999px; border: none; padding: 0; cursor: pointer;
    background: rgba(128, 128, 128, 0.3);
    transition: width 0.2s ease, background 0.2s ease;
  }
  .onb-dot[data-active="true"] { width: 20px; background: var(--accent); }

  .onb-body {
    padding: 24px 26px 22px; min-height: 280px;
    display: flex; flex-direction: column; justify-content: center;
  }
  .onb-title {
    margin: 0 0 8px; font-size: 24px; font-weight: 900;
    letter-spacing: -0.025em; line-height: 1.2; color: var(--text-primary);
  }
  .onb-sub {
    margin: 5px; font-size: 14px; line-height: 1.6; color: var(--text-secondary);
  }

  .onb-themes {
    display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px;
    margin: 16px 0;
  }
  .onb-theme-card {
    padding: 6px; border-radius: 10px; cursor: pointer;
    background: color-mix(in srgb, var(--card-bg) 72%, transparent);
    border: 1px solid color-mix(in srgb, var(--text-primary) 10%, transparent);
    display: flex; flex-direction: column; gap: 5px;
    font-family: var(--font); text-align: left; transition: var(--transition);
  }
  .onb-theme-card[data-active="true"] {
    border-color: var(--accent);
    box-shadow: 0 0 0 1px var(--accent);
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
    border-top: 1px solid color-mix(in srgb, var(--text-primary) 8%, transparent);
  }

  .onb-list { display: flex; flex-direction: column; gap: 8px; margin-top: 16px; }
  .onb-row {
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
    padding: 11px 14px; border-radius: 12px;
    background: var(--glass-bg); border: 1px solid var(--glass-edge);
  }
  .onb-row-left { display: flex; align-items: center; gap: 10px; font-size: 13px; font-weight: 700; color: var(--text-primary); }
  .onb-kbd-row { display: inline-flex; align-items: center; gap: 4px; }
  .onb-kbd {
    display: inline-flex; align-items: center; justify-content: center;
    min-width: 24px; height: 22px; padding: 0 7px; border-radius: 6px;
    font-family: var(--font); font-size: 11px; font-weight: 800; color: var(--text-primary);
    background: color-mix(in srgb, var(--card-bg) 85%, var(--text-primary) 8%);
    border: 1px solid color-mix(in srgb, var(--text-primary) 16%, transparent);
  }

  .onb-foot {
    display: flex; align-items: center; justify-content: space-between;
    padding: 14px 26px 20px;
    border-top: 1px solid color-mix(in srgb, var(--text-primary) 8%, transparent);
  }
`

export function Onboarding({
  currentThemeId,
  onThemeChange,
  uiScale,
  onScaleChange,
  onComplete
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
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)' }}>
              {step + 1} / {TOTAL_STEPS}
            </span>
          </div>
          <button type="button" className="btn-plain" onClick={onComplete} style={{ fontSize: 12 }}>
            Skip <X size={13} />
          </button>
        </div>

        <div className="onb-body">
          {step === 0 && (
            <div style={{ textAlign: 'center', maxWidth: 380, margin: '0 auto' }}>
              <img
                src={logoSvg}
                alt="omus"
                draggable={false}
                style={{
                  height: 24,
                  width: 'auto',
                  margin: '0 auto 18px',
                  display: 'block',
                  filter: currentThemeId === 'paper' ? 'invert(1)' : 'none'
                }}
              />
              <h2 className="onb-title">Your offline music player.</h2>
              <p className="onb-sub">
                Play local files with synced lyrics, playlists, online discovery and much more!{' '}
                <br></br> No account needed.
              </p>
            </div>
          )}

          {step === 1 && (
            <div>
              <h2 className="onb-title">Pick your look</h2>
              <p className="onb-sub">You can change this, and much more anytime in Settings.</p>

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
                          color: isActive ? 'var(--accent)' : 'var(--text-primary)',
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
            <div>
              <h2 className="onb-title">Quick shortcuts</h2>
              <p className="onb-sub">Everything is one click or key away.</p>

              <div className="onb-list">
                <div className="onb-row">
                  <span className="onb-row-left">
                    <Play size={15} color="var(--accent)" /> Play / pause
                  </span>
                  <span className="onb-kbd-row">
                    <kbd className="onb-kbd">Space</kbd>
                  </span>
                </div>
                <div className="onb-row">
                  <span className="onb-row-left">
                    <FolderPlus size={15} color="var(--accent)" /> Add music (sidebar button)
                  </span>
                  <span className="onb-kbd-row">
                    <kbd className="onb-kbd">+</kbd>
                  </span>
                </div>
                <div className="onb-row">
                  <span className="onb-row-left">
                    <Search size={15} color="var(--accent)" /> Quick search
                  </span>
                  <span className="onb-kbd-row">
                    <kbd className="onb-kbd">Ctrl</kbd>
                    <kbd className="onb-kbd">K</kbd>
                  </span>
                </div>
                <div className="onb-row">
                  <span className="onb-row-left">
                    <Maximize2 size={15} color="var(--accent)" /> Fullscreen player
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
            <button
              type="button"
              className="btn btn-ghost btn-sm btn-pill"
              onClick={() => setStep((s) => s - 1)}
            >
              Back
            </button>
          ) : (
            <span
              style={{
                fontSize: 11.5,
                color: 'var(--text-secondary)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6
              }}
            >
              ← / → to navigate · Esc to skip
            </span>
          )}

          {step < TOTAL_STEPS - 1 ? (
            <button
              type="button"
              className="btn btn-primary btn-pill"
              onClick={() => setStep((s) => s + 1)}
            >
              Continue <ChevronRight size={15} />
            </button>
          ) : (
            <button type="button" className="btn btn-primary btn-pill" onClick={onComplete}>
              <Check size={15} /> Open omus
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
