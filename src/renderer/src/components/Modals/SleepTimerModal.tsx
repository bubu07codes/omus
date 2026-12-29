import { useEffect, useState } from 'react'
import { X, Moon, Clock } from 'lucide-react'
import { SleepTimerState } from '../../types'

interface SleepTimerModalProps {
  isOpen: boolean
  onClose: () => void
  sleepTimer: SleepTimerState
  onStartTimer: (minutes: number, mode?: 'duration' | 'end_of_track', fadeVolume?: boolean) => void
  onCancelTimer: () => void
}

export function SleepTimerModal({
  isOpen,
  onClose,
  sleepTimer,
  onStartTimer,
  onCancelTimer
}: SleepTimerModalProps) {
  const [customMinutes, setCustomMinutes] = useState<string>('30')
  const [fadeVolume, setFadeVolume] = useState<boolean>(true)

  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const formatRemaining = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const parsedCustom = parseInt(customMinutes, 10)
  const isCustomValid = Number.isFinite(parsedCustom) && parsedCustom >= 1 && parsedCustom <= 360

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Moon size={18} color="var(--accent)" />
            <div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>Sleep Timer</h3>
              <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 1 }}>
                Automatically pause playback after a timer or current track.
              </div>
            </div>
          </div>
          <button className="btn-plain" onClick={onClose} title="Close (Esc)">
            <X size={16} />
          </button>
        </div>

        <div style={{ padding: '24px 24px' }}>
          {sleepTimer.active ? (
            <div
              style={{
                textAlign: 'center',
                padding: '24px 16px',
                background: 'rgba(128,128,128,0.08)',
                borderRadius: 14,
                marginBottom: 20
              }}
            >
              <Clock size={32} color="var(--accent)" style={{ margin: '0 auto 10px' }} />
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 6 }}>
                {sleepTimer.mode === 'end_of_track'
                  ? 'Playback will stop at'
                  : 'Playback will stop in'}
              </div>
              <div
                style={{
                  fontSize: 32,
                  fontWeight: 900,
                  fontVariantNumeric: 'tabular-nums',
                  marginBottom: 14
                }}
              >
                {sleepTimer.mode === 'end_of_track'
                  ? 'End of Song'
                  : formatRemaining(sleepTimer.remainingSeconds)}
              </div>
              <button className="btn btn-ghost btn-sm" onClick={onCancelTimer}>
                Cancel Sleep Timer
              </button>
            </div>
          ) : (
            <>
              <div
                className="settings-row"
                style={{
                  padding: '8px 12px',
                  border: '1px solid var(--hairline)',
                  borderRadius: 10,
                  marginBottom: 18,
                  background: 'var(--glass-bg)'
                }}
              >
                <div className="settings-row-text">
                  <div className="settings-row-title">Gentle Fade-Out</div>
                  <div className="settings-row-desc">Fade volume smoothly before stopping.</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={fadeVolume}
                  className="switch-label"
                  onClick={() => setFadeVolume((v) => !v)}
                >
                  <span className="switch-track" data-active={fadeVolume}>
                    <span className="switch-knob" />
                  </span>
                </button>
              </div>

              <label className="lbl-caps" style={{ marginBottom: 10 }}>
                Quick Presets
              </label>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: 8,
                  marginBottom: 20
                }}
              >
                {[15, 30, 45, 60, 90].map((mins) => (
                  <button
                    key={mins}
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      onStartTimer(mins, 'duration', fadeVolume)
                      onClose()
                    }}
                  >
                    {mins} mins
                  </button>
                ))}
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    onStartTimer(0, 'end_of_track', fadeVolume)
                    onClose()
                  }}
                >
                  End of track
                </button>
              </div>

              <label className="lbl-caps" style={{ marginBottom: 6 }}>
                Custom Duration (Minutes)
              </label>
              <div style={{ display: 'flex', gap: 10, marginBottom: isCustomValid ? 6 : 4 }}>
                <input
                  type="number"
                  min="1"
                  max="360"
                  className="field"
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      e.stopPropagation()
                      if (isCustomValid) {
                        onStartTimer(parsedCustom, 'duration', fadeVolume)
                        onClose()
                      }
                    }
                  }}
                  placeholder="1 - 360 minutes..."
                />
                <button
                  className="btn btn-primary btn-sm"
                  disabled={!isCustomValid}
                  onClick={() => {
                    if (isCustomValid) {
                      onStartTimer(parsedCustom, 'duration', fadeVolume)
                      onClose()
                    }
                  }}
                >
                  Start
                </button>
              </div>
              {!isCustomValid && (
                <div style={{ fontSize: 11, color: '#f87171', fontWeight: 600 }}>
                  Enter a number between 1 and 360 minutes.
                </div>
              )}
            </>
          )}
        </div>

        <div className="modal-foot">
          <button className="btn-plain" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
