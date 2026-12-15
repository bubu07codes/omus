import React from 'react'

interface NiceSliderProps {
  min: number
  max: number
  step?: number
  value: number
  onChange: (value: number) => void
  className?: string
  style?: React.CSSProperties
  title?: string
  ariaLabel?: string
}

/** Custom-styled range slider. Sets `--fill` so GLOBAL_CSS can paint the
 *  accent-filled track up to the thumb (no default browser look). */
export function NiceSlider({
  min,
  max,
  step = 1,
  value,
  onChange,
  className,
  style,
  title,
  ariaLabel
}: NiceSliderProps) {
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0
  return (
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className={`nice-range${className ? ` ${className}` : ''}`}
      style={{ ['--fill' as string]: `${pct}%`, ...(style || {}) } as React.CSSProperties}
      title={title}
      aria-label={ariaLabel}
    />
  )
}
