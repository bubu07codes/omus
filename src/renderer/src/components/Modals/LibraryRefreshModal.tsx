import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, ImagePlus, Mic2, Music, RefreshCw, Search, Sparkles, X } from 'lucide-react'
import type { Track } from '../../types'
import { fetchImageAsDataUrl, searchOnlineArtwork } from '../../utils/coverSearch'

interface LibraryRefreshModalProps {
  isOpen: boolean
  onClose: () => void
  library: Track[]
  onFetchLyrics: (track: Track) => Promise<string | null>
  onUpdateTrack: (updated: Track) => Promise<void>
  onToast: (title: string, msg?: string, type?: 'success' | 'info' | 'error') => void
}

type SongFilterPreset = 'missing_any' | 'missing_lyrics' | 'missing_cover' | 'all'

export function LibraryRefreshModal({
  isOpen,
  onClose,
  library,
  onFetchLyrics,
  onUpdateTrack,
  onToast
}: LibraryRefreshModalProps) {
  const [wasOpen, setWasOpen] = useState(false)
  const [wantLyrics, setWantLyrics] = useState(true)
  const [wantCover, setWantCover] = useState(true)
  const [wantMetadata, setWantMetadata] = useState(true)
  const [overwriteExisting, setOverwriteExisting] = useState(false)
  const [preset, setPreset] = useState<SongFilterPreset | null>('missing_any')
  const [search, setSearch] = useState('')
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set())

  const [isRunning, setIsRunning] = useState(false)
  const [isStopping, setIsStopping] = useState(false)
  const [progressIdx, setProgressIdx] = useState(0)
  const [progressTotal, setProgressTotal] = useState(0)
  const [currentTitle, setCurrentTitle] = useState('')
  const [stats, setStats] = useState<{ lyrics: number; covers: number; meta: number } | null>(null)
  const cancelRef = useRef(false)

  const getMatchingIds = (p: SongFilterPreset): Set<string> => {
    const ids = new Set<string>()
    for (const t of library) {
      const noLyrics = !t.lyrics?.trim()
      const noCover = !t.cover?.trim()
      const noMeta = !t.artist?.trim() || !t.album?.trim()
      if (
        p === 'all' ||
        (p === 'missing_any' && (noLyrics || noCover || noMeta)) ||
        (p === 'missing_lyrics' && noLyrics) ||
        (p === 'missing_cover' && noCover)
      ) {
        ids.add(t.id)
      }
    }
    return ids
  }

  if (isOpen && !wasOpen) {
    setWasOpen(true)
    setPreset('missing_any')
    setSelectedIds(getMatchingIds('missing_any'))
    setSearch('')
    setIsRunning(false)
    setIsStopping(false)
    setStats(null)
  } else if (!isOpen && wasOpen) {
    setWasOpen(false)
  }

  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isRunning) {
        e.stopPropagation()
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, isRunning, onClose])

  const visibleTracks = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return library
    return library.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        (t.artist || '').toLowerCase().includes(q) ||
        (t.album || '').toLowerCase().includes(q)
    )
  }, [library, search])

  if (!isOpen) return null

  const applyPreset = (p: SongFilterPreset) => {
    setPreset(p)
    setSelectedIds(getMatchingIds(p))
  }

  const toggleTrack = (id: string) => {
    setPreset(null)
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleStart = async () => {
    const targets = library.filter((t) => selectedIds.has(t.id))
    if (targets.length === 0 || (!wantLyrics && !wantCover && !wantMetadata)) return

    cancelRef.current = false
    setIsStopping(false)
    setIsRunning(true)
    setProgressIdx(0)
    setProgressTotal(targets.length)
    setStats(null)

    let lyricsCount = 0
    let coversCount = 0
    let metaCount = 0

    for (let i = 0; i < targets.length; i++) {
      if (cancelRef.current) break
      const track = targets[i]
      setProgressIdx(i + 1)
      setCurrentTitle(track.title)

      let nextTrack: Track = { ...track }
      let changed = false

      if (wantLyrics && (overwriteExisting || !track.lyrics?.trim())) {
        try {
          const lrc = await onFetchLyrics(track)
          if (lrc && lrc.trim()) {
            nextTrack = { ...nextTrack, lyrics: lrc }
            lyricsCount++
            changed = true
          }
        } catch {
          // continue batch
        }
      }

      const needCover = wantCover && (overwriteExisting || !track.cover?.trim())
      const needMeta =
        wantMetadata && (overwriteExisting || !track.artist?.trim() || !track.album?.trim())

      if ((needCover || needMeta) && !cancelRef.current) {
        try {
          const q = `${track.artist || ''} ${track.title}`.trim() || track.title
          const results = await searchOnlineArtwork(q, 3)
          const best = results[0]
          if (best) {
            if (needCover && best.artworkUrl) {
              const dataUrl = await fetchImageAsDataUrl(best.artworkUrl)
              if (dataUrl) {
                nextTrack = { ...nextTrack, cover: dataUrl }
                coversCount++
                changed = true
              }
            }
            if (needMeta) {
              let metaUpdated = false
              if ((overwriteExisting || !nextTrack.artist?.trim()) && best.artist) {
                nextTrack = { ...nextTrack, artist: best.artist }
                metaUpdated = true
              }
              if ((overwriteExisting || !nextTrack.album?.trim()) && best.album) {
                nextTrack = { ...nextTrack, album: best.album }
                metaUpdated = true
              }
              if (metaUpdated) {
                metaCount++
                changed = true
              }
            }
          }
        } catch {
          // continue batch
        }
      }

      if (changed) {
        await onUpdateTrack(nextTrack)
      }

      if (i < targets.length - 1 && !cancelRef.current) {
        await new Promise((r) => setTimeout(r, 200))
      }
    }

    setIsRunning(false)
    setIsStopping(false)
    setStats({ lyrics: lyricsCount, covers: coversCount, meta: metaCount })
    onToast(
      'Library refresh complete',
      `${coversCount} covers · ${lyricsCount} lyrics · ${metaCount} song info updated`,
      'success'
    )
  }

  const featureCards: Array<{
    key: string
    label: string
    desc: string
    active: boolean
    toggle: () => void
    Icon: typeof Mic2
  }> = [
    {
      key: 'lyrics',
      label: 'Lyrics',
      desc: 'Synced & plain text',
      active: wantLyrics,
      toggle: () => setWantLyrics((v) => !v),
      Icon: Mic2
    },
    {
      key: 'cover',
      label: 'Album Covers',
      desc: 'Square 1:1 artwork',
      active: wantCover,
      toggle: () => setWantCover((v) => !v),
      Icon: ImagePlus
    },
    {
      key: 'meta',
      label: 'Artist & Album',
      desc: 'Clean missing tags',
      active: wantMetadata,
      toggle: () => setWantMetadata((v) => !v),
      Icon: Music
    }
  ]

  return (
    <div className="modal-overlay" onClick={() => !isRunning && onClose()}>
      <div className="modal" style={{ maxWidth: 700 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Sparkles size={18} color="var(--accent)" />
            <div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>Refresh Library</h3>
              <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 1 }}>
                Automatically search online for missing lyrics, covers, and song details.
              </div>
            </div>
          </div>
          <button className="btn-plain" disabled={isRunning} onClick={onClose} title="Close (Esc)">
            <X size={16} />
          </button>
        </div>

        <div
          style={{
            padding: '20px 24px',
            maxHeight: '72vh',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 18
          }}
        >
          {/* Step 1: What to refresh */}
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                flexWrap: 'wrap',
                marginBottom: 10
              }}
            >
              <label className="lbl-caps" style={{ margin: 0 }}>
                What to update
              </label>
              <div className="seg">
                <button
                  type="button"
                  data-active={!overwriteExisting}
                  disabled={isRunning}
                  onClick={() => setOverwriteExisting(false)}
                >
                  Fill missing only
                </button>
                <button
                  type="button"
                  data-active={overwriteExisting}
                  disabled={isRunning}
                  onClick={() => setOverwriteExisting(true)}
                >
                  Replace existing
                </button>
              </div>
            </div>
            {overwriteExisting && (
              <div
                style={{
                  fontSize: 11.5,
                  fontWeight: 600,
                  color: '#f59e0b',
                  background: 'rgba(245, 158, 11, 0.1)',
                  border: '1px solid rgba(245, 158, 11, 0.28)',
                  borderRadius: 8,
                  padding: '6px 10px',
                  marginBottom: 10
                }}
              >
                Replace existing will overwrite any hand-edited covers, lyrics, or song info on
                selected tracks.
              </div>
            )}

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                gap: 10
              }}
            >
              {featureCards.map(({ key, label, desc, active, toggle, Icon }) => (
                <button
                  key={key}
                  type="button"
                  disabled={isRunning}
                  onClick={toggle}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '11px 12px',
                    borderRadius: 12,
                    textAlign: 'left',
                    cursor: isRunning ? 'default' : 'pointer',
                    fontFamily: 'var(--font)',
                    background: active
                      ? 'color-mix(in srgb, var(--accent) 14%, transparent)'
                      : 'var(--glass-bg)',
                    border: active
                      ? '1px solid color-mix(in srgb, var(--accent) 55%, transparent)'
                      : '1px solid var(--glass-edge)',
                    transition: 'var(--transition)'
                  }}
                >
                  <div
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 9,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      background: active ? 'var(--accent)' : 'rgba(128,128,128,0.14)',
                      color: active ? 'var(--bg)' : 'var(--text-secondary)'
                    }}
                  >
                    <Icon size={15} />
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        fontSize: 12.5,
                        fontWeight: 800,
                        color: 'var(--text-primary)'
                      }}
                    >
                      {label}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{desc}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Step 2: Song selection */}
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                flexWrap: 'wrap',
                marginBottom: 10
              }}
            >
              <label className="lbl-caps" style={{ margin: 0 }}>
                Songs ({selectedIds.size} of {library.length} selected)
              </label>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  disabled={isRunning}
                  onClick={() => {
                    setPreset(null)
                    setSelectedIds((prev) => {
                      const next = new Set(prev)
                      visibleTracks.forEach((t) => next.add(t.id))
                      return next
                    })
                  }}
                >
                  Select shown ({visibleTracks.length})
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  disabled={isRunning}
                  onClick={() => {
                    setPreset(null)
                    setSelectedIds(new Set())
                  }}
                >
                  Clear
                </button>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                flexWrap: 'wrap',
                marginBottom: 10
              }}
            >
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)' }}>
                  Quick select:
                </span>
                {(
                  [
                    ['missing_any', 'Missing Anything'],
                    ['missing_lyrics', 'Missing Lyrics'],
                    ['missing_cover', 'Missing Cover'],
                    ['all', 'All Songs']
                  ] as [SongFilterPreset, string][]
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    className="pl-opt-chip pl-opt-chip-sm"
                    data-active={preset === id}
                    disabled={isRunning}
                    onClick={() => applyPreset(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div
                className="search-pill"
                style={{ minWidth: 180, maxWidth: 230, padding: '6px 12px' }}
              >
                <Search size={13} />
                <input
                  type="text"
                  placeholder="Filter list..."
                  value={search}
                  disabled={isRunning}
                  onChange={(e) => setSearch(e.target.value)}
                  style={{ fontSize: 12 }}
                />
              </div>
            </div>

            <div
              style={{
                maxHeight: 230,
                overflowY: 'auto',
                borderRadius: 12,
                border: '1px solid var(--glass-edge)',
                background: 'var(--glass-bg)',
                padding: 6,
                display: 'flex',
                flexDirection: 'column',
                gap: 3
              }}
            >
              {visibleTracks.length === 0 ? (
                <div
                  style={{
                    padding: 20,
                    textAlign: 'center',
                    fontSize: 12,
                    color: 'var(--text-secondary)'
                  }}
                >
                  No songs match your filter.
                </div>
              ) : (
                visibleTracks.map((t) => {
                  const checked = selectedIds.has(t.id)
                  return (
                    <button
                      key={t.id}
                      type="button"
                      disabled={isRunning}
                      onClick={() => toggleTrack(t.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        width: '100%',
                        padding: '6px 10px',
                        borderRadius: 9,
                        border: 'none',
                        textAlign: 'left',
                        fontFamily: 'var(--font)',
                        cursor: isRunning ? 'default' : 'pointer',
                        background: checked
                          ? 'color-mix(in srgb, var(--accent) 10%, transparent)'
                          : 'transparent',
                        transition: 'background 0.15s ease'
                      }}
                    >
                      <span
                        style={{
                          width: 18,
                          height: 18,
                          borderRadius: 6,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          background: checked ? 'var(--accent)' : 'rgba(128,128,128,0.16)',
                          color: checked ? 'var(--bg)' : 'transparent',
                          border: checked ? 'none' : '1px solid rgba(128,128,128,0.28)'
                        }}
                      >
                        <Check size={12} strokeWidth={3} />
                      </span>
                      <div
                        style={{
                          width: 30,
                          height: 30,
                          borderRadius: 6,
                          overflow: 'hidden',
                          background: 'rgba(128,128,128,0.14)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}
                      >
                        {t.cover ? (
                          <img
                            src={t.cover}
                            alt=""
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        ) : (
                          <Music size={12} opacity={0.5} />
                        )}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: 12.5,
                            fontWeight: 700,
                            color: 'var(--text-primary)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }}
                        >
                          {t.title}
                        </div>
                        <div
                          style={{
                            fontSize: 11,
                            color: 'var(--text-secondary)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }}
                        >
                          {t.artist || 'Unknown Artist'}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 5, flexShrink: 0 }}>
                        {(!t.artist?.trim() || !t.album?.trim()) && (
                          <span
                            style={{
                              fontSize: 10,
                              fontWeight: 700,
                              padding: '2px 7px',
                              borderRadius: 999,
                              background: 'rgba(245,158,11,0.14)',
                              color: '#f59e0b'
                            }}
                          >
                            Missing info
                          </span>
                        )}
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 700,
                            padding: '2px 7px',
                            borderRadius: 999,
                            background: t.cover ? 'rgba(34,197,94,0.14)' : 'rgba(128,128,128,0.14)',
                            color: t.cover ? '#22c55e' : 'var(--text-secondary)'
                          }}
                        >
                          {t.cover ? 'Cover' : 'No cover'}
                        </span>
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 700,
                            padding: '2px 7px',
                            borderRadius: 999,
                            background: t.lyrics?.trim()
                              ? 'rgba(34,197,94,0.14)'
                              : 'rgba(128,128,128,0.14)',
                            color: t.lyrics?.trim() ? '#22c55e' : 'var(--text-secondary)'
                          }}
                        >
                          {t.lyrics?.trim() ? 'Lyrics' : 'No lyrics'}
                        </span>
                      </div>
                    </button>
                  )
                })
              )}
            </div>
          </div>

          {/* Progress / Result */}
          {isRunning && (
            <div
              style={{
                padding: '12px 14px',
                borderRadius: 12,
                background: 'var(--glass-bg)',
                border: '1px solid var(--glass-edge)'
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 12,
                  fontWeight: 700,
                  marginBottom: 8
                }}
              >
                <span
                  style={{
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }}
                >
                  Updating {currentTitle}...
                </span>
                <span style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--accent)' }}>
                  {progressIdx} / {progressTotal}
                </span>
              </div>
              <div
                style={{
                  height: 6,
                  borderRadius: 999,
                  background: 'rgba(128,128,128,0.2)',
                  overflow: 'hidden'
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${progressTotal > 0 ? Math.round((progressIdx / progressTotal) * 100) : 0}%`,
                    background: 'var(--accent)',
                    transition: 'width 0.2s ease'
                  }}
                />
              </div>
            </div>
          )}

          {stats && !isRunning && (
            <div
              style={{
                padding: '12px 14px',
                borderRadius: 12,
                background: 'rgba(34,197,94,0.12)',
                border: '1px solid rgba(34,197,94,0.25)',
                fontSize: 12.5,
                fontWeight: 700,
                color: '#22c55e',
                display: 'flex',
                alignItems: 'center',
                gap: 8
              }}
            >
              <Check size={15} />
              Updated {stats.covers} covers, {stats.lyrics} lyrics, and {stats.meta} song info
              entries.
            </div>
          )}
        </div>

        <div className="modal-foot" style={{ justifyContent: 'space-between' }}>
          {isRunning ? (
            <button
              type="button"
              className="btn btn-secondary"
              disabled={isStopping}
              onClick={() => {
                setIsStopping(true)
                cancelRef.current = true
              }}
            >
              {isStopping ? 'Stopping...' : 'Stop'}
            </button>
          ) : (
            <button type="button" className="btn-plain" onClick={onClose}>
              Close
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary"
            disabled={
              isRunning || selectedIds.size === 0 || (!wantLyrics && !wantCover && !wantMetadata)
            }
            onClick={() => void handleStart()}
          >
            <RefreshCw size={14} className={isRunning ? 'animate-spin' : ''} />
            {isRunning
              ? 'Refreshing...'
              : `Refresh ${selectedIds.size} Song${selectedIds.size === 1 ? '' : 's'}`}
          </button>
        </div>
      </div>
    </div>
  )
}
