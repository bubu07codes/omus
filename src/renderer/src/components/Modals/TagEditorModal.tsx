import { useEffect, useRef, useState } from 'react'
import {
  X,
  FolderOpen,
  ImagePlus,
  Check,
  ChevronDown,
  ChevronUp,
  Search,
  RefreshCw
} from 'lucide-react'
import { Track } from '../../types'
import {
  fetchImageAsDataUrl,
  searchOnlineArtwork,
  type OnlineArtworkResult
} from '../../utils/coverSearch'

interface TagEditorModalProps {
  track: Track | null
  isOpen: boolean
  onClose: () => void
  onSave: (updatedTrack: Track) => Promise<void>
  onRevealInExplorer?: (filepath: string) => void
}

export function TagEditorModal({
  track,
  isOpen,
  onClose,
  onSave,
  onRevealInExplorer
}: TagEditorModalProps) {
  const [title, setTitle] = useState(track?.title || '')
  const [artist, setArtist] = useState(track?.artist || '')
  const [album, setAlbum] = useState(track?.album || '')
  const [cover, setCover] = useState(track?.cover || '')
  const [lyrics, setLyrics] = useState(track?.lyrics || '')
  const [isSaving, setIsSaving] = useState(false)
  const [wasOpen, setWasOpen] = useState(false)
  const [isLyricsExpanded, setIsLyricsExpanded] = useState(false)
  const [showCoverSearch, setShowCoverSearch] = useState(false)
  const [coverQuery, setCoverQuery] = useState('')
  const [coverResults, setCoverResults] = useState<OnlineArtworkResult[]>([])
  const [isSearchingCover, setIsSearchingCover] = useState(false)
  const [isApplyingCover, setIsApplyingCover] = useState(false)
  const [coverSearchDone, setCoverSearchDone] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const coverSearchReqRef = useRef(0)

  if (isOpen && track && !wasOpen) {
    setWasOpen(true)
    setTitle(track.title || '')
    setArtist(track.artist || '')
    setAlbum(track.album || '')
    setCover(track.cover || '')
    setLyrics(track.lyrics || '')
    setIsLyricsExpanded(false)
    setShowCoverSearch(false)
    setCoverQuery(`${track.artist || ''} ${track.title || ''}`.trim())
    setCoverResults([])
    setCoverSearchDone(false)
    setErrorMsg('')
  } else if (!isOpen && wasOpen) {
    setWasOpen(false)
  }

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

  if (!isOpen || !track) return null

  const handleSelectCover = async () => {
    if (window.api?.selectCover) {
      const b64 = await window.api.selectCover()
      if (b64) setCover(b64)
    }
  }

  const runCoverSearch = (queryStr: string): void => {
    const q = queryStr.trim()
    if (!q) return
    const reqId = ++coverSearchReqRef.current
    setIsSearchingCover(true)
    setCoverSearchDone(false)
    setErrorMsg('')
    void searchOnlineArtwork(q)
      .then((res) => {
        if (coverSearchReqRef.current === reqId) setCoverResults(res)
      })
      .catch(() => {
        if (coverSearchReqRef.current === reqId) setErrorMsg('Could not search online artwork.')
      })
      .finally(() => {
        if (coverSearchReqRef.current === reqId) {
          setIsSearchingCover(false)
          setCoverSearchDone(true)
        }
      })
  }

  const handleSave = async () => {
    setIsSaving(true)
    setErrorMsg('')
    try {
      const updated: Track = {
        ...track,
        title: title.trim() || track.title,
        artist: artist.trim(),
        album: album.trim(),
        cover,
        lyrics
      }
      await onSave(updated)
      onClose()
    } catch {
      setErrorMsg('Failed to save track changes. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 680 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>Edit Track</h3>
            <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
              Edit song info, cover art, and lyrics.
            </div>
          </div>
          <button className="btn-plain" onClick={onClose} title="Close (Esc)">
            <X size={16} />
          </button>
        </div>

        <div style={{ padding: 24, overflowY: 'auto' }}>
          <div style={{ display: 'flex', gap: 24, marginBottom: 20 }}>
            <div
              style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}
            >
              <div
                style={{
                  width: 140,
                  height: 140,
                  borderRadius: 12,
                  overflow: 'hidden',
                  background: 'var(--card-bg)',
                  border: '1px solid rgba(128,128,128,0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                {cover ? (
                  <img
                    src={cover}
                    alt=""
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>No Cover</span>
                )}
              </div>
              <button className="btn btn-ghost btn-sm" onClick={handleSelectCover}>
                <ImagePlus size={13} /> Upload Image
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                data-active={showCoverSearch}
                style={
                  showCoverSearch
                    ? { borderColor: 'var(--accent)', color: 'var(--accent)' }
                    : undefined
                }
                onClick={() => {
                  const next = !showCoverSearch
                  setShowCoverSearch(next)
                  if (next && coverResults.length === 0) {
                    const q = coverQuery.trim() || `${artist} ${title}`.trim()
                    if (q) {
                      setCoverQuery(q)
                      runCoverSearch(q)
                    }
                  }
                }}
              >
                <Search size={13} /> Search Online
              </button>
              {cover && (
                <button
                  className="btn-plain btn-xs"
                  style={{ color: '#f87171' }}
                  onClick={() => setCover('')}
                >
                  Remove Cover
                </button>
              )}
            </div>

            <div style={{ flex: 1 }}>
              <label className="lbl-caps">Title</label>
              <input
                className="field"
                style={{ marginBottom: 12 }}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !isSaving) {
                    e.preventDefault()
                    e.stopPropagation()
                    void handleSave()
                  }
                }}
              />

              <label className="lbl-caps">Artist</label>
              <input
                className="field"
                style={{ marginBottom: 12 }}
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !isSaving) {
                    e.preventDefault()
                    e.stopPropagation()
                    void handleSave()
                  }
                }}
              />

              <label className="lbl-caps">Album</label>
              <input
                className="field"
                value={album}
                onChange={(e) => setAlbum(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !isSaving) {
                    e.preventDefault()
                    e.stopPropagation()
                    void handleSave()
                  }
                }}
              />
            </div>
          </div>

          {showCoverSearch && (
            <div
              style={{
                marginBottom: 16,
                padding: 14,
                borderRadius: 12,
                background: 'rgba(128,128,128,0.08)',
                border: '1px solid rgba(128,128,128,0.16)'
              }}
            >
              <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                <div className="search-pill" style={{ flex: 1, maxWidth: 'none' }}>
                  <Search size={13} />
                  <input
                    type="text"
                    placeholder="Search song, artist, or album cover..."
                    value={coverQuery}
                    onChange={(e) => setCoverQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        e.stopPropagation()
                        runCoverSearch(coverQuery)
                      }
                    }}
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={isSearchingCover}
                  onClick={() => runCoverSearch(coverQuery)}
                >
                  {isSearchingCover ? <RefreshCw size={13} className="animate-spin" /> : 'Search'}
                </button>
              </div>
              {isSearchingCover ? (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
                    gap: 10
                  }}
                  aria-busy="true"
                  aria-label="Searching album covers"
                >
                  {Array.from({ length: 4 }).map((_, idx) => (
                    <div
                      key={idx}
                      style={{
                        border: '1px solid rgba(128,128,128,0.14)',
                        borderRadius: 10,
                        overflow: 'hidden',
                        background: 'var(--card-bg)'
                      }}
                    >
                      <div
                        className="skeleton-box"
                        style={{ width: '100%', aspectRatio: '1 / 1', borderRadius: 0 }}
                      />
                      <div style={{ padding: '7px' }}>
                        <div
                          className="skeleton-box skeleton-line sm"
                          style={{ width: `${65 + (idx % 2) * 20}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : coverResults.length > 0 ? (
                <>
                  {isApplyingCover && (
                    <div
                      style={{
                        fontSize: 11.5,
                        color: 'var(--accent)',
                        fontWeight: 700,
                        marginBottom: 8
                      }}
                    >
                      Downloading cover image...
                    </div>
                  )}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
                      gap: 10,
                      maxHeight: 220,
                      overflowY: 'auto'
                    }}
                  >
                    {coverResults.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        disabled={isApplyingCover}
                        title={`${item.album || item.title} — ${item.artist}`}
                        onClick={async () => {
                          if (!item.artworkUrl) return
                          setIsApplyingCover(true)
                          setErrorMsg('')
                          try {
                            const dataUrl = await fetchImageAsDataUrl(item.artworkUrl)
                            if (dataUrl) {
                              setCover(dataUrl)
                              if (!artist.trim() && item.artist) setArtist(item.artist)
                              if (!album.trim() && item.album) setAlbum(item.album)
                              setShowCoverSearch(false)
                            } else {
                              setErrorMsg('Failed to download the selected cover.')
                            }
                          } catch {
                            setErrorMsg('Failed to download the selected cover.')
                          } finally {
                            setIsApplyingCover(false)
                          }
                        }}
                        style={{
                          border: '1px solid rgba(128,128,128,0.2)',
                          borderRadius: 10,
                          overflow: 'hidden',
                          background: 'var(--card-bg)',
                          cursor: 'pointer',
                          padding: 0,
                          textAlign: 'left'
                        }}
                      >
                        <img
                          src={item.artworkUrl}
                          alt=""
                          style={{
                            width: '100%',
                            aspectRatio: '1 / 1',
                            objectFit: 'cover',
                            display: 'block'
                          }}
                        />
                        <div
                          style={{
                            padding: '5px 7px',
                            fontSize: 10.5,
                            fontWeight: 700,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }}
                        >
                          {item.album || item.title}
                        </div>
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <div
                  style={{
                    fontSize: 12,
                    color: 'var(--text-secondary)',
                    textAlign: 'center',
                    padding: 10
                  }}
                >
                  {coverSearchDone
                    ? 'No album covers found. Try a different search.'
                    : 'Click Search to find album covers online.'}
                </div>
              )}
            </div>
          )}

          <div style={{ marginBottom: 12 }}>
            <button
              className="btn-plain"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                width: '100%',
                padding: '8px 0',
                cursor: 'pointer'
              }}
              onClick={() => setIsLyricsExpanded((prev) => !prev)}
            >
              <span className="lbl-caps" style={{ margin: 0 }}>
                Lyrics {lyrics.trim() ? '(Added)' : ''}
              </span>
              {isLyricsExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>

            {isLyricsExpanded && (
              <>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 4 }}>
                  Supports plain text or timed [mm:ss.xx] lyrics.
                </div>
                <textarea
                  className="field"
                  style={{
                    height: 120,
                    marginTop: 8,
                    fontFamily: 'ui-monospace, monospace',
                    fontSize: 11,
                    resize: 'vertical'
                  }}
                  placeholder="[00:12.34] Lyrics line here..."
                  value={lyrics}
                  onChange={(e) => setLyrics(e.target.value)}
                />
              </>
            )}
          </div>

          {errorMsg && (
            <div style={{ fontSize: 12, color: '#f87171', marginBottom: 10, fontWeight: 600 }}>
              {errorMsg}
            </div>
          )}

          <div
            style={{
              marginTop: 12,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12
            }}
          >
            <span
              style={{
                fontSize: 11,
                color: 'var(--text-secondary)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                minWidth: 0,
                flex: 1
              }}
              title={track.filepath}
            >
              File: {track.filepath}
            </span>
            {onRevealInExplorer && (
              <button
                className="btn-plain"
                style={{
                  fontSize: 11,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  flexShrink: 0
                }}
                onClick={() => onRevealInExplorer(track.filepath)}
              >
                <FolderOpen size={13} /> Show in Explorer
              </button>
            )}
          </div>
        </div>

        <div className="modal-foot">
          <button className="btn-plain" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" disabled={isSaving} onClick={handleSave}>
            <Check size={14} /> {isSaving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  )
}
