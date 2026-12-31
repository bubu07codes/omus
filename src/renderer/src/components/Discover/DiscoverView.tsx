import React, { memo, useEffect, useMemo, useRef, useState } from 'react'
import {
  Download,
  Music,
  Play,
  Pause,
  Search,
  Loader2,
  Sparkles,
  Globe,
  PlayCircle,
  X,
  LayoutGrid,
  LayoutList,
  Check,
  ArrowLeft,
  ListMusic,
  HelpCircle,
  AlertTriangle,
  ChevronRight,
  Disc3
} from 'lucide-react'
import type { DiscoverItem, DiscoverProgress, DiscoverSearchKind, Track } from '../../types'

interface DiscoverViewProps {
  library: Track[]
  activeDownloads: Record<string, { item: DiscoverItem; progress: DiscoverProgress }>
  onStartDownload: (item: DiscoverItem, silent?: boolean) => Promise<boolean>
  onCancelDownload: (id: string) => void
  isDownloadCancelled?: (id: string) => boolean
  onPlayTrack: (track: Track) => void
  onPreviewActiveChange?: (active: boolean) => void
  addToast: (title: string, message?: string, type?: 'success' | 'info' | 'error') => void
  appVolume?: number
  externalQuery?: { id: number; query: string } | null
}

type DiscoverSource = 'youtube' | 'audius' | 'archive'

const QUICK_PROMPTS = ['Chill synth', 'Lofi beats', 'Ambient focus', 'Indie rock', 'Electronic']

const SOURCE_LABELS: Record<DiscoverSource, string> = {
  youtube: 'YouTube',
  audius: 'Audius',
  archive: 'Internet Archive'
}

const formatDuration = (secs: number): string => {
  if (!secs || Number.isNaN(secs) || secs < 0) return '—'
  const m = Math.floor(secs / 60)
  const s = Math.floor(secs % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

const normalizeKey = (title: string, artist: string): string =>
  `${title.trim().toLowerCase()}│${artist.trim().toLowerCase()}`

export const DiscoverView = memo(function DiscoverView({
  library,
  activeDownloads,
  onStartDownload,
  onCancelDownload,
  isDownloadCancelled,
  onPlayTrack,
  onPreviewActiveChange,
  addToast,
  appVolume = 1,
  externalQuery = null
}: DiscoverViewProps): React.ReactElement {
  const [query, setQuery] = useState('')
  const [source, setSource] = useState<DiscoverSource>('youtube')
  const [searchKind, setSearchKind] = useState<DiscoverSearchKind>('songs')
  const [layout, setLayout] = useState<'grid' | 'list'>('grid')
  const [ytDlpInstalled, setYtDlpInstalled] = useState<boolean | null>(null)
  const [isInstallingYtDlp, setIsInstallingYtDlp] = useState(false)
  const [ytDlpAgreed, setYtDlpAgreed] = useState(false)
  const [items, setItems] = useState<DiscoverItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [selectedPlaylist, setSelectedPlaylist] = useState<DiscoverItem | null>(null)
  const [playlistTracks, setPlaylistTracks] = useState<DiscoverItem[]>([])
  const [isLoadingPlaylist, setIsLoadingPlaylist] = useState(false)
  const [isDownloadingAll, setIsDownloadingAll] = useState(false)

  const [discoverAccepted, setDiscoverAccepted] = useState<boolean>(() => {
    try {
      return localStorage.getItem('omus_discover_accepted_v1') === '1'
    } catch {
      return false
    }
  })
  const [showGuide, setShowGuide] = useState<boolean>(() => {
    try {
      return localStorage.getItem('omus_discover_accepted_v1') !== '1'
    } catch {
      return true
    }
  })
  const [legalChecked, setLegalChecked] = useState<boolean>(false)

  const searchInputRef = useRef<HTMLInputElement>(null)
  const previewAudioRef = useRef<HTMLAudioElement | null>(null)
  const previewTimerRef = useRef<number | null>(null)
  const previewReqIdRef = useRef<number>(0)
  const isPreviewingRef = useRef<boolean>(false)
  const onPreviewActiveChangeRef = useRef(onPreviewActiveChange)
  onPreviewActiveChangeRef.current = onPreviewActiveChange
  const searchReqIdRef = useRef<number>(0)
  const playlistReqIdRef = useRef<number>(0)
  const batchCancelRef = useRef<boolean>(false)
  const batchInFlightIdsRef = useRef<Set<string>>(new Set())
  const mountedRef = useRef<boolean>(true)
  const [previewId, setPreviewId] = useState<string | null>(null)
  const [previewLoadingId, setPreviewLoadingId] = useState<string | null>(null)
  const [previewRemaining, setPreviewRemaining] = useState<number>(15)

  const activeDownloadCount = Object.keys(activeDownloads).length

  const stopPreview = (suppressResume = false): void => {
    previewReqIdRef.current++
    if (previewTimerRef.current !== null) {
      window.clearInterval(previewTimerRef.current)
      previewTimerRef.current = null
    }
    if (previewAudioRef.current) {
      previewAudioRef.current.pause()
      previewAudioRef.current.removeAttribute('src')
      previewAudioRef.current.load()
    }
    if (mountedRef.current) {
      setPreviewId(null)
      setPreviewLoadingId(null)
      setPreviewRemaining(15)
    }
    if (isPreviewingRef.current) {
      isPreviewingRef.current = false
      if (!suppressResume) {
        onPreviewActiveChangeRef.current?.(false)
      }
    }
  }

  useEffect(() => {
    mountedRef.current = true
    const audio = new Audio()
    audio.onended = () => stopPreview()
    previewAudioRef.current = audio
    return () => {
      mountedRef.current = false
      batchCancelRef.current = true
      if (previewTimerRef.current !== null) {
        window.clearInterval(previewTimerRef.current)
        previewTimerRef.current = null
      }
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
      previewAudioRef.current = null
      if (isPreviewingRef.current) {
        isPreviewingRef.current = false
        onPreviewActiveChangeRef.current?.(false)
      }
    }
  }, [])

  useEffect(() => {
    if (previewAudioRef.current) {
      previewAudioRef.current.volume = Math.max(0, Math.min(1, appVolume))
    }
  }, [appVolume])

  const handlePlayOwned = (track: Track): void => {
    stopPreview(true)
    onPlayTrack(track)
  }

  const handleTogglePreview = async (item: DiscoverItem): Promise<void> => {
    if (previewId === item.id) {
      stopPreview()
      return
    }
    const wasPreviewing = isPreviewingRef.current
    stopPreview(true)
    const reqId = ++previewReqIdRef.current
    setPreviewLoadingId(item.id)
    try {
      const url = await window.api?.discoverPreviewUrl?.(item)
      if (!mountedRef.current || previewReqIdRef.current !== reqId) {
        if (wasPreviewing) onPreviewActiveChangeRef.current?.(false)
        return
      }
      if (!url) {
        addToast('Preview unavailable', 'No playable audio stream found for this item.', 'error')
        setPreviewLoadingId(null)
        if (wasPreviewing) onPreviewActiveChangeRef.current?.(false)
        return
      }
      const el = previewAudioRef.current
      if (!el) {
        if (wasPreviewing) onPreviewActiveChangeRef.current?.(false)
        return
      }
      if (!wasPreviewing) {
        isPreviewingRef.current = true
        onPreviewActiveChangeRef.current?.(true)
      } else {
        isPreviewingRef.current = true
      }
      el.volume = Math.max(0, Math.min(1, appVolume))
      el.src = url
      el.currentTime = 0
      await el.play()
      if (!mountedRef.current || previewReqIdRef.current !== reqId) {
        el.pause()
        return
      }
      setPreviewLoadingId(null)
      setPreviewId(item.id)
      setPreviewRemaining(15)
      if (previewTimerRef.current !== null) window.clearInterval(previewTimerRef.current)
      previewTimerRef.current = window.setInterval(() => {
        setPreviewRemaining((prev) => {
          if (prev <= 1) {
            stopPreview()
            return 15
          }
          return prev - 1
        })
      }, 1000)
    } catch {
      if (mountedRef.current && previewReqIdRef.current === reqId) {
        addToast('Preview failed', 'Could not stream a preview for this track.', 'error')
        stopPreview()
      }
    }
  }

  const libraryByKey = useMemo(() => {
    const map = new Map<string, Track>()
    for (const t of library) {
      map.set(normalizeKey(t.title, t.artist || ''), t)
    }
    return map
  }, [library])

  const loadTrending = async (): Promise<void> => {
    if (!window.api?.discoverTrending) return
    const reqId = ++searchReqIdRef.current
    setIsLoading(true)
    setError(null)
    try {
      const res = await window.api.discoverTrending()
      if (mountedRef.current && searchReqIdRef.current === reqId) setItems(res)
    } catch {
      if (mountedRef.current && searchReqIdRef.current === reqId) {
        setError('Could not load trending tracks. Check your connection.')
      }
    } finally {
      if (mountedRef.current && searchReqIdRef.current === reqId) setIsLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false

    const initDiscover = async (): Promise<void> => {
      try {
        const status = await window.api?.discoverYtDlpStatus?.()
        if (!cancelled) {
          const installed = Boolean(status?.installed)
          setYtDlpInstalled(installed)
          setItems([])
        }
      } catch {
        if (!cancelled) setError('Could not initialize Discover.')
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    void initDiscover()
    return () => {
      cancelled = true
    }
  }, [])

  const runSearchRef = useRef<
    (q: string, targetSource: DiscoverSource, targetKind: DiscoverSearchKind) => Promise<void>
  >(async () => {})
  const latestSearchCtxRef = useRef<{
    source: DiscoverSource
    searchKind: DiscoverSearchKind
    discoverAccepted: boolean
  }>({ source, searchKind, discoverAccepted })

  useEffect(() => {
    latestSearchCtxRef.current = { source, searchKind, discoverAccepted }
  }, [source, searchKind, discoverAccepted])

  useEffect(() => {
    if (!externalQuery?.query) return
    setQuery(externalQuery.query)
    if (latestSearchCtxRef.current.discoverAccepted) {
      setShowGuide(false)
      void runSearchRef.current(
        externalQuery.query,
        latestSearchCtxRef.current.source,
        latestSearchCtxRef.current.searchKind
      )
    }
  }, [externalQuery])

  const handleDownload = async (item: DiscoverItem, silent = false): Promise<boolean> => {
    if (previewId === item.id) stopPreview()
    return onStartDownload(item, silent)
  }

  const runSearch = async (
    q: string,
    targetSource: DiscoverSource,
    targetKind: DiscoverSearchKind = searchKind
  ): Promise<void> => {
    stopPreview()
    const reqId = ++searchReqIdRef.current
    setSelectedPlaylist(null)
    setPlaylistTracks([])
    const trimmed = q.trim()
    if (!trimmed) {
      if (targetSource === 'audius') {
        void loadTrending()
      } else {
        setItems([])
        setIsLoading(false)
      }
      return
    }
    if (targetSource === 'youtube' && !ytDlpInstalled) {
      setItems([])
      setIsLoading(false)
      return
    }
    if (!window.api?.discoverSearch) return
    setIsLoading(true)
    setError(null)
    try {
      const res = await window.api.discoverSearch(trimmed, targetSource, targetKind)
      if (mountedRef.current && searchReqIdRef.current === reqId) setItems(res)
    } catch {
      if (mountedRef.current && searchReqIdRef.current === reqId) {
        setError('Search failed. Please try again.')
      }
    } finally {
      if (mountedRef.current && searchReqIdRef.current === reqId) setIsLoading(false)
    }
  }
  runSearchRef.current = runSearch

  const handleSourceChange = (nextSource: DiscoverSource): void => {
    if (nextSource === source) return
    setSource(nextSource)
    if (nextSource !== 'youtube') setSearchKind('songs')
    setError(null)
    void runSearch(query, nextSource, nextSource === 'youtube' ? searchKind : 'songs')
  }

  const handleKindChange = (nextKind: DiscoverSearchKind): void => {
    if (nextKind === searchKind) return
    setSearchKind(nextKind)
    setError(null)
    if (query.trim()) {
      void runSearch(query, source, nextKind)
    }
  }

  const handleOpenPlaylist = async (pl: DiscoverItem): Promise<void> => {
    if (!window.api?.discoverPlaylistItems) return
    stopPreview()
    const reqId = ++playlistReqIdRef.current
    setSelectedPlaylist(pl)
    setPlaylistTracks([])
    setIsLoadingPlaylist(true)
    try {
      const tracks = await window.api.discoverPlaylistItems(pl.id)
      if (mountedRef.current && playlistReqIdRef.current === reqId) setPlaylistTracks(tracks)
    } catch {
      if (mountedRef.current && playlistReqIdRef.current === reqId) {
        addToast('Could not load playlist', `Failed to read "${pl.title}"`, 'error')
      }
    } finally {
      if (mountedRef.current && playlistReqIdRef.current === reqId) setIsLoadingPlaylist(false)
    }
  }

  const handleInstallYtDlp = async (): Promise<void> => {
    if (!window.api?.discoverInstallYtDlp || isInstallingYtDlp) return
    setIsInstallingYtDlp(true)
    try {
      const res = await window.api.discoverInstallYtDlp()
      if (!mountedRef.current) return
      if (res.installed) {
        setYtDlpInstalled(true)
        addToast('YouTube search enabled', 'yt-dlp installed into omus', 'success')
        if (query.trim()) {
          void runSearch(query, 'youtube', searchKind)
        }
      } else {
        addToast('Install failed', res.error || 'Could not download yt-dlp', 'error')
      }
    } catch {
      if (mountedRef.current) addToast('Install failed', 'Could not install yt-dlp', 'error')
    } finally {
      if (mountedRef.current) setIsInstallingYtDlp(false)
    }
  }

  const pendingPlaylistCount = useMemo(
    () => playlistTracks.filter((t) => !libraryByKey.has(normalizeKey(t.title, t.artist))).length,
    [playlistTracks, libraryByKey]
  )

  const handleDownloadAllPlaylist = async (): Promise<void> => {
    if (isDownloadingAll) {
      batchCancelRef.current = true
      for (const id of batchInFlightIdsRef.current) {
        onCancelDownload(id)
      }
      batchInFlightIdsRef.current.clear()
      return
    }
    if (playlistTracks.length === 0) return
    const pending = playlistTracks.filter((t) => !libraryByKey.has(normalizeKey(t.title, t.artist)))
    if (pending.length === 0) {
      addToast('Already in library', 'All songs in this playlist are already downloaded', 'info')
      return
    }
    batchCancelRef.current = false
    batchInFlightIdsRef.current.clear()
    setIsDownloadingAll(true)
    let count = 0
    let cursor = 0
    const MAX_ATTEMPTS = 3
    const CONCURRENCY = Math.min(5, pending.length)

    const sleepRetry = (ms: number): Promise<void> =>
      new Promise((resolve) => {
        const start = Date.now()
        const timer = window.setInterval(() => {
          if (batchCancelRef.current || !mountedRef.current || Date.now() - start >= ms) {
            window.clearInterval(timer)
            resolve()
          }
        }, 100)
      })

    const runBatchWorker = async (): Promise<void> => {
      while (!batchCancelRef.current && mountedRef.current) {
        const idx = cursor++
        if (idx >= pending.length) break
        const item = pending[idx]
        let ok = false

        for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
          if (batchCancelRef.current || !mountedRef.current) break
          if (attempt > 1) {
            await sleepRetry(700 * (attempt - 1))
            if (batchCancelRef.current || !mountedRef.current) break
          }
          batchInFlightIdsRef.current.add(item.id)
          try {
            ok = await handleDownload(item, true)
          } finally {
            batchInFlightIdsRef.current.delete(item.id)
          }
          if (ok || batchCancelRef.current || isDownloadCancelled?.(item.id)) break
        }

        if (ok) count++
      }
    }

    try {
      await Promise.all(Array.from({ length: CONCURRENCY }, () => runBatchWorker()))
      if (mountedRef.current) {
        addToast(
          batchCancelRef.current
            ? `Cancelled (${count} downloaded)`
            : `Downloaded ${count} ${count === 1 ? 'song' : 'songs'}`,
          selectedPlaylist?.title,
          count > 0 ? 'success' : batchCancelRef.current ? 'info' : 'error'
        )
      }
    } finally {
      batchCancelRef.current = false
      batchInFlightIdsRef.current.clear()
      if (mountedRef.current) setIsDownloadingAll(false)
    }
  }

  const needsYtDlpSetup = source === 'youtube' && ytDlpInstalled === false

  const renderProgressLabel = (prog: DiscoverProgress): string => {
    if (prog.stage === 'downloading') return `${prog.percent}%`
    if (prog.stage === 'importing') return 'Saving…'
    return 'Finding…'
  }

  const guideCard = (
    <div
      style={{
        width: discoverAccepted ? '100%' : 'min(540px, 100%)',
        margin: discoverAccepted ? '0 0 18px' : '24px auto 0',
        padding: '22px 24px',
        borderRadius: 18,
        background: 'var(--glass-bg-strong)',
        border: '1px solid color-mix(in srgb, var(--text-primary) 10%, transparent)',
        boxShadow: 'inset 0 1px 0 var(--glass-sheen), 0 16px 40px rgba(0, 0, 0, 0.25)',
        display: 'flex',
        flexDirection: 'column',
        gap: 14
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12
        }}
      >
        <h2
          style={{
            margin: 0,
            fontSize: 19,
            fontWeight: 900,
            letterSpacing: '-0.02em',
            color: 'var(--text-primary)'
          }}
        >
          Discover
        </h2>
        {discoverAccepted && (
          <button
            type="button"
            className="btn-plain"
            onClick={() => setShowGuide(false)}
            title="Close guide"
          >
            <X size={16} />
          </button>
        )}
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          padding: '12px 14px',
          borderRadius: '10px',
          backgroundColor: 'var(--bg-secondary, rgba(255, 255, 255, 0.04))',
          border: '1px solid var(--border-subtle, rgba(255, 255, 255, 0.08))',
          fontSize: '13px',
          lineHeight: 1.5,
          color: 'var(--text-secondary)'
        }}
      >
        <div style={{ marginBottom: '2px' }}>
          <strong
            style={{
              color: 'var(--text-primary)',
              fontSize: '14px',
              fontWeight: 600,
              letterSpacing: '-0.01em'
            }}
          >
            Get all your favorite songs online with omus discovery!
          </strong>
        </div>
        <div>1. Search any song, album, or playlist</div>
        <div>2. Preview 15s clips or open albums &amp; playlists to pick tracks</div>
        <div>3. Downloaded tracks import automatically with cover art &amp; lyrics</div>
      </div>

      <div
        style={{
          padding: '12px 14px',
          borderRadius: '10px',
          backgroundColor: 'color-mix(in srgb, var(--bg) 55%, transparent)',
          border: '1px solid color-mix(in srgb, var(--text-primary) 10%, transparent)',
          borderLeft: '3px solid #f59e0b',
          display: 'flex',
          gap: '10px',
          alignItems: 'flex-start'
        }}
      >
        <AlertTriangle size={16} color="#f59e0b" style={{ flexShrink: 0, marginTop: '2px' }} />
        <div
          style={{
            fontSize: '12px',
            lineHeight: 1.5,
            color: 'var(--text-secondary)'
          }}
        >
          <strong style={{ color: 'var(--text-primary)' }}>How downloads work:</strong> Discover
          connects directly from your device to public music catalogs — omus itself does not host,
          store, or distribute any media.{' '}
          <strong style={{ color: 'var(--text-primary)' }}>
            You are solely responsible for what you search, preview, or download
          </strong>{' '}
          and for following your local copyright laws and provider terms. Using YouTube as a
          provider requires installing the optional <strong>yt-dlp</strong> helper tool.
        </div>
      </div>

      <div style={{ fontSize: '13px', lineHeight: 1.5, color: 'var(--text-secondary)' }}>
        To start using Discovery, accept the legal notice and click Continue.
      </div>

      {!discoverAccepted && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
            paddingTop: '4px'
          }}
        >
          <button
            type="button"
            onClick={() => setLegalChecked((v) => !v)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '9px',
              backgroundColor: 'transparent',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              fontFamily: 'var(--font)',
              fontSize: '12.5px',
              fontWeight: 700,
              lineHeight: 1.4,
              color: 'var(--text-primary)'
            }}
          >
            <span
              style={{
                width: '18px',
                height: '18px',
                borderRadius: '5px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                backgroundColor: legalChecked ? 'var(--accent)' : 'transparent',
                color: legalChecked ? 'var(--btn-primary-fg, #111827)' : 'transparent',
                border: legalChecked
                  ? '1px solid var(--accent)'
                  : '1px solid color-mix(in srgb, var(--text-primary) 32%, transparent)',
                transition: 'var(--transition)'
              }}
            >
              <Check size={12} strokeWidth={3} />
            </span>
            <span>I understand and accept full responsibility</span>
          </button>

          <button
            type="button"
            className="btn btn-primary btn-sm btn-pill"
            disabled={!legalChecked}
            onClick={() => {
              try {
                localStorage.setItem('omus_discover_accepted_v1', '1')
              } catch {
                // ignore storage errors
              }
              setDiscoverAccepted(true)
              setShowGuide(false)
              requestAnimationFrame(() => searchInputRef.current?.focus())
            }}
          >
            Continue <ChevronRight size={14} />
          </button>
        </div>
      )}
    </div>
  )

  if (!discoverAccepted) {
    return <div style={{ width: '100%' }}>{guideCard}</div>
  }

  return (
    <div style={{ width: '100%' }}>
      <div className="discover-header">
        <div className="discover-title-row">
          <div>
            <h1 className="page-title" style={{ marginBottom: 2 }}>
              Discover
            </h1>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: 0 }}>
              Search and download songs, albums, and playlists straight to your library.
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {activeDownloadCount > 0 && (
              <span className="discover-count-pill" style={{ color: 'var(--accent)' }}>
                {activeDownloadCount} active {activeDownloadCount === 1 ? 'download' : 'downloads'}
              </span>
            )}
            {!selectedPlaylist && items.length > 0 && !needsYtDlpSetup && (
              <span className="discover-count-pill">
                {items.length} {items.length === 1 ? 'result' : 'results'}
              </span>
            )}
          </div>
        </div>

        <form
          className="discover-search-row"
          onSubmit={(e) => {
            e.preventDefault()
            void runSearch(query, source, searchKind)
          }}
        >
          <div
            className="search-pill"
            style={{ flex: 1, minWidth: 240, maxWidth: 'none', cursor: 'text' }}
            onClick={() => searchInputRef.current?.focus()}
          >
            <Search size={15} />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                source === 'youtube' && searchKind === 'playlists'
                  ? 'Search artist albums or community playlists...'
                  : `Search ${SOURCE_LABELS[source]} for songs, artists, or albums...`
              }
            />
            {query && (
              <button
                type="button"
                className="icon-btn xs"
                title="Clear search"
                aria-label="Clear search"
                onClick={() => {
                  setQuery('')
                  void runSearch('', source, searchKind)
                }}
              >
                <X size={13} />
              </button>
            )}
          </div>
          <button type="submit" className="btn btn-primary btn-sm" disabled={isLoading}>
            {isLoading ? (
              <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
            ) : (
              <Search size={14} />
            )}
            Search
          </button>
        </form>

        <div className="discover-toolbar">
          <div className="discover-sources">
            <div className="seg">
              <button
                type="button"
                data-active={source === 'youtube'}
                onClick={() => handleSourceChange('youtube')}
              >
                <PlayCircle size={13} />
                YouTube
              </button>
              <button
                type="button"
                data-active={source === 'audius'}
                onClick={() => handleSourceChange('audius')}
              >
                <Sparkles size={13} />
                Audius
              </button>
              <button
                type="button"
                data-active={source === 'archive'}
                onClick={() => handleSourceChange('archive')}
              >
                <Globe size={13} />
                Internet Archive
              </button>
            </div>

            {source === 'youtube' && (
              <div className="seg" style={{ marginLeft: 4 }}>
                <button
                  type="button"
                  data-active={searchKind === 'songs'}
                  onClick={() => handleKindChange('songs')}
                >
                  Songs
                </button>
                <button
                  type="button"
                  data-active={searchKind === 'playlists'}
                  onClick={() => handleKindChange('playlists')}
                >
                  Playlists &amp; Albums
                </button>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {!selectedPlaylist && (
              <div className="seg">
                <button
                  type="button"
                  data-active={layout === 'grid'}
                  title="Grid view"
                  aria-label="Grid view"
                  onClick={() => setLayout('grid')}
                >
                  <LayoutGrid size={14} />
                </button>
                <button
                  type="button"
                  data-active={layout === 'list'}
                  title="List view"
                  aria-label="List view"
                  onClick={() => setLayout('list')}
                >
                  <LayoutList size={14} />
                </button>
              </div>
            )}

            <button
              type="button"
              className="btn btn-ghost btn-sm btn-pill"
              onClick={() => setShowGuide((v) => !v)}
              title="How Discover works & legal notice"
            >
              <HelpCircle size={13} /> How it works
            </button>
          </div>
        </div>
      </div>

      {showGuide && guideCard}

      {!showGuide && needsYtDlpSetup && (
        <div className="discover-empty" style={{ gap: 12 }}>
          <Disc3 size={28} style={{ color: 'var(--accent)' }} />
          <div style={{ fontWeight: 800, color: 'var(--text-primary)', fontSize: 15 }}>
            Enable YouTube Provider (Third-Party Add-on)
          </div>
          <div style={{ maxWidth: 460, lineHeight: 1.55, fontSize: 13 }}>
            Using YouTube in Discover will download and install the third-party{' '}
            <strong style={{ color: 'var(--text-primary)' }}>yt-dlp</strong> add-on locally on your
            device. omus only triggers API/tool calls on your behalf and is not responsible for
            third-party content or how you use it.
          </div>
          <button
            type="button"
            onClick={() => setYtDlpAgreed((v) => !v)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '9px',
              backgroundColor: 'transparent',
              border: 'none',
              padding: '4px 0',
              cursor: 'pointer',
              fontFamily: 'var(--font)',
              fontSize: '12.5px',
              fontWeight: 700,
              color: 'var(--text-primary)'
            }}
          >
            <span
              style={{
                width: '18px',
                height: '18px',
                borderRadius: '5px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                backgroundColor: ytDlpAgreed ? 'var(--accent)' : 'transparent',
                color: ytDlpAgreed ? 'var(--btn-primary-fg, #111827)' : 'transparent',
                border: ytDlpAgreed
                  ? '1px solid var(--accent)'
                  : '1px solid color-mix(in srgb, var(--text-primary) 32%, transparent)',
                transition: 'var(--transition)'
              }}
            >
              <Check size={12} strokeWidth={3} />
            </span>
            <span>I agree to install yt-dlp and accept full responsibility</span>
          </button>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-start' }}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={!ytDlpAgreed || isInstallingYtDlp}
              onClick={() => void handleInstallYtDlp()}
            >
              {isInstallingYtDlp ? (
                <>
                  <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
                  Setting up…
                </>
              ) : (
                <>
                  <Download size={14} />
                  Agree &amp; Enable YouTube
                </>
              )}
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => handleSourceChange('audius')}
            >
              Use Audius instead
            </button>
          </div>
        </div>
      )}

      {/* PLAYLIST / ALBUM PREVIEW */}
      {!showGuide && !needsYtDlpSetup && selectedPlaylist && (
        <div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ marginBottom: 14 }}
            onClick={() => {
              stopPreview()
              setSelectedPlaylist(null)
              setPlaylistTracks([])
            }}
          >
            <ArrowLeft size={14} /> Back to results
          </button>

          <div className="discover-pl-hero">
            <div className="discover-pl-cover">
              {selectedPlaylist.artworkUrl ? (
                <img src={selectedPlaylist.artworkUrl} alt="" />
              ) : (
                <ListMusic size={36} />
              )}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="eyebrow" style={{ marginBottom: 4 }}>
                Playlist / Album Preview
              </div>
              <h2 style={{ margin: '0 0 6px', fontSize: 22, fontWeight: 900 }}>
                {selectedPlaylist.title}
              </h2>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 14 }}>
                {selectedPlaylist.artist}
                {playlistTracks.length > 0
                  ? ` · ${playlistTracks.length} songs · ${pendingPlaylistCount} new`
                  : ''}
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={
                  !isDownloadingAll &&
                  (isLoadingPlaylist || playlistTracks.length === 0 || pendingPlaylistCount === 0)
                }
                onClick={() => void handleDownloadAllPlaylist()}
              >
                {isDownloadingAll ? (
                  <>
                    <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
                    Cancel batch
                  </>
                ) : pendingPlaylistCount === 0 && playlistTracks.length > 0 ? (
                  <>
                    <Check size={14} />
                    All in Library
                  </>
                ) : (
                  <>
                    <Download size={14} />
                    Download {pendingPlaylistCount > 0 ? `(${pendingPlaylistCount})` : 'All'}
                  </>
                )}
              </button>
            </div>
          </div>

          {isLoadingPlaylist ? (
            <div className="discover-list" aria-busy="true" aria-label="Loading tracks">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="discover-row" style={{ pointerEvents: 'none' }}>
                  <div
                    className="skeleton-box"
                    style={{ width: 20, height: 12, borderRadius: 4 }}
                  />
                  <div className="discover-row-art skeleton-box" />
                  <div
                    className="discover-row-main"
                    style={{ display: 'flex', flexDirection: 'column', gap: 6 }}
                  >
                    <div
                      className="skeleton-box skeleton-line lg"
                      style={{ width: `${52 + (idx % 3) * 14}%` }}
                    />
                    <div
                      className="skeleton-box skeleton-line sm"
                      style={{ width: `${30 + (idx % 2) * 12}%` }}
                    />
                  </div>
                  <div
                    className="skeleton-box"
                    style={{ width: 76, height: 28, borderRadius: 8 }}
                  />
                </div>
              ))}
            </div>
          ) : playlistTracks.length === 0 ? (
            <div className="discover-empty">No playable tracks found in this playlist.</div>
          ) : (
            <div className="discover-list">
              {playlistTracks.map((item, idx) => {
                const existing = libraryByKey.get(normalizeKey(item.title, item.artist))
                const prog = activeDownloads[item.id]?.progress
                const isPreviewing = previewId === item.id
                return (
                  <div key={`${item.id}-${idx}`} className="discover-row">
                    <span
                      style={{
                        width: 24,
                        fontSize: 12,
                        color: 'var(--text-secondary)',
                        fontVariantNumeric: 'tabular-nums',
                        textAlign: 'center'
                      }}
                    >
                      {idx + 1}
                    </span>
                    <div className="discover-row-art">
                      {item.artworkUrl ? (
                        <img src={item.artworkUrl} alt="" loading="lazy" />
                      ) : (
                        <Music size={18} />
                      )}
                    </div>
                    <div className="discover-row-main">
                      <div className="discover-row-title" title={item.title}>
                        {item.title}
                      </div>
                      <div className="discover-row-sub" title={item.artist}>
                        {item.artist}
                      </div>
                      {prog && (
                        <div className="discover-progress-track" style={{ marginTop: 6 }}>
                          <div
                            className="discover-progress-fill"
                            style={{ width: `${prog.stage === 'resolving' ? 12 : prog.percent}%` }}
                          />
                        </div>
                      )}
                    </div>
                    <span className="discover-badge">
                      {item.duration > 0 ? formatDuration(item.duration) : 'Track'}
                    </span>
                    {existing ? (
                      <button
                        type="button"
                        className="btn btn-primary btn-xs"
                        onClick={() => handlePlayOwned(existing)}
                      >
                        <Play size={12} fill="currentColor" />
                        Play
                      </button>
                    ) : prog ? (
                      <button
                        type="button"
                        className="btn btn-ghost btn-xs"
                        onClick={() => onCancelDownload(item.id)}
                        title="Click to cancel download"
                      >
                        <Loader2 size={12} style={{ animation: 'spin 1s linear infinite' }} />
                        {renderProgressLabel(prog)}
                        <X size={11} />
                      </button>
                    ) : (
                      <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
                        {item.canPreview !== false && (
                          <button
                            type="button"
                            className={isPreviewing ? 'btn btn-ghost btn-xs' : 'icon-btn xs'}
                            title={
                              isPreviewing ? `Stop preview (${previewRemaining}s)` : '15s preview'
                            }
                            onClick={() => void handleTogglePreview(item)}
                          >
                            {previewLoadingId === item.id ? (
                              <Loader2 size={11} style={{ animation: 'spin 1s linear infinite' }} />
                            ) : isPreviewing ? (
                              <>
                                <Pause size={11} />
                                <span>{previewRemaining}s</span>
                              </>
                            ) : (
                              <Play size={11} fill="currentColor" />
                            )}
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs"
                          onClick={() => void handleDownload(item)}
                        >
                          <Download size={12} />
                          Download
                        </button>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {!showGuide && discoverAccepted && !needsYtDlpSetup && !selectedPlaylist && error && (
        <div className="discover-empty" style={{ gap: 10 }}>
          <div>{error}</div>
          <button
            type="button"
            className="btn btn-secondary btn-xs"
            onClick={() => void runSearch(query, source, searchKind)}
          >
            Try again
          </button>
        </div>
      )}

      {!showGuide &&
        discoverAccepted &&
        !needsYtDlpSetup &&
        !selectedPlaylist &&
        !error &&
        isLoading &&
        (layout === 'grid' ? (
          <div
            className="discover-grid"
            aria-busy="true"
            aria-label={`Searching ${SOURCE_LABELS[source]}`}
          >
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx} className="discover-card" style={{ pointerEvents: 'none' }}>
                <div className="discover-art skeleton-box" />
                <div
                  className="discover-meta"
                  style={{ display: 'flex', flexDirection: 'column', gap: 7, marginTop: 10 }}
                >
                  <div
                    className="skeleton-box skeleton-line lg"
                    style={{ width: `${66 + (idx % 3) * 10}%` }}
                  />
                  <div
                    className="skeleton-box skeleton-line sm"
                    style={{ width: `${42 + (idx % 2) * 16}%` }}
                  />
                </div>
                <div className="discover-foot">
                  <div
                    className="skeleton-box"
                    style={{ width: 46, height: 20, borderRadius: 6 }}
                  />
                  <div
                    className="skeleton-box"
                    style={{ width: 78, height: 28, borderRadius: 8 }}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div
            className="discover-list"
            aria-busy="true"
            aria-label={`Searching ${SOURCE_LABELS[source]}`}
          >
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx} className="discover-row" style={{ pointerEvents: 'none' }}>
                <div className="discover-row-art skeleton-box" />
                <div
                  className="discover-row-main"
                  style={{ display: 'flex', flexDirection: 'column', gap: 6 }}
                >
                  <div
                    className="skeleton-box skeleton-line lg"
                    style={{ width: `${48 + (idx % 3) * 14}%` }}
                  />
                  <div
                    className="skeleton-box skeleton-line sm"
                    style={{ width: `${28 + (idx % 2) * 12}%` }}
                  />
                </div>
                <div className="skeleton-box" style={{ width: 80, height: 28, borderRadius: 8 }} />
              </div>
            ))}
          </div>
        ))}

      {!showGuide &&
        discoverAccepted &&
        !needsYtDlpSetup &&
        !selectedPlaylist &&
        !error &&
        !isLoading &&
        items.length === 0 && (
          <div className="empty-hero-card" style={{ marginTop: 8 }}>
            <div className="empty-hero-ico">
              {(source === 'youtube' || source === 'archive') && !query.trim() ? (
                <Sparkles size={17} />
              ) : (
                <Search size={17} />
              )}
            </div>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: 'var(--text-primary)' }}>
              {(source === 'youtube' || source === 'archive') && !query.trim()
                ? 'Find new music'
                : 'No results found'}
            </h2>
            <p
              style={{
                margin: '0 0 6px',
                fontSize: 13,
                color: 'var(--text-secondary)',
                lineHeight: 1.45,
                maxWidth: 520
              }}
            >
              {(source === 'youtube' || source === 'archive') && !query.trim()
                ? `Search ${SOURCE_LABELS[source]} for any song, artist, or album — or pick a quick vibe below.`
                : 'Try a different search term or switch to another source.'}
            </p>
            <div
              style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-start' }}
            >
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  className="quick-chip"
                  onClick={() => {
                    setQuery(prompt)
                    void runSearch(prompt, source, searchKind)
                  }}
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

      {!showGuide &&
        !needsYtDlpSetup &&
        !selectedPlaylist &&
        !error &&
        !isLoading &&
        items.length > 0 &&
        layout === 'grid' && (
          <div className="discover-grid">
            {items.map((item) => {
              const isPl = item.kind === 'playlist'
              const existing = !isPl
                ? libraryByKey.get(normalizeKey(item.title, item.artist))
                : null
              const prog = activeDownloads[item.id]?.progress
              const isPreviewing = previewId === item.id
              return (
                <div key={`${item.source}:${item.id}`} className="discover-card">
                  <div
                    className="discover-art"
                    style={
                      isPl || existing || item.canPreview !== false
                        ? { cursor: 'pointer' }
                        : undefined
                    }
                    onClick={
                      isPl
                        ? () => void handleOpenPlaylist(item)
                        : existing
                          ? () => handlePlayOwned(existing)
                          : item.canPreview !== false
                            ? () => void handleTogglePreview(item)
                            : undefined
                    }
                    title={
                      isPl
                        ? 'View playlist tracks'
                        : existing
                          ? 'Play track'
                          : item.canPreview !== false
                            ? isPreviewing
                              ? 'Stop preview'
                              : 'Play 15s preview'
                            : undefined
                    }
                  >
                    {item.artworkUrl ? (
                      <img src={item.artworkUrl} alt="" loading="lazy" />
                    ) : isPl ? (
                      <ListMusic size={34} />
                    ) : (
                      <Music size={34} />
                    )}
                    {existing && (
                      <span className="discover-owned-pill" title="In your library">
                        <Check size={11} />
                      </span>
                    )}
                  </div>
                  <div className="discover-meta">
                    <div className="discover-title" title={item.title}>
                      {item.title}
                    </div>
                    <div className="discover-artist" title={item.artist}>
                      {item.artist}
                    </div>
                  </div>
                  {prog && (
                    <div className="discover-progress-track">
                      <div
                        className="discover-progress-fill"
                        style={{ width: `${prog.stage === 'resolving' ? 12 : prog.percent}%` }}
                      />
                    </div>
                  )}
                  <div className="discover-foot">
                    <span className="discover-badge">
                      {isPl
                        ? item.trackCount
                          ? `${item.trackCount} songs`
                          : 'Playlist'
                        : item.duration > 0
                          ? formatDuration(item.duration)
                          : item.genre || item.source}
                    </span>
                    <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
                      {!isPl && !existing && !prog && item.canPreview !== false && (
                        <button
                          type="button"
                          className={
                            isPreviewing ? 'btn btn-ghost btn-xs btn-morph' : 'icon-btn xs'
                          }
                          title={
                            isPreviewing ? `Stop preview (${previewRemaining}s)` : '15s preview'
                          }
                          onClick={() => void handleTogglePreview(item)}
                        >
                          {previewLoadingId === item.id ? (
                            <Loader2 size={11} style={{ animation: 'spin 1s linear infinite' }} />
                          ) : isPreviewing ? (
                            <span key="previewing" className="btn-morph-inner">
                              <Pause size={11} />
                              <span>{previewRemaining}s</span>
                            </span>
                          ) : (
                            <Play size={11} fill="currentColor" />
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        className={
                          existing
                            ? 'btn btn-primary btn-xs btn-morph'
                            : 'btn btn-ghost btn-xs btn-morph'
                        }
                        title={prog ? 'Click to cancel download' : undefined}
                        onClick={
                          isPl
                            ? () => void handleOpenPlaylist(item)
                            : existing
                              ? () => handlePlayOwned(existing)
                              : prog
                                ? () => onCancelDownload(item.id)
                                : () => void handleDownload(item)
                        }
                      >
                        {isPl ? (
                          <span key="view" className="btn-morph-inner">
                            <ListMusic size={12} />
                            View
                          </span>
                        ) : existing ? (
                          <span key="play" className="btn-morph-inner">
                            <Play size={12} fill="currentColor" />
                            Play
                          </span>
                        ) : prog ? (
                          <span key={`prog-${prog.stage}`} className="btn-morph-inner">
                            <Loader2 size={12} style={{ animation: 'spin 1s linear infinite' }} />
                            {renderProgressLabel(prog)}
                            <X size={11} />
                          </span>
                        ) : (
                          <span key="download" className="btn-morph-inner">
                            <Download size={12} />
                            Download
                          </span>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

      {!showGuide &&
        !needsYtDlpSetup &&
        !selectedPlaylist &&
        !error &&
        !isLoading &&
        items.length > 0 &&
        layout === 'list' && (
          <div className="discover-list">
            {items.map((item) => {
              const isPl = item.kind === 'playlist'
              const existing = !isPl
                ? libraryByKey.get(normalizeKey(item.title, item.artist))
                : null
              const prog = activeDownloads[item.id]?.progress
              const isPreviewing = previewId === item.id
              return (
                <div key={`${item.source}:${item.id}`} className="discover-row">
                  <div
                    className="discover-row-art"
                    style={
                      isPl || existing || item.canPreview !== false
                        ? { cursor: 'pointer' }
                        : undefined
                    }
                    onClick={
                      isPl
                        ? () => void handleOpenPlaylist(item)
                        : existing
                          ? () => handlePlayOwned(existing)
                          : item.canPreview !== false
                            ? () => void handleTogglePreview(item)
                            : undefined
                    }
                    title={
                      isPl
                        ? 'View playlist tracks'
                        : existing
                          ? 'Play track'
                          : item.canPreview !== false
                            ? isPreviewing
                              ? 'Stop preview'
                              : 'Play 15s preview'
                            : undefined
                    }
                  >
                    {item.artworkUrl ? (
                      <img src={item.artworkUrl} alt="" loading="lazy" />
                    ) : isPl ? (
                      <ListMusic size={18} />
                    ) : (
                      <Music size={18} />
                    )}
                  </div>
                  <div className="discover-row-main">
                    <div className="discover-row-title" title={item.title}>
                      {item.title}
                    </div>
                    <div className="discover-row-sub" title={item.artist}>
                      {item.artist}
                      {item.genre ? ` · ${item.genre}` : ''}
                    </div>
                    {prog && (
                      <div className="discover-progress-track" style={{ marginTop: 6 }}>
                        <div
                          className="discover-progress-fill"
                          style={{ width: `${prog.stage === 'resolving' ? 12 : prog.percent}%` }}
                        />
                      </div>
                    )}
                  </div>
                  <span className="discover-badge">
                    {isPl
                      ? item.trackCount
                        ? `${item.trackCount} songs`
                        : 'Playlist'
                      : item.duration > 0
                        ? formatDuration(item.duration)
                        : item.source}
                  </span>
                  <div style={{ display: 'flex', gap: 5, alignItems: 'center', flexShrink: 0 }}>
                    {!isPl && !existing && !prog && item.canPreview !== false && (
                      <button
                        type="button"
                        className={isPreviewing ? 'btn btn-ghost btn-xs btn-morph' : 'icon-btn xs'}
                        title={isPreviewing ? `Stop preview (${previewRemaining}s)` : '15s preview'}
                        onClick={() => void handleTogglePreview(item)}
                      >
                        {previewLoadingId === item.id ? (
                          <Loader2 size={11} style={{ animation: 'spin 1s linear infinite' }} />
                        ) : isPreviewing ? (
                          <span key="previewing" className="btn-morph-inner">
                            <Pause size={11} />
                            <span>{previewRemaining}s</span>
                          </span>
                        ) : (
                          <Play size={11} fill="currentColor" />
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      className={
                        existing
                          ? 'btn btn-primary btn-xs btn-morph'
                          : 'btn btn-ghost btn-xs btn-morph'
                      }
                      title={prog ? 'Click to cancel download' : undefined}
                      onClick={
                        isPl
                          ? () => void handleOpenPlaylist(item)
                          : existing
                            ? () => handlePlayOwned(existing)
                            : prog
                              ? () => onCancelDownload(item.id)
                              : () => void handleDownload(item)
                      }
                    >
                      {isPl ? (
                        <span key="view" className="btn-morph-inner">
                          <ListMusic size={12} />
                          View
                        </span>
                      ) : existing ? (
                        <span key="play" className="btn-morph-inner">
                          <Play size={12} fill="currentColor" />
                          Play
                        </span>
                      ) : prog ? (
                        <span key={`prog-${prog.stage}`} className="btn-morph-inner">
                          <Loader2 size={12} style={{ animation: 'spin 1s linear infinite' }} />
                          {renderProgressLabel(prog)}
                          <X size={11} />
                        </span>
                      ) : (
                        <span key="download" className="btn-morph-inner">
                          <Download size={12} />
                          Download
                        </span>
                      )}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
    </div>
  )
})
