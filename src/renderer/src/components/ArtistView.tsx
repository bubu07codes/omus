import React, { memo, useMemo, useState } from 'react'
import {
  ArrowLeft,
  Disc3,
  ListPlus,
  MoreVertical,
  Music,
  Play,
  Search,
  Shuffle,
  X
} from 'lucide-react'
import { MorphHeart, MorphPlayPause } from './MorphIcons'
import type { Track } from '../types'

interface ArtistViewProps {
  artistName: string
  allTracks: Track[]
  currentTrackId: string | null
  isPlaying: boolean
  likedTrackIds: string[]
  onBack: () => void
  onPlayTrack: (track: Track, queueTracks: Track[]) => void
  onTogglePlay: () => void
  onPlayAll: (tracks: Track[]) => void
  onShuffleAll: (tracks: Track[]) => void
  onToggleLike: (trackId: string) => void
  onAddToQueue: (track: Track) => void
  onTrackContextMenu?: (e: React.MouseEvent, track: Track) => void
  onOpenAlbum?: (albumName: string, artistName: string) => void
  formatTime: (secs: number) => string
}

export const ArtistView = memo(function ArtistView({
  artistName,
  allTracks,
  currentTrackId,
  isPlaying,
  likedTrackIds,
  onBack,
  onPlayTrack,
  onTogglePlay,
  onPlayAll,
  onShuffleAll,
  onToggleLike,
  onAddToQueue,
  onTrackContextMenu,
  onOpenAlbum,
  formatTime
}: ArtistViewProps): React.ReactElement {
  const [filterQuery, setFilterQuery] = useState('')
  const normalizedTarget = artistName.trim().toLowerCase()

  const tracks = useMemo(() => {
    return allTracks.filter((t) => {
      const a = (t.artist || '').trim().toLowerCase()
      if (!a) return false
      return (
        a === normalizedTarget ||
        a
          .split(/[,;&/]|feat\.?|ft\.?/i)
          .map((s) => s.trim())
          .includes(normalizedTarget)
      )
    })
  }, [allTracks, normalizedTarget])

  const filteredTracks = useMemo(() => {
    const q = filterQuery.trim().toLowerCase()
    if (!q) return tracks
    return tracks.filter(
      (t) => t.title.toLowerCase().includes(q) || (t.album || '').toLowerCase().includes(q)
    )
  }, [tracks, filterQuery])

  const heroCover = useMemo(() => tracks.find((t) => t.cover)?.cover || null, [tracks])

  const albums = useMemo(() => {
    const map = new Map<
      string,
      { name: string; artist: string; cover: string | null; count: number }
    >()
    for (const t of tracks) {
      const name = (t.album || 'Singles').trim()
      const existing = map.get(name)
      if (existing) {
        existing.count += 1
        if (!existing.cover && t.cover) existing.cover = t.cover
      } else {
        map.set(name, {
          name,
          artist: t.artist || artistName,
          cover: t.cover || null,
          count: 1
        })
      }
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count)
  }, [tracks, artistName])

  const totalDuration = useMemo(
    () => tracks.reduce((sum, t) => sum + (t.duration || 0), 0),
    [tracks]
  )

  const isPlayingArtist = Boolean(currentTrackId && tracks.some((t) => t.id === currentTrackId))

  return (
    <div key={artistName} className="view-fade">
      <div className="home-detail-back" style={{ marginBottom: 14 }}>
        <button className="btn btn-ghost btn-sm" onClick={onBack}>
          <ArrowLeft size={14} />
          Back
        </button>
      </div>

      {/* Matches omus's native Album / Playlist hero layout */}
      <div className="home-detail-hero">
        <div className="home-detail-art" style={{ borderRadius: '50%' }}>
          {heroCover ? (
            <img src={heroCover} alt={artistName} />
          ) : (
            <Music size={42} opacity={0.35} />
          )}
        </div>
        <div className="home-detail-info">
          <div className="home-detail-type">ARTIST</div>
          <h1 className="home-detail-title">{artistName}</h1>
          <p className="home-detail-sub">
            {tracks.length} {tracks.length === 1 ? 'track' : 'tracks'} · {albums.length}{' '}
            {albums.length === 1 ? 'release' : 'releases'}
            {totalDuration > 0 ? ` · ${formatTime(totalDuration)}` : ''}
          </p>
          {tracks.length > 0 && (
            <div className="home-detail-actions">
              <button
                type="button"
                className="play-lg"
                title={isPlayingArtist && isPlaying ? 'Pause' : 'Play All'}
                onClick={() => {
                  if (isPlayingArtist) onTogglePlay()
                  else onPlayAll(tracks)
                }}
              >
                {isPlayingArtist ? (
                  <MorphPlayPause playing={isPlaying} size={22} />
                ) : (
                  <Play size={22} style={{ marginLeft: 3 }} />
                )}
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-pill"
                onClick={() => onShuffleAll(tracks)}
              >
                <Shuffle size={14} />
                Shuffle
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Releases — reuses omus's native .album-grid / .album-card */}
      {albums.length > 0 && (
        <section style={{ marginTop: 22 }}>
          <div className="artist-section-head" style={{ marginBottom: 10 }}>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>Releases</h3>
          </div>
          <div className="album-grid">
            {albums.map((alb) => (
              <div
                key={alb.name}
                className="album-card"
                role="button"
                tabIndex={0}
                onClick={() => onOpenAlbum?.(alb.name, alb.artist)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onOpenAlbum?.(alb.name, alb.artist)
                  }
                }}
                title={alb.name}
              >
                <div className="album-card-art">
                  {alb.cover ? (
                    <img src={alb.cover} alt={alb.name} />
                  ) : (
                    <div className="album-card-empty">
                      <Disc3 size={28} opacity={0.35} />
                    </div>
                  )}
                </div>
                <div className="album-card-meta">
                  <div className="album-card-title">{alb.name}</div>
                  <div className="album-card-sub">
                    {alb.count} {alb.count === 1 ? 'track' : 'tracks'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Tracks — reuses omus's native .home-detail-list / .tile-row */}
      <section style={{ marginTop: 24 }}>
        <div className="artist-section-head" style={{ marginBottom: 10 }}>
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>Tracks</h3>
          {tracks.length > 5 && (
            <div className="artist-filter-wrap">
              <Search size={13} className="artist-filter-icon" />
              <input
                type="text"
                className="artist-filter-input"
                placeholder="Filter tracks..."
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                style={filterQuery ? { paddingRight: 28 } : undefined}
              />
              {filterQuery && (
                <button
                  type="button"
                  className="icon-btn xs"
                  title="Clear filter"
                  aria-label="Clear filter"
                  onClick={() => setFilterQuery('')}
                  style={{
                    position: 'absolute',
                    right: 6,
                    top: '50%',
                    transform: 'translateY(-50%)'
                  }}
                >
                  <X size={12} />
                </button>
              )}
            </div>
          )}
        </div>

        {filteredTracks.length === 0 ? (
          <div
            style={{
              fontSize: 13,
              color: 'var(--text-secondary)',
              padding: '16px 0',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              flexWrap: 'wrap'
            }}
          >
            <span>
              {tracks.length === 0
                ? `No local tracks found for ${artistName}.`
                : `No tracks matching "${filterQuery}".`}
            </span>
            {tracks.length === 0 ? (
              <button type="button" className="btn btn-ghost btn-xs" onClick={onBack}>
                Go back
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-secondary btn-xs"
                onClick={() => setFilterQuery('')}
              >
                Clear filter
              </button>
            )}
          </div>
        ) : (
          <div className="home-detail-list">
            {filteredTracks.map((t, i) => {
              const isCur = t.id === currentTrackId
              const liked = likedTrackIds.includes(t.id)
              return (
                <div
                  key={t.id}
                  className="tile-row"
                  data-active={isCur}
                  onClick={() => {
                    if (isCur) onTogglePlay()
                    else onPlayTrack(t, tracks)
                  }}
                  onContextMenu={(e) => onTrackContextMenu?.(e, t)}
                  title={`${t.title} — ${t.album || 'Single'}`}
                >
                  <span className="tile-row-idx">
                    {isCur && isPlaying ? (
                      <div className="eq" style={{ margin: '0 auto' }}>
                        <span />
                        <span />
                        <span />
                      </div>
                    ) : (
                      i + 1
                    )}
                  </span>
                  <span className="tile-row-art">
                    {t.cover ? <img src={t.cover} alt="" /> : <Music size={15} opacity={0.4} />}
                  </span>
                  <span className="tile-row-main">
                    <span className="tile-row-title">{t.title}</span>
                    <span className="tile-row-sub">{t.album || 'Single'}</span>
                  </span>
                  <span className="artist-track-actions" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      className="artist-row-icon-btn"
                      title="Add to queue"
                      onClick={() => onAddToQueue(t)}
                    >
                      <ListPlus size={14} />
                    </button>
                    <button
                      type="button"
                      className={`artist-row-icon-btn${liked ? ' is-liked' : ''}`}
                      title={liked ? 'Unlike' : 'Like'}
                      onClick={() => onToggleLike(t.id)}
                    >
                      <MorphHeart liked={liked} size={14} />
                    </button>
                    {onTrackContextMenu && (
                      <button
                        type="button"
                        className="artist-row-icon-btn"
                        title="More options"
                        aria-label="More options"
                        onClick={(e) => onTrackContextMenu(e, t)}
                      >
                        <MoreVertical size={14} />
                      </button>
                    )}
                  </span>
                  <span className="tile-row-time">{formatTime(t.duration)}</span>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
})
