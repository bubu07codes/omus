import React, { useEffect, useRef, useState } from 'react'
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

const readStoredBool = (key: string, fallback: boolean): boolean => {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? fallback : raw === 'true'
  } catch {
    return fallback
  }
}

/**
 * Sleek always-on-top corner mini-player (`368x132` compact bar, expanding to
 * `368x226` when live lyrics are enabled). Supports corner screen-blending
 * (soft resting opacity that brightens to 100% on hover) and edge-to-edge
 * progress scrubbing.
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
  const [hovered, setHovered] = useState(false)
  const [volOpen, setVolOpen] = useState(false)
  const [showLyrics, setShowLyrics] = useState<boolean>(() =>
    readStoredBool('omus_mini_lyrics', false)
  )
  const [blendMode, setBlendMode] = useState<boolean>(() => readStoredBool('omus_mini_blend', true))
  const scrubbingRef = useRef(false)
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current)
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem('omus_mini_lyrics', String(showLyrics))
    } catch {
      /* empty */
    }
    void window.api.setMiniSize?.(368, showLyrics ? 226 : 132)
  }, [showLyrics])

  useEffect(() => {
    try {
      localStorage.setItem('omus_mini_blend', String(blendMode))
    } catch {
      /* empty */
    }
    void window.api.setMiniOpacity?.(blendMode ? (hovered ? 1 : 0.93) : 1)
  }, [blendMode, hovered])

  const handleEnter = (): void => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current)
      hideTimerRef.current = null
    }
    setHovered(true)
  }

  const handleLeave = (): void => {
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current)
    hideTimerRef.current = setTimeout(() => {
      setHovered(false)
      setVolOpen(false)
    }, 140)
  }

  const seekFromClientX = (clientX: number): void => {
    const el = scrubRef.current
    if (!el || duration <= 0) return
    const rect = el.getBoundingClientRect()
    const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
    onSeek(pct * duration)
  }

  const progress = duration > 0 ? Math.min(1, Math.max(0, currentTime / duration)) : 0

  const isIntro = parsedLyrics.length > 0 && activeLyricIndex < 0
  const safeIdx =
    parsedLyrics.length === 0
      ? -1
      : activeLyricIndex >= 0 && activeLyricIndex < parsedLyrics.length
        ? activeLyricIndex
        : -1
  const activeLyric = isIntro ? '• • •' : safeIdx >= 0 ? parsedLyrics[safeIdx]?.text : ''
  const nextLyric = isIntro
    ? parsedLyrics[0]?.text || ''
    : safeIdx >= 0 && safeIdx + 1 < parsedLyrics.length
      ? parsedLyrics[safeIdx + 1]?.text || ''
      : ''

  return (
    <div
      className={`mini-player${hovered ? ' show' : ''}${blendMode ? ' blend' : ''}${showLyrics ? ' has-lyrics' : ''}`}
      onMouseEnter={handleEnter}
      onMouseMove={handleEnter}
      onMouseLeave={handleLeave}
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

      {/* Main horizontal strip (draggable background, crisp controls) */}
      <div className="mini-main">
        <div className="mini-art" onClick={onTogglePlay} title={isPlaying ? 'Pause' : 'Play'}>
          {track?.cover ? (
            <img src={track.cover} alt="" draggable={false} />
          ) : (
            <div className="mini-no-cover">
              <Music size={22} opacity={0.55} />
            </div>
          )}
          {isPlaying && !isLoading && (
            <div className="mini-eq" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
          )}
          {isLoading && <div className="mini-loading-dot" title="Loading…" />}
        </div>

        <div className="mini-meta">
          <div className="mini-title" title={track?.title || ''}>
            {track?.title || 'Nothing playing'}
          </div>
          <div className="mini-artist" title={track?.artist || ''}>
            {track?.artist || 'Unknown Artist'}
          </div>
        </div>
      </div>

      {/* Optional live lyrics strip */}
      {showLyrics && (
        <div className="mini-lyrics-box">
          {parsedLyrics.length === 0 ? (
            <div className="mini-lyric-empty">No lyrics for this track</div>
          ) : (
            <>
              <div className="mini-lyric-active">{activeLyric}</div>
              {nextLyric && <div className="mini-lyric-next">{nextLyric}</div>}
            </>
          )}
        </div>
      )}

      {/* Clean single control row: transport left, utilities right */}
      <div className="mini-bar">
        <div className="mini-transport">
          <button
            type="button"
            className="mini-btn"
            onClick={onPrev}
            title="Previous (Shift+←)"
            aria-label="Previous"
          >
            <SkipBack size={13} />
          </button>
          <button
            type="button"
            className="mini-btn mini-play"
            onClick={onTogglePlay}
            title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
            aria-label={isPlaying ? 'Pause' : 'Play'}
          >
            <MorphPlayPause playing={isPlaying} size={14} />
          </button>
          <button
            type="button"
            className="mini-btn"
            onClick={onNext}
            title="Next (Shift+→)"
            aria-label="Next"
          >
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
                title={`Volume: ${Math.round((isMuted ? 0 : volume) * 100)}%`}
                ariaLabel="Volume"
              />
            </div>
            <button
              type="button"
              className="mini-chip"
              onClick={onToggleMute}
              title={isMuted ? 'Unmute (M)' : 'Mute (M)'}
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
            title={showLyrics ? 'Hide lyrics' : 'Show lyrics'}
            aria-label="Toggle miniplayer lyrics"
          >
            <Mic2 size={12} />
          </button>
          <button
            type="button"
            className="mini-chip"
            data-active={blendMode ? 'true' : 'false'}
            onClick={() => setBlendMode((v) => !v)}
            title={blendMode ? 'Blend with screen: On' : 'Blend with screen: Off'}
            aria-label="Blend with screen"
          >
            <MorphEye visible={blendMode} size={12} />
          </button>
          <button
            type="button"
            className="mini-chip"
            onClick={onRestore}
            title="Restore full window"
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
        title="Seek"
      >
        <div className="mini-scrub-fill" style={{ transform: `scaleX(${progress})` }} />
      </div>
    </div>
  )
}
