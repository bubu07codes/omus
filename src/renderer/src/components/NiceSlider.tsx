import React, { useEffect, useRef, useState } from 'react'

interface NiceSliderProps {
  min: number
  max: number
  step?: number
  value: number
  defaultValue?: number
  onChange: (value: number) => void
  formatValue?: (value: number) => string
  compact?: boolean
  variant?: 'default' | 'blocky'
  snapPoints?: number[]
  snapThreshold?: number
  origin?: number
  ticks?: number
  className?: string
  style?: React.CSSProperties
  title?: string
  ariaLabel?: string
}

/** Custom-styled range slider. Supports horizontal, vertical
 *  (`.eq-range-vert`), and blocky snapping (`variant="blocky"`) orientations
 *  with pointer-capture dragging and a live value thumb. */
export function NiceSlider({
  min,
  max,
  step = 1,
  value,
  defaultValue,
  onChange,
  formatValue,
  compact = false,
  variant = 'default',
  snapPoints,
  snapThreshold,
  origin,
  ticks = 8,
  className,
  style,
  title,
  ariaLabel
}: NiceSliderProps) {
  const [dragging, setDragging] = useState(false)
  const [dragValue, setDragValue] = useState<number | null>(null)
  const [resetting, setResetting] = useState(false)
  const pointerActiveRef = useRef(false)
  const downPointRef = useRef<{ x: number; y: number } | null>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const resetTimerRef = useRef<number | null>(null)
  const rafCommitRef = useRef<number | null>(null)
  const pendingValueRef = useRef<number | null>(null)
  const dblHandledRef = useRef<boolean>(false)
  const range = max - min
  const effectiveValue = dragValue !== null ? dragValue : value
  const pct = range > 0 ? Math.min(100, Math.max(0, ((effectiveValue - min) / range) * 100)) : 0
  const isVertical = Boolean(className?.includes('eq-range-vert'))
  const isBlocky = variant === 'blocky' && !isVertical
  const originPct =
    origin !== undefined && range > 0
      ? Math.min(100, Math.max(0, ((origin - min) / range) * 100))
      : null

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current)
      }
      if (rafCommitRef.current !== null) {
        window.cancelAnimationFrame(rafCommitRef.current)
      }
    }
  }, [])

  const triggerReset = () => {
    if (defaultValue === undefined) return
    const clamped = Math.min(max, Math.max(min, defaultValue))
    if (rafCommitRef.current !== null) {
      window.cancelAnimationFrame(rafCommitRef.current)
      rafCommitRef.current = null
    }
    pendingValueRef.current = null
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current)
    }
    setResetting(true)
    setDragValue(null)
    onChange(clamped)
    resetTimerRef.current = window.setTimeout(() => {
      setResetting(false)
      resetTimerRef.current = null
    }, 280)
  }

  const updateFromPointer = (clientX: number, clientY: number, isDragMove = false) => {
    const el = trackRef.current ?? wrapRef.current
    if (!el || range <= 0) return
    const rect = el.getBoundingClientRect()
    const ratio = isVertical
      ? rect.height > 0
        ? Math.min(1, Math.max(0, (rect.bottom - clientY) / rect.height))
        : 0
      : rect.width > 0
        ? Math.min(1, Math.max(0, (clientX - rect.left) / rect.width))
        : 0
    const raw = min + ratio * range
    const threshold = snapThreshold ?? step * 1.5
    let snapped = step > 0 ? min + Math.round((raw - min) / step) * step : raw
    if (snapPoints && snapPoints.length > 0) {
      let best = snapped
      let bestDist = Infinity
      for (const pt of snapPoints) {
        const dist = Math.abs(raw - pt)
        if (dist <= threshold && dist < bestDist) {
          best = pt
          bestDist = dist
        }
      }
      snapped = best
    }
    const clamped = Math.min(max, Math.max(min, Number(snapped.toFixed(6))))
    if (isDragMove) {
      setDragValue(clamped)
      pendingValueRef.current = clamped
      if (rafCommitRef.current === null) {
        rafCommitRef.current = window.requestAnimationFrame(() => {
          rafCommitRef.current = null
          if (pendingValueRef.current !== null) {
            const toCommit = pendingValueRef.current
            pendingValueRef.current = null
            onChange(toCommit)
          }
        })
      }
    } else {
      setDragValue(clamped)
      onChange(clamped)
    }
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button === 1 && defaultValue !== undefined) {
      e.preventDefault()
      e.stopPropagation()
      triggerReset()
      return
    }
    if (e.button !== 0) return
    e.preventDefault()
    if (e.detail >= 2 && defaultValue !== undefined) {
      dblHandledRef.current = true
      triggerReset()
      return
    }
    dblHandledRef.current = false
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current)
      resetTimerRef.current = null
      setResetting(false)
    }
    e.currentTarget.setPointerCapture(e.pointerId)
    pointerActiveRef.current = true
    downPointRef.current = { x: e.clientX, y: e.clientY }
    updateFromPointer(e.clientX, e.clientY, false)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointerActiveRef.current) return
    if (!dragging && downPointRef.current) {
      const dx = e.clientX - downPointRef.current.x
      const dy = e.clientY - downPointRef.current.y
      if (dx * dx + dy * dy >= 4) {
        setDragging(true)
      }
    }
    updateFromPointer(e.clientX, e.clientY, true)
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointerActiveRef.current) return
    pointerActiveRef.current = false
    downPointRef.current = null
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
    if (rafCommitRef.current !== null) {
      window.cancelAnimationFrame(rafCommitRef.current)
      rafCommitRef.current = null
    }
    if (pendingValueRef.current !== null) {
      const finalVal = pendingValueRef.current
      pendingValueRef.current = null
      onChange(finalVal)
    }
    setDragging(false)
    setDragValue(null)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (range <= 0) return
    const delta = step > 0 ? step : range / 20
    let next: number | null = null
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = value + delta
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = value - delta
    else if (e.key === 'Home') next = min
    else if (e.key === 'End') next = max
    if (next === null) return
    e.preventDefault()
    e.stopPropagation()
    const clamped = Math.min(max, Math.max(min, Number(next.toFixed(6))))
    onChange(clamped)
  }

  const displayVal = formatValue
    ? formatValue(effectiveValue)
    : Number.isInteger(step)
      ? String(Math.round(effectiveValue))
      : String(Number(effectiveValue.toFixed(2)))

  const fillStyle: React.CSSProperties = isVertical
    ? originPct !== null
      ? {
          bottom: `${Math.min(originPct, pct)}%`,
          height: `${Math.abs(pct - originPct)}%`
        }
      : { height: `${pct}%` }
    : originPct !== null
      ? {
          left: `${Math.min(originPct, pct)}%`,
          width: `${Math.abs(pct - originPct)}%`
        }
      : { width: `${pct}%` }

  const tickPositions =
    isBlocky && ticks > 0 ? Array.from({ length: ticks + 1 }, (_, i) => (i / ticks) * 100) : []

  const snapPositions =
    isBlocky && snapPoints && range > 0
      ? snapPoints.filter((pt) => pt >= min && pt <= max).map((pt) => ((pt - min) / range) * 100)
      : []

  return (
    <div
      ref={wrapRef}
      role="slider"
      tabIndex={0}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={effectiveValue}
      aria-label={ariaLabel}
      className={`nice-slider-wrap${isVertical ? ' vertical' : ''}${isBlocky ? ' blocky' : ''}${dragging ? ' dragging' : ''}${resetting ? ' resetting' : ''}${compact ? ' compact' : ''}${className ? ` ${className}` : ''}`}
      style={style}
      title={
        title ?? (defaultValue !== undefined ? 'Middle-click or double-click to reset' : undefined)
      }
      onKeyDown={handleKeyDown}
      onDoubleClick={(e) => {
        if (dblHandledRef.current) {
          dblHandledRef.current = false
          return
        }
        if (defaultValue !== undefined) {
          e.preventDefault()
          e.stopPropagation()
          triggerReset()
        }
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onAuxClick={(e) => {
        if (e.button === 1 && defaultValue !== undefined) {
          e.preventDefault()
          e.stopPropagation()
        }
      }}
    >
      <div ref={trackRef} className="nice-slider-track">
        {isBlocky && (
          <div className="nice-slider-ticks" aria-hidden="true">
            {tickPositions.map((pos, i) => (
              <span key={`t-${i}`} className="nice-slider-tick" style={{ left: `${pos}%` }} />
            ))}
            {snapPositions.map((pos, i) => (
              <span key={`s-${i}`} className="nice-slider-tick major" style={{ left: `${pos}%` }} />
            ))}
          </div>
        )}
        <div className="nice-slider-fill" style={fillStyle} />
      </div>
      <div
        className="nice-slider-ball"
        style={isVertical ? { bottom: `${pct}%` } : { left: `${pct}%` }}
      >
        <span className="nice-slider-val">{displayVal}</span>
      </div>
      <input
        type="range"
        tabIndex={-1}
        aria-hidden="true"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="nice-slider-input"
        aria-label={ariaLabel}
      />
    </div>
  )
}
