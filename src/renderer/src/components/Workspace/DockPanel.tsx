import React, { memo, useEffect, useRef } from 'react'
import {
  Heart,
  ListMusic,
  Mic2,
  Music,
  Play,
  Pause,
  Shuffle,
  Trash2,
  X,
  Maximize2,
  Sliders,
  Moon,
  RefreshCw,
  ExternalLink
} from 'lucide-react'
import type { LyricLine as LyricLineType, Track, VisualizerMode } from '../../types'
import type { LyricWordState } from '../../hooks/useLyrics'
import { LyricLine, type LyricAppearanceSettings } from '../LyricLine'
import { QueueList } from '../Shared/QueueList'
import { AudioVisualizer } from '../Visualizer/AudioVisualizer'
import type { AppView, DockPanelType } from './WorkspaceTabs'

interface DockPanelProps {
  panel: DockPanelType
  width: number
  isResizing: boolean
  onResizeStart: (e: React.PointerEvent<HTMLDivElement>) => void
  onChangePanel: (panel: DockPanelType) => void
  onClose: () => void
  onPopOutToTab: (view: AppView) => void
  // Audio / queue state
  currentTrack: Track | null
  isPlaying: boolean
  queue: Track[]
  currentIndex: number | null
  likedTracks: Track[]
  isCurrentLiked: boolean
  albumColor?: string | null
  visualizerMode: VisualizerMode
  analyserNode: AnalyserNode | null
  // Lyrics state
  parsedLyrics: LyricLineType[]
  activeLyricIndex: number
  activeWordState: LyricWordState | null
  isSyncedLyrics: boolean
  isFetchingLyrics: boolean
  lyricSettings: LyricAppearanceSettings
  // Actions
  onTogglePlay: () => void
  onToggleLike: (trackId: string) => void
  onLoadQueueIndex: (idx: number, customQueue?: Track[]) => void
  onRemoveFromQueue: (idx: number) => void
  onReorderQueue?: (fromIdx: number, toIdx: number) => void
  onShuffleQueue: () => void
  onClearQueue: () => void
  onSeek: (secs: number) => void
  onFetchLyrics: () => void
  onOpenEQ: () => void
  onOpenSleepTimer: () => void
  onOpenFullscreen: () => void
  onOpenArtist?: (artistName: string) => void
  onOpenAlbum?: (albumName: string) => void
  onTrackContextMenu?: (e: React.MouseEvent, track: Track) => void
}

const formatDuration = (secs: number): string => {
  if (!secs || Number.isNaN(secs) || secs < 0) return '0:00'
  const m = Math.floor(secs / 60)
  const s = Math.floor(secs % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

export const DockPanel = memo(function DockPanel({
  panel,
  width,
  isResizing,
  onResizeStart,
  onChangePanel,
  onClose,
  onPopOutToTab,
  currentTrack,
  isPlaying,
  queue,
  currentIndex,
  likedTracks,
  isCurrentLiked,
  albumColor = null,
  visualizerMode,
  analyserNode,
  parsedLyrics,
  activeLyricIndex,
  activeWordState,
  isSyncedLyrics,
  isFetchingLyrics,
  lyricSettings,
  onTogglePlay,
  onToggleLike,
  onLoadQueueIndex,
  onRemoveFromQueue,
  onReorderQueue,
  onShuffleQueue,
  onClearQueue,
  onSeek,
  onFetchLyrics,
  onOpenEQ,
  onOpenSleepTimer,
  onOpenFullscreen,
  onOpenArtist,
  onOpenAlbum,
  onTrackContextMenu
}: DockPanelProps): React.ReactElement {
  const dockLyricsListRef = useRef<HTMLDivElement | null>(null)
  const userScrollUntilRef = useRef<number>(0)

  useEffect(() => {
    if (panel !== 'lyrics') return
    if (Date.now() < userScrollUntilRef.current) return
    const activeEl = dockLyricsListRef.current?.querySelector('.lyric-line[data-active="true"]')
    if (activeEl instanceof HTMLElement) {
      activeEl.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [panel, activeLyricIndex])

  const popOutTarget: AppView | null =
    panel === 'queue' ? 'queue' : panel === 'lyrics' ? 'lyrics' : null

  const panelTitle =
    panel === 'nowplaying'
      ? 'Now Playing'
      : panel === 'queue'
        ? 'Up Next'
        : panel === 'lyrics'
          ? 'Lyrics'
          : 'Liked Songs'

  const activeLine = activeLyricIndex >= 0 ? parsedLyrics[activeLyricIndex]?.text : ''
  const nextLine = activeLyricIndex >= 0 ? parsedLyrics[activeLyricIndex + 1]?.text : ''

  return (
    <aside
      className={`dock-panel${isResizing ? ' dock-resizing' : ''}`}
      style={{ width }}
      aria-label="Side panel"
    >
      <div className="dock-resizer" onPointerDown={onResizeStart} title="Resize side panel" />

      <div className="dock-header">
        <span className="dock-panel-title">{panelTitle}</span>
        <div className="dock-head-actions">
          {popOutTarget && (
            <button
              type="button"
              className="icon-btn xs"
              onClick={() => onPopOutToTab(popOutTarget)}
              title="Open in full tab"
              aria-label="Open in full tab"
            >
              <ExternalLink size={13} />
            </button>
          )}
          <button
            type="button"
            className="icon-btn xs"
            onClick={onClose}
            title="Close side panel"
            aria-label="Close side panel"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* NOW PLAYING ENLARGED */}
      {panel === 'nowplaying' && (
        <div key="nowplaying" className="dock-body dock-nowplaying">
          {!currentTrack ? (
            <div className="dock-empty">
              <Music size={42} />
              <div>Nothing playing right now</div>
            </div>
          ) : (
            <>
              <div
                className="dock-np-cover"
                onClick={onOpenFullscreen}
                title="Open fullscreen view (F)"
              >
                {currentTrack.cover ? (
                  <img src={currentTrack.cover} alt={currentTrack.title} />
                ) : (
                  <Music size={54} />
                )}
                <button
                  type="button"
                  className="dock-np-expand"
                  onClick={(e) => {
                    e.stopPropagation()
                    onOpenFullscreen()
                  }}
                  title="Fullscreen (F)"
                >
                  <Maximize2 size={14} />
                </button>
              </div>

              <div className="dock-np-info">
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className="dock-np-title" title={currentTrack.title}>
                    {currentTrack.title}
                  </div>
                  <div className="dock-np-artist" title={currentTrack.artist || 'Unknown Artist'}>
                    <span
                      className={currentTrack.artist && onOpenArtist ? 'artist-link' : undefined}
                      onClick={() => {
                        if (currentTrack.artist && onOpenArtist) {
                          onOpenArtist(currentTrack.artist)
                        }
                      }}
                    >
                      {currentTrack.artist || 'Unknown Artist'}
                    </span>
                  </div>
                  {currentTrack.album && (
                    <div className="dock-np-album" title={currentTrack.album}>
                      <span
                        className={onOpenAlbum ? 'album-link' : undefined}
                        onClick={() => {
                          if (currentTrack.album && onOpenAlbum) {
                            onOpenAlbum(currentTrack.album)
                          }
                        }}
                      >
                        {currentTrack.album}
                      </span>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  className="icon-btn sm"
                  onClick={() => onToggleLike(currentTrack.id)}
                  title={isCurrentLiked ? 'Unlike' : 'Like'}
                  style={isCurrentLiked ? { color: 'var(--accent)' } : undefined}
                >
                  <Heart size={18} fill={isCurrentLiked ? 'currentColor' : 'none'} />
                </button>
              </div>

              {visualizerMode !== 'off' && (
                <div className="dock-np-vis">
                  <AudioVisualizer
                    analyserNode={analyserNode}
                    isPlaying={isPlaying}
                    mode={visualizerMode}
                    accentColor="var(--accent)"
                    width={Math.min(Math.max(180, width - 48), 292)}
                    height={54}
                    barCount={24}
                  />
                </div>
              )}

              <div className="dock-np-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ flex: 1 }}
                  onClick={onTogglePlay}
                >
                  {isPlaying ? (
                    <>
                      <Pause size={14} fill="currentColor" /> Pause
                    </>
                  ) : (
                    <>
                      <Play size={14} fill="currentColor" /> Play
                    </>
                  )}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={onOpenEQ}
                  title="Equalizer (E)"
                >
                  <Sliders size={14} />
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={onOpenSleepTimer}
                  title="Sleep timer"
                >
                  <Moon size={14} />
                </button>
              </div>

              {parsedLyrics.length > 0 && (
                <button
                  type="button"
                  className="dock-lyrics-preview"
                  onClick={() => onChangePanel('lyrics')}
                  title="Open full lyrics"
                  style={
                    {
                      ...(albumColor ? { '--album-color': albumColor } : {}),
                      textAlign: lyricSettings.lyricAlignment
                    } as React.CSSProperties
                  }
                >
                  {currentTrack.cover && (
                    <span
                      className="dock-lyrics-preview-bg"
                      style={{
                        backgroundImage: `url("${currentTrack.cover.replace(/"/g, '\\"')}")`
                      }}
                      aria-hidden="true"
                    />
                  )}
                  <span className="dock-lyrics-preview-lbl">Lyrics preview</span>
                  <span
                    key={activeLyricIndex}
                    className="dock-lyrics-preview-lines"
                    style={{
                      textTransform: lyricSettings.lyricUppercase ? 'uppercase' : undefined
                    }}
                  >
                    <span className="dock-lyrics-preview-line">
                      {activeLine || parsedLyrics[0]?.text}
                    </span>
                    <span className="dock-lyrics-preview-next">{nextLine || '\u00A0'}</span>
                  </span>
                </button>
              )}
            </>
          )}
        </div>
      )}

      {/* UP NEXT QUEUE */}
      {panel === 'queue' && (
        <div key="queue" className="dock-body">
          <div className="dock-subhead">
            <div className="dock-subhead-meta">
              {queue.length} {queue.length === 1 ? 'song' : 'songs'}
            </div>
            {queue.length > 0 && (
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  type="button"
                  className="icon-btn xs"
                  onClick={onShuffleQueue}
                  title="Shuffle upcoming"
                >
                  <Shuffle size={13} />
                </button>
                <button
                  type="button"
                  className="icon-btn xs"
                  onClick={onClearQueue}
                  title="Clear queue"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            )}
          </div>

          {queue.length === 0 ? (
            <div className="dock-empty">
              <ListMusic size={24} />
              <div>Queue is empty</div>
            </div>
          ) : (
            <QueueList
              queue={queue}
              currentIndex={currentIndex}
              variant="sidebar"
              isVisible={panel === 'queue'}
              onLoadIndex={onLoadQueueIndex}
              onRemove={onRemoveFromQueue}
              onReorder={onReorderQueue}
              onContextMenu={onTrackContextMenu ? (e, t) => onTrackContextMenu(e, t) : undefined}
              onOpenArtist={onOpenArtist}
            />
          )}
        </div>
      )}

      {/* LYRICS SIDE PANEL */}
      {panel === 'lyrics' && (
        <div
          key="lyrics"
          className="dock-body"
          onWheel={() => {
            userScrollUntilRef.current = Date.now() + 4000
          }}
          onPointerDown={() => {
            userScrollUntilRef.current = Date.now() + 4000
          }}
        >
          <div className="dock-subhead">
            <div
              className="dock-subhead-meta"
              style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
            >
              {currentTrack ? currentTrack.title : 'No track playing'}
            </div>
            {currentTrack && (
              <button
                type="button"
                className="icon-btn xs"
                onClick={onFetchLyrics}
                disabled={isFetchingLyrics}
                title="Find lyrics online"
              >
                <RefreshCw
                  size={13}
                  style={isFetchingLyrics ? { animation: 'spin 1s linear infinite' } : undefined}
                />
              </button>
            )}
          </div>

          {!currentTrack ? (
            <div className="dock-empty">
              <Mic2 size={24} />
              <div>Play a song to view lyrics</div>
            </div>
          ) : parsedLyrics.length === 0 ? (
            <div className="dock-empty" style={{ gap: 10 }}>
              <Mic2 size={24} />
              <div>No lyrics loaded</div>
              <button
                type="button"
                className="btn btn-secondary btn-xs"
                disabled={isFetchingLyrics}
                onClick={onFetchLyrics}
              >
                {isFetchingLyrics ? 'Searching...' : 'Find Lyrics'}
              </button>
            </div>
          ) : (
            <div
              ref={dockLyricsListRef}
              className="dock-lyrics-list"
              style={
                {
                  textAlign: lyricSettings.lyricAlignment,
                  '--lyric-active-scale': lyricSettings.lyricActiveScale
                } as React.CSSProperties
              }
            >
              {parsedLyrics.map((line, i) => (
                <LyricLine
                  key={`${line.time}-${i}`}
                  line={line}
                  isActive={isSyncedLyrics && i === activeLyricIndex}
                  isPast={isSyncedLyrics && i < activeLyricIndex}
                  lyricAnimation={lyricSettings.lyricAnimation}
                  lyricAlignment={lyricSettings.lyricAlignment}
                  lyricFontSize={lyricSettings.lyricFontSize}
                  lyricLineGap={lyricSettings.lyricLineGap}
                  lyricInactiveBlur={isSyncedLyrics ? lyricSettings.lyricInactiveBlur : 0}
                  lyricDimLevel={isSyncedLyrics ? lyricSettings.lyricDimLevel : 0.9}
                  lyricActiveScale={lyricSettings.lyricActiveScale}
                  lyricUppercase={lyricSettings.lyricUppercase}
                  lyricBracketsSmall={lyricSettings.lyricBracketsSmall}
                  wordSyncMode={lyricSettings.wordSyncMode}
                  wordState={isSyncedLyrics && i === activeLyricIndex ? activeWordState : null}
                  variant="sidebar"
                  onSeek={onSeek}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* LIKED SONGS SIDE PANEL */}
      {panel === 'liked' && (
        <div key="liked" className="dock-body">
          <div className="dock-subhead">
            <div className="dock-subhead-meta">
              {likedTracks.length} {likedTracks.length === 1 ? 'song' : 'songs'}
            </div>
          </div>

          {likedTracks.length === 0 ? (
            <div className="dock-empty">
              <Heart size={24} />
              <div>No liked songs yet</div>
            </div>
          ) : (
            <div className="dock-list">
              {likedTracks.map((t, idx) => {
                const isCur = currentTrack?.id === t.id
                return (
                  <div
                    key={t.id}
                    className="dock-track-row"
                    data-active={isCur}
                    onClick={() => onLoadQueueIndex(idx, likedTracks)}
                    onContextMenu={(e) => onTrackContextMenu?.(e, t)}
                  >
                    <div className="dock-track-art">
                      {t.cover ? <img src={t.cover} alt="" loading="lazy" /> : <Music size={14} />}
                    </div>
                    <div className="dock-track-info">
                      <div className="dock-track-title" title={t.title}>
                        {t.title}
                      </div>
                      <div className="dock-track-sub">
                        <span
                          className={t.artist && onOpenArtist ? 'artist-link' : undefined}
                          onClick={(e) => {
                            if (t.artist && onOpenArtist) {
                              e.stopPropagation()
                              onOpenArtist(t.artist)
                            }
                          }}
                        >
                          {t.artist || 'Unknown Artist'}
                        </span>{' '}
                        · {formatDuration(t.duration)}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </aside>
  )
})
