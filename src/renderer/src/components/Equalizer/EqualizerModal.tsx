import { useEffect } from 'react'
import { X, RotateCcw, Sliders } from 'lucide-react'
import { EQBand } from '../../types'
import { EQ_PRESETS } from '../../hooks/useAudioEngine'
import { NiceSlider } from '../NiceSlider'

interface EqualizerModalProps {
  isOpen: boolean
  onClose: () => void
  eqBands: EQBand[]
  eqPreamp: number
  currentPreset: string
  onBandChange: (index: number, gain: number) => void
  onPreampChange: (gain: number) => void
  onPresetSelect: (presetId: string) => void
}

const formatDb = (v: number) => `${v > 0 ? '+' : ''}${v.toFixed(1)}`

export function EqualizerModal({
  isOpen,
  onClose,
  eqBands,
  eqPreamp,
  currentPreset,
  onBandChange,
  onPreampChange,
  onPresetSelect
}: EqualizerModalProps) {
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

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal"
        style={{ maxWidth: 660, padding: 0 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Sliders size={17} color="var(--accent)" />
            <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 800 }}>Equalizer</h3>
          </div>
          <button className="btn-plain" onClick={onClose} title="Close">
            <X size={16} />
          </button>
        </div>

        <div
          style={{ padding: '16px 20px 18px', display: 'flex', flexDirection: 'column', gap: 16 }}
        >
          {/* Preset selector */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {EQ_PRESETS.map((preset) => (
              <button
                key={preset.id}
                className="pl-opt-chip pl-opt-chip-sm"
                data-active={currentPreset === preset.id}
                onClick={() => onPresetSelect(preset.id)}
              >
                {preset.name}
              </button>
            ))}
          </div>

          {/* EQ Sliders Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '64px minmax(0, 1fr)',
              gap: 16,
              background: 'var(--glass-bg)',
              padding: '16px 14px',
              borderRadius: 10,
              border: '1px solid var(--hairline)'
            }}
          >
            {/* Preamp Column */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 10,
                borderRight: '1px solid var(--hairline)',
                paddingRight: 14
              }}
            >
              <span className="eq-band-val" style={{ color: 'var(--accent)', fontWeight: 700 }}>
                {eqPreamp > 0 ? `+${eqPreamp.toFixed(1)}` : eqPreamp.toFixed(1)}
              </span>
              <div
                style={{
                  height: 140,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <NiceSlider
                  min={-6}
                  max={6}
                  step={0.5}
                  origin={0}
                  value={eqPreamp}
                  defaultValue={0}
                  onChange={onPreampChange}
                  formatValue={formatDb}
                  className="eq-range-vert"
                  ariaLabel="EQ preamp"
                  style={{ height: 132 }}
                />
              </div>
              <span className="eq-band-label" style={{ color: 'var(--text-secondary)' }}>
                Preamp
              </span>
            </div>

            {/* 10 Frequencies */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(10, 1fr)', gap: 6 }}>
              {eqBands.map((band, idx) => (
                <div key={band.freq} className="eq-band-cell" style={{ gap: 10 }}>
                  <span className="eq-band-val">
                    {band.gain > 0 ? `+${band.gain.toFixed(1)}` : band.gain.toFixed(1)}
                  </span>
                  <div
                    style={{
                      height: 140,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <NiceSlider
                      min={-12}
                      max={12}
                      step={0.5}
                      origin={0}
                      value={band.gain}
                      defaultValue={0}
                      onChange={(gain) => onBandChange(idx, gain)}
                      formatValue={formatDb}
                      className="eq-range-vert"
                      ariaLabel={`${band.label} EQ band`}
                      style={{ height: 132 }}
                    />
                  </div>
                  <span className="eq-band-label">{band.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="modal-foot" style={{ justifyContent: 'space-between' }}>
          <button className="btn btn-ghost btn-sm" onClick={() => onPresetSelect('flat')}>
            <RotateCcw size={13} /> Reset to Flat
          </button>
          <button className="btn btn-primary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
