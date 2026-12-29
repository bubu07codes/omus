import { useEffect, useRef, useState } from 'react'
import { X, Search, Check, RefreshCw } from 'lucide-react'
import { Track } from '../../types'

interface ManualLyricsModalProps {
  track: Track | null
  isOpen: boolean
  onClose: () => void
  onApplyLyrics: (lyrics: string) => void
}

interface SearchResult {
  id: number
  name: string
  trackName: string
  artistName: string
  albumName: string
  duration: number
  syncedLyrics?: string
  plainLyrics?: string
}

const formatResultDuration = (secs: number): string => {
  if (!secs || Number.isNaN(secs) || secs < 0) return ''
  const m = Math.floor(secs / 60)
  const s = Math.floor(secs % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

export function ManualLyricsModal({
  track,
  isOpen,
  onClose,
  onApplyLyrics
}: ManualLyricsModalProps) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [hasSearched, setHasSearched] = useState(false)
  const [searchError, setSearchError] = useState('')
  const [customLrc, setCustomLrc] = useState('')
  const [activeTab, setActiveTab] = useState<'search' | 'paste'>('search')
  const [wasOpen, setWasOpen] = useState(false)
  const searchReqRef = useRef(0)

  if (isOpen && track && !wasOpen) {
    setWasOpen(true)
    setQuery(`${track.artist || ''} ${track.title || ''}`.trim())
    setResults([])
    setHasSearched(false)
    setSearchError('')
    setCustomLrc(track.lyrics || '')
    setActiveTab('search')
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

  const handleSearch = async () => {
    const q = query.trim() || `${track.artist} ${track.title}`.trim()
    if (!q) return

    const reqId = ++searchReqRef.current
    setIsSearching(true)
    setHasSearched(true)
    setSearchError('')
    try {
      const url = `https://lrclib.net/api/search?q=${encodeURIComponent(q)}`
      const res = await fetch(url, { headers: { 'Lrclib-Client': 'omus v2.0.0' } })
      if (searchReqRef.current !== reqId) return
      if (res.ok) {
        const data = await res.json()
        if (searchReqRef.current !== reqId) return
        setResults(Array.isArray(data) ? data : [])
      } else {
        setResults([])
        setSearchError("Couldn't reach the lyrics server. Check your connection and try again.")
      }
    } catch {
      if (searchReqRef.current !== reqId) return
      setResults([])
      setSearchError("Couldn't reach the lyrics server. Check your connection and try again.")
    } finally {
      if (searchReqRef.current === reqId) setIsSearching(false)
    }
  }

  const handleSelectResult = (r: SearchResult) => {
    const lrc = r.syncedLyrics || r.plainLyrics || ''
    if (lrc) {
      onApplyLyrics(lrc)
      onClose()
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 640 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3
            style={{
              margin: 0,
              fontSize: 16,
              fontWeight: 900,
              minWidth: 0,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              paddingRight: 12
            }}
          >
            Find or Edit Lyrics — {track.title}
          </h3>
          <button
            className="btn-plain"
            style={{ flexShrink: 0 }}
            onClick={onClose}
            title="Close (Esc)"
          >
            <X size={16} />
          </button>
        </div>

        <div style={{ padding: '16px 24px', borderBottom: '1px solid rgba(128,128,128,0.1)' }}>
          <div className="seg">
            <button data-active={activeTab === 'search'} onClick={() => setActiveTab('search')}>
              <Search size={13} /> Search Online
            </button>
            <button data-active={activeTab === 'paste'} onClick={() => setActiveTab('paste')}>
              Paste Lyrics
            </button>
          </div>
        </div>

        <div style={{ padding: 24, maxHeight: 440, overflowY: 'auto' }}>
          {activeTab === 'search' ? (
            <>
              <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
                <div className="search-pill" style={{ flex: 1, maxWidth: 'none' }}>
                  <Search size={14} />
                  <input
                    type="text"
                    placeholder={`Search (e.g. "${track.artist} ${track.title}")`}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        e.stopPropagation()
                        void handleSearch()
                      }
                    }}
                  />
                </div>
                <button className="btn btn-primary" disabled={isSearching} onClick={handleSearch}>
                  {isSearching ? <RefreshCw size={14} className="animate-spin" /> : 'Search'}
                </button>
              </div>

              {isSearching ? (
                <div
                  style={{ display: 'flex', flexDirection: 'column', gap: 6 }}
                  aria-busy="true"
                  aria-label="Searching lyrics"
                >
                  {Array.from({ length: 4 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="pl-track"
                      style={{ padding: '10px 14px', borderRadius: 10, pointerEvents: 'none' }}
                    >
                      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <div
                          className="skeleton-box skeleton-line"
                          style={{ width: `${46 + (idx % 3) * 14}%` }}
                        />
                        <div
                          className="skeleton-box skeleton-line sm"
                          style={{ width: `${30 + (idx % 2) * 12}%` }}
                        />
                      </div>
                      <div
                        className="skeleton-box"
                        style={{ width: 54, height: 26, borderRadius: 6 }}
                      />
                    </div>
                  ))}
                </div>
              ) : results.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {results.map((r) => {
                    const hasLyricsText = Boolean(r.syncedLyrics || r.plainLyrics)
                    return (
                      <div
                        key={r.id}
                        className="pl-track"
                        style={{
                          padding: '10px 14px',
                          borderRadius: 10,
                          opacity: hasLyricsText ? 1 : 0.65,
                          cursor: hasLyricsText ? 'pointer' : 'default'
                        }}
                        onClick={() => hasLyricsText && handleSelectResult(r)}
                      >
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div
                            style={{
                              fontWeight: 800,
                              fontSize: 13,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            {r.trackName || r.name}
                          </div>
                          <div
                            style={{
                              fontSize: 11,
                              color: 'var(--text-secondary)',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            {r.artistName} {r.albumName ? `• ${r.albumName}` : ''}
                          </div>
                        </div>
                        <div
                          style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}
                        >
                          {r.duration > 0 && (
                            <span
                              style={{
                                fontSize: 11,
                                color: 'var(--text-secondary)',
                                fontVariantNumeric: 'tabular-nums'
                              }}
                            >
                              {formatResultDuration(r.duration)}
                            </span>
                          )}
                          <span
                            style={{
                              fontSize: 10,
                              fontWeight: 700,
                              padding: '2px 6px',
                              borderRadius: 4,
                              background: r.syncedLyrics
                                ? 'rgba(34,197,94,0.15)'
                                : 'rgba(128,128,128,0.15)',
                              color: r.syncedLyrics ? '#22c55e' : 'var(--text-secondary)'
                            }}
                          >
                            {r.syncedLyrics
                              ? 'Synced'
                              : r.plainLyrics
                                ? 'Plain text'
                                : 'Instrumental'}
                          </span>
                          <button
                            className="btn btn-ghost btn-sm"
                            disabled={!hasLyricsText}
                            onClick={(e) => {
                              e.stopPropagation()
                              if (hasLyricsText) handleSelectResult(r)
                            }}
                          >
                            Apply
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="pl-empty" style={{ border: 'none', padding: 20 }}>
                  {searchError
                    ? searchError
                    : hasSearched
                      ? 'No lyrics found. Try editing the search above.'
                      : 'Type artist or title above and click Search.'}
                </div>
              )}
            </>
          ) : (
            <div>
              <label className="lbl-caps" style={{ marginBottom: 6 }}>
                Paste timed (.lrc) or plain text lyrics
              </label>
              <div
                style={{
                  fontSize: 11,
                  color: 'var(--text-secondary)',
                  marginBottom: 8,
                  lineHeight: 1.5
                }}
              >
                Paste plain text lyrics, or timed {'[mm:ss.xx]'} lyrics. (Word-by-word{' '}
                {'<mm:ss.xx>'} tags are also supported.)
              </div>
              <textarea
                className="field"
                style={{
                  height: 220,
                  fontFamily: 'ui-monospace, monospace',
                  fontSize: 12,
                  resize: 'vertical'
                }}
                placeholder="Paste lyrics here..."
                value={customLrc}
                onChange={(e) => setCustomLrc(e.target.value)}
              />
            </div>
          )}
        </div>

        <div className="modal-foot" style={{ justifyContent: 'space-between' }}>
          <button className="btn-plain" onClick={onClose}>
            Close
          </button>
          {activeTab === 'paste' && (
            <button
              className="btn btn-primary btn-sm"
              disabled={!customLrc.trim()}
              onClick={() => {
                onApplyLyrics(customLrc)
                onClose()
              }}
            >
              <Check size={14} /> Apply Lyrics
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
