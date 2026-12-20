import React from 'react'
import { Pause, Play } from 'lucide-react'

interface BaseMorphProps {
  size?: number
  className?: string
  style?: React.CSSProperties
}

/**
 * Play <-> Pause morph powered by the real Lucide Play & Pause icons so it
 * matches every other icon in the app seamlessly while cross-morphing with a
 * crisp spring curve.
 */
export function MorphPlayPause({
  playing,
  size = 20,
  className,
  style
}: BaseMorphProps & { playing: boolean }): React.ReactElement {
  return (
    <span
      aria-hidden="true"
      className={
        className ? `morph-icon morph-play-pause ${className}` : 'morph-icon morph-play-pause'
      }
      data-playing={playing ? 'true' : 'false'}
      style={{ width: size, height: size, ...style }}
    >
      <Play
        size={size}
        fill="currentColor"
        className="morph-pp-layer morph-pp-play"
        style={{ marginLeft: size >= 18 ? 1.5 : 1 }}
      />
      <Pause size={size} fill="currentColor" className="morph-pp-layer morph-pp-pause" />
    </span>
  )
}

/**
 * Volume icon whose rounded sound waves smoothly retract and morph into an X when muted.
 */
export function MorphVolume({
  level,
  muted,
  size = 18,
  className,
  style
}: BaseMorphProps & { level: number; muted?: boolean }): React.ReactElement {
  const isMuted = Boolean(muted) || level <= 0.001
  const showLowWave = !isMuted && level > 0.001
  const showHighWave = !isMuted && level > 0.5

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className ? `morph-icon morph-volume ${className}` : 'morph-icon morph-volume'}
      data-muted={isMuted ? 'true' : 'false'}
      style={style}
    >
      <path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z" />
      <path
        className="morph-vol-wave morph-vol-low"
        d="M15.8 9.2a4.6 4.6 0 0 1 0 5.6"
        data-active={showLowWave ? 'true' : 'false'}
      />
      <path
        className="morph-vol-wave morph-vol-high"
        d="M19.1 18.1a8.6 8.6 0 0 0 0-12.2"
        data-active={showHighWave ? 'true' : 'false'}
      />
      <g className="morph-vol-mute" data-active={isMuted ? 'true' : 'false'}>
        <line x1="21.5" y1="9.5" x2="16.5" y2="14.5" />
        <line x1="16.5" y1="9.5" x2="21.5" y2="14.5" />
      </g>
    </svg>
  )
}

/**
 * Rounded Heart icon that smoothly fills and springs slightly when liked/active.
 */
export function MorphHeart({
  liked,
  size = 16,
  className,
  style
}: BaseMorphProps & { liked: boolean }): React.ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className ? `morph-icon morph-heart ${className}` : 'morph-icon morph-heart'}
      data-liked={liked ? 'true' : 'false'}
      style={style}
    >
      <path
        className="morph-heart-fill"
        d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"
      />
    </svg>
  )
}

/**
 * Rounded Repeat icon whose "1" badge smoothly pops in/out between off/all/one modes.
 */
export function MorphRepeat({
  mode,
  size = 16,
  className,
  style
}: BaseMorphProps & { mode: 'off' | 'all' | 'one' }): React.ReactElement {
  const isOne = mode === 'one'
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className ? `morph-icon morph-repeat ${className}` : 'morph-icon morph-repeat'}
      data-mode={mode}
      style={style}
    >
      <path d="m17 2 4 4-4 4" />
      <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
      <path d="m7 22-4-4 4-4" />
      <path d="M21 13v1a4 4 0 0 1-4 4H3" />
      <path className="morph-repeat-one" d="M11 10h1v4" data-active={isOne ? 'true' : 'false'} />
    </svg>
  )
}

/**
 * Rounded Shuffle icon that smoothly pops and lights a tiny dot when active.
 */
export function MorphShuffle({
  active,
  size = 16,
  className,
  style
}: BaseMorphProps & { active: boolean }): React.ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className ? `morph-icon morph-shuffle ${className}` : 'morph-icon morph-shuffle'}
      data-active={active ? 'true' : 'false'}
      style={style}
    >
      <path d="m18 14 4 4-4 4" />
      <path d="m18 2 4 4-4 4" />
      <path d="M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22" />
      <path d="M2 6h1.972a4 4 0 0 1 3.6 2.2" />
      <path d="M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45" />
    </svg>
  )
}

/**
 * Rounded sidebar collapse/expand icon whose chevron smoothly flips horizontally.
 */
export function MorphPanelLeft({
  collapsed,
  size = 16,
  className,
  style
}: BaseMorphProps & { collapsed: boolean }): React.ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={
        className ? `morph-icon morph-panel-left ${className}` : 'morph-icon morph-panel-left'
      }
      data-collapsed={collapsed ? 'true' : 'false'}
      style={style}
    >
      <rect x="3" y="3" width="18" height="18" rx="4" />
      <path className="morph-panel-divider" d="M9 3v18" />
      <path className="morph-panel-chevron" d="m16 15-3-3 3-3" />
    </svg>
  )
}

/**
 * Eye <-> EyeOff icon whose diagonal slash draws smoothly across the eye.
 */
export function MorphEye({
  visible,
  size = 15,
  className,
  style
}: BaseMorphProps & { visible: boolean }): React.ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className ? `morph-icon morph-eye ${className}` : 'morph-icon morph-eye'}
      data-visible={visible ? 'true' : 'false'}
      style={style}
    >
      <path
        className="morph-eye-body"
        d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"
      />
      <circle className="morph-eye-pupil" cx="12" cy="12" r="3" />
      <line
        className="morph-eye-slash"
        x1="3"
        y1="3"
        x2="21"
        y2="21"
        data-active={!visible ? 'true' : 'false'}
      />
    </svg>
  )
}
