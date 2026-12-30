import React, { useCallback, useEffect, useRef, useState } from 'react'
import { NiceSlider } from './NiceSlider'
import { volumeToSliderPos, sliderPosToVolume } from '../utils/volume'
import { SkipBack, SkipForward, Maximize2, Music, Mic2 } from 'lucide-react'
import { MorphEye, MorphPlayPause, MorphVolume } from './MorphIcons'
import type { LyricLine, Track } from '../types'

interface MiniPlayerProps {
  track: Track | null
  isPlaying: boolean
  isLoading: boolean
  currentTime: number
  duration: number
  volume: number
  isMuted: boolean
  parsedLyrics?: LyricLine[]
  activeLyricIndex?: number
  onTogglePlay: () => void
  onPrev: () => void
  onNext: () => void
  onSeek: (time: number) => void
  onToggleMute: () => void
  onVolumeChange: (volume: number) => void
  onRestore: () => void
  onClose?: () => void
}

const MINI_W = 368
const MINI_H_COMPACT = 128
const MINI_H_LYRICS = 236

const readStoredBool = (key: string, fallback: boolean): boolean => {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? fallback : raw === 'true'
  } catch {
    return fallback
  }
}

/**
 * Always-on-top corner mini-player (`368x128` compact, `368x236` with live
 * animated lyrics).
 *
 * Uses pointer-based window dragging instead of `-webkit-app-region: drag` so
 * mouse enter/move/leave events fire reliably across every pixel of the frame
 * and the bottom control bar responds immediately on hover.
 */
export function MiniPlayer({
  track,
  isPlaying,
  isLoading,
  currentTime,
  duration,
  volume,
  isMuted,
  parsedLyrics = [],
  activeLyricIndex = -1,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onToggleMute,
  onVolumeChange,
  onRestore
}: MiniPlayerProps): React.ReactElement {
  const scrubRef = useRef<HTMLDivElement | null>(null)
  const lyricsViewportRef = useRef<HTMLDivElement | null>(null)
  const lyricsTrackRef = useRef<HTMLDivElement | null>(null)
  const dragRef = useRef<{
    pointerId: number
    startMouseX: number
    startMouseY: number
    startWinX: number
    startWinY: number
  } | null>(null)

  const [hovered, setHovered] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [volOpen, setVolOpen] = useState(false)
  const [showLyrics, setShowLyrics] = useState<boolean>(() =>
    readStoredBool('omus_mini_lyrics', false)
  )
  const [blendMode, setBlendMode] = useState<boolean>(() => readStoredBool('omus_mini_blend', true))
  const scrubbingRef = useRef(false)
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const targetLyricIdxRef = useRef(-1)

  const clearHideTimer = useCallback((): void => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current)
      hideTimerRef.current = null
    }
  }, [])

  const showControls = useCallback((): void => {
    clearHideTimer()
    setHovered(true)
  }, [clearHideTimer])

  const scheduleHideControls = useCallback((): void => {
    if (dragRef.current || scrubbingRef.current) return
    clearHideTimer()
    hideTimerRef.current = setTimeout(() => {
      setHovered(false)
      setVolOpen(false)
    }, 140)
  }, [clearHideTimer])

  useEffect(() => {
    return () => clearHideTimer()
  }, [clearHideTimer])

  // Track pointer entering/leaving anywhere in the window so hover always
  // triggers immediately even over empty padding or text areas.
  useEffect(() => {
    const docEl = document.documentElement
    const onEnter = (): void => showControls()
    const onMove = (): void => showControls()
    const onLeave = (): void => scheduleHideControls()
    const onBlur = (): void => {
      if (!dragRef.current && !scrubbingRef.current) {
        clearHideTimer()
        setHovered(false)
        setVolOpen(false)
      }
    }

    docEl.addEventListener('pointerenter', onEnter)
    docEl.addEventListener('pointermove', onMove)
    docEl.addEventListener('pointerleave', onLeave)
    window.addEventListener('blur', onBlur)
    return () => {
      docEl.removeEventListener('pointerenter', onEnter)
      docEl.removeEventListener('pointermove', onMove)
      docEl.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('blur', onBlur)
    }
  }, [showControls, scheduleHideControls, clearHideTimer])

  useEffect(() => {
    try {
      localStorage.setItem('omus_mini_lyrics', String(showLyrics))
    } catch {
      /* empty */
    }
    void window.api.setMiniSize?.(MINI_W, showLyrics ? MINI_H_LYRICS : MINI_H_COMPACT)
  }, [showLyrics])

  useEffect(() => {
    try {
      localStorage.setItem('omus_mini_blend', String(blendMode))
    } catch {
      /* empty */
    }
    void window.api.setMiniOpacity?.(blendMode ? (hovered ? 1 : 0.94) : 1)
  }, [blendMode, hovered])

  // Smoothly glide the active lyric line to vertical center using GPU translateY.
  const scrollLyrics = useCallback((index: number, instant = false): void => {
    const viewport = lyricsViewportRef.current
    const trackEl = lyricsTrackRef.current
    if (!viewport || !trackEl) return
    const targetEl = trackEl.children[index] as HTMLElement | undefined
    if (!targetEl) {
      trackEl.style.transform = 'translateY(0px)'
      return
    }
    const padY = Math.round(viewport.clientHeight * 0.42)
    trackEl.style.paddingTop = `${padY}px`
    trackEl.style.paddingBottom = `${padY}px`

    const target = targetEl.offsetTop - (viewport.clientHeight - targetEl.clientHeight) / 2
    const max = Math.max(0, trackEl.scrollHeight - viewport.clientHeight)
    const clamped = Math.max(0, Math.min(max, target))

    if (instant) {
      trackEl.style.transition = 'none'
      trackEl.style.transform = `translateY(${-clamped}px)`
      void trackEl.offsetHeight
      trackEl.style.transition = ''
    } else {
      trackEl.style.transform = `translateY(${-clamped}px)`
    }
  }, [])

  const targetLyricIdx =
    parsedLyrics.length === 0
      ? -1
      : activeLyricIndex >= 0 && activeLyricIndex < parsedLyrics.length
        ? activeLyricIndex
        : 0

  // Keep ref in sync so the ResizeObserver always reads the live index.
  useEffect(() => {
    targetLyricIdxRef.current = targetLyricIdx
  }, [targetLyricIdx])

  // Smooth slide on line change.
  useEffect(() => {
    if (!showLyrics || targetLyricIdx < 0) return
    scrollLyrics(targetLyricIdx, false)
  }, [showLyrics, targetLyricIdx, scrollLyrics])

  // Instant snap on track change or when opening the lyrics pane.
  useEffect(() => {
    if (!showLyrics || targetLyricIdxRef.current < 0) return
    const id = requestAnimationFrame(() => {
      if (targetLyricIdxRef.current >= 0) scrollLyrics(targetLyricIdxRef.current, true)
    })
    return () => cancelAnimationFrame(id)
  }, [showLyrics, track?.id, parsedLyrics.length, scrollLyrics])

  // Re-center cleanly only if the lyrics viewport box actually changes size.
  // Reading from targetLyricIdxRef keeps this observer mounted across line
  // changes so it never cancels the smooth glide with an instant snap.
  useEffect(() => {
    if (!showLyrics) return
    const viewport = lyricsViewportRef.current
    if (!viewport) return
    const ro = new ResizeObserver(() => {
      const idx = targetLyricIdxRef.current
      if (idx >= 0) scrollLyrics(idx, true)
    })
    ro.observe(viewport)
    return () => ro.disconnect()
  }, [showLyrics, scrollLyrics])

  const seekFromClientX = (clientX: number): void => {
    const el = scrubRef.current
    if (!el || duration <= 0) return
    const rect = el.getBoundingClientRect()
    const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
    onSeek(pct * duration)
  }

  const handleDragStart = (e: React.PointerEvent<HTMLDivElement>): void => {
    if (e.button !== 0) return
    const target = e.target as HTMLElement | null
    if (target?.closest('button, input, .mini-art, .mini-scrub, .mini-volwrap, .mini-lyric-line')) {
      return
    }
    dragRef.current = {
      pointerId: e.pointerId,
      startMouseX: e.screenX,
      startMouseY: e.screenY,
      startWinX: window.screenX,
      startWinY: window.screenY
    }
    setDragging(true)
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const handleDragMove = (e: React.PointerEvent<HTMLDivElement>): void => {
    const d = dragRef.current
    if (!d || d.pointerId !== e.pointerId) return
    const nextX = d.startWinX + (e.screenX - d.startMouseX)
    const nextY = d.startWinY + (e.screenY - d.startMouseY)
    window.api.moveMiniWindow?.(nextX, nextY)
  }

  const handleDragEnd = (e: React.PointerEvent<HTMLDivElement>): void => {
    const d = dragRef.current
    if (!d || d.pointerId !== e.pointerId) return
    dragRef.current = null
    setDragging(false)
  }

  const progress = duration > 0 ? Math.min(1, Math.max(0, currentTime / duration)) : 0
  const controlsVisible = hovered || !blendMode

  return (
    <div
      className={`mini-player${controlsVisible ? ' show' : ''}${blendMode ? ' blend' : ''}${showLyrics ? ' has-lyrics' : ''}${dragging ? ' is-dragging' : ''}`}
      onPointerDown={handleDragStart}
      onPointerMove={handleDragMove}
      onPointerUp={handleDragEnd}
      onPointerCancel={handleDragEnd}
    >
      {/* Blurred album-art ambient backdrop */}
      {track?.cover && (
        <div
          className="mini-bg-blur"
          style={{ backgroundImage: `url("${track.cover.replace(/"/g, '\\"')}")` }}
          aria-hidden="true"
        />
      )}
      <div className="mini-bg-scrim" aria-hidden="true" />

      {/* Main horizontal strip */}
      <div className="mini-main">
        <div
          className="mini-art"
          onClick={onTogglePlay}
          role="button"
          aria-label={isPlaying ? 'Pause' : 'Play'}
        >
          {track?.cover ? (
            <img src={track.cover} alt="" draggable={false} />
          ) : (
            <div className="mini-no-cover">
              <Music size={20} opacity={0.55} />
            </div>
          )}
          {isPlaying && !isLoading && (
            <div className="mini-eq" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
          )}
          {isLoading && <div className="mini-loading-dot" aria-label="Loading" />}
        </div>

        <div className="mini-meta">
          <div className="mini-title">{track?.title || 'Nothing playing'}</div>
          <div className="mini-artist">{track?.artist || 'Unknown Artist'}</div>
        </div>
      </div>

      {/* Smooth animated live lyrics viewport */}
      {showLyrics && (
        <div ref={lyricsViewportRef} className="mini-lyrics-viewport">
          {parsedLyrics.length === 0 ? (
            <div className="mini-lyric-empty">No lyrics for this track</div>
          ) : (
            <div ref={lyricsTrackRef} className="mini-lyrics-track">
              {parsedLyrics.map((line, idx) => {
                const isActive = activeLyricIndex >= 0 && idx === activeLyricIndex
                const isPast = activeLyricIndex >= 0 && idx < activeLyricIndex
                return (
                  <div
                    key={`${track?.id || 't'}-${idx}-${line.time}`}
                    className={`mini-lyric-line${isActive ? ' active' : ''}${isPast ? ' past' : ''}`}
                    onClick={() => onSeek(line.time)}
                  >
                    {line.text || '• • •'}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* Control bar overlay/footer: slides & fades smoothly without squeezing lyrics */}
      <div className="mini-bar">
        <div className="mini-transport">
          <button type="button" className="mini-btn" onClick={onPrev} aria-label="Previous">
            <SkipBack size={13} />
          </button>
          <button
            type="button"
            className="mini-btn mini-play"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause' : 'Play'}
          >
            <MorphPlayPause playing={isPlaying} size={14} />
          </button>
          <button type="button" className="mini-btn" onClick={onNext} aria-label="Next">
            <SkipForward size={13} />
          </button>
        </div>

        <div className="mini-utility-row">
          <div
            className="mini-volwrap"
            onMouseEnter={() => setVolOpen(true)}
            onMouseLeave={() => setVolOpen(false)}
          >
            <div
              className={`mini-volslider${volOpen ? ' open' : ''}`}
              onMouseEnter={() => setVolOpen(true)}
              onMouseLeave={() => setVolOpen(false)}
            >
              <NiceSlider
                min={0}
                max={1}
                step={0.01}
                compact
                value={volumeToSliderPos(isMuted ? 0 : volume)}
                onChange={(p) => onVolumeChange(sliderPosToVolume(p))}
                formatValue={() => `${Math.round((isMuted ? 0 : volume) * 100)}%`}
                ariaLabel="Volume"
              />
            </div>
            <button
              type="button"
              className="mini-chip"
              onClick={onToggleMute}
              aria-label={isMuted ? 'Unmute' : 'Mute'}
            >
              <MorphVolume level={volume} muted={isMuted} size={12} />
            </button>
          </div>
          <button
            type="button"
            className="mini-chip"
            data-active={showLyrics ? 'true' : 'false'}
            onClick={() => setShowLyrics((v) => !v)}
            aria-label="Toggle miniplayer lyrics"
          >
            <Mic2 size={12} />
          </button>
          <button
            type="button"
            className="mini-chip"
            data-active={blendMode ? 'true' : 'false'}
            onClick={() => setBlendMode((v) => !v)}
            aria-label="Blend with screen"
          >
            <MorphEye visible={blendMode} size={12} />
          </button>
          <button
            type="button"
            className="mini-chip"
            onClick={onRestore}
            aria-label="Restore full window"
          >
            <Maximize2 size={12} />
          </button>
        </div>
      </div>

      {/* Edge-to-edge bottom progress scrubber */}
      <div
        ref={scrubRef}
        className="mini-scrub"
        onPointerDown={(e) => {
          if (e.button !== 0) return
          e.preventDefault()
          scrubbingRef.current = true
          e.currentTarget.setPointerCapture(e.pointerId)
          seekFromClientX(e.clientX)
        }}
        onPointerMove={(e) => {
          if (scrubbingRef.current) seekFromClientX(e.clientX)
        }}
        onPointerUp={() => {
          scrubbingRef.current = false
        }}
        onPointerCancel={() => {
          scrubbingRef.current = false
        }}
        aria-label="Seek"
      >
        <div className="mini-scrub-fill" style={{ transform: `scaleX(${progress})` }} />
      </div>
    </div>
  )
}
