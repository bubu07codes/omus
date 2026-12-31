import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Download,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Link2,
  ListMusic,
  Loader2,
  Music,
  Play,
  Sparkles,
  Upload,
  X
} from 'lucide-react'
import type { DiscoverItem, DiscoverProgress, Playlist, Track } from '../../types'
import {
  buildLibraryIndex,
  extractYouTubePlaylistId,
  matchEntryToLibrary,
  parsePlaylistCsv,
  parsePlaylistText,
  pickBestDiscoverMatch,
  type ImportedEntry,
  type MatchConfidence
} from '../../utils/playlistImport'

type InputMode = 'csv' | 'text' | 'youtube' | 'm3u'
type ModalStep = 'source' | 'review' | 'import'
type ReviewFilter = 'all' | 'local' | 'missing'
type OnlineSource = 'youtube' | 'audius' | 'archive'

const IMPORT_CONCURRENCY = 5
const MAX_DOWNLOAD_ATTEMPTS = 3

const sleepCancellable = (ms: number, cancelled: { current: boolean }): Promise<void> =>
  new Promise((resolve) => {
    if (cancelled.current || ms <= 0) {
      resolve()
      return
    }
    const start = Date.now()
    const timer = window.setInterval(() => {
      if (cancelled.current || Date.now() - start >= ms) {
        window.clearInterval(timer)
        resolve()
      }
    }, 100)
  })

type RowImportStatus =
  | 'queued'
  | 'searching'
  | 'downloading'
  | 'added'
  | 'not_found'
  | 'failed'
  | 'cancelled'
  | 'skipped'

interface ReviewRow {
  entry: ImportedEntry
  matchedTrack: Track | null
  confidence: MatchConfidence
  useLocal: boolean
  checked: boolean
}

interface RowRunState {
  status: RowImportStatus
  discoverId?: string
  trackId?: string
  detail?: string
}

export interface PlaylistImportJobSummary {
  playlistName: string
  done: number
  total: number
  running: boolean
}

export interface PlaylistMigrateModalProps {
  isOpen: boolean
  onClose: () => void
  library: Track[]
  activeDownloads: Record<string, { item: DiscoverItem; progress: DiscoverProgress }>
  onDownloadTrack: (item: DiscoverItem) => Promise<Track | null>
  onCancelDownload: (id: string) => void
  isDownloadCancelled?: (id: string) => boolean
  onImportM3u: () => Promise<void>
  onPlaylistCreated: (playlist: Playlist, openIt: boolean) => void
  onToast: (title: string, msg?: string, type?: 'success' | 'info' | 'error') => void
  onImportJobChange?: (job: PlaylistImportJobSummary | null) => void
  registerCancelHandler?: (handler: (() => void) | null) => void
}

const formatDuration = (secs?: number): string => {
  if (!secs || !Number.isFinite(secs) || secs <= 0) return ''
  const m = Math.floor(secs / 60)
  const s = Math.floor(secs % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

export function PlaylistMigrateModal({
  isOpen,
  onClose,
  library,
  activeDownloads,
  onDownloadTrack,
  onCancelDownload,
  isDownloadCancelled,
  onImportM3u,
  onPlaylistCreated,
  onToast,
  onImportJobChange,
  registerCancelHandler
}: PlaylistMigrateModalProps): React.ReactElement | null {
  const [step, setStep] = useState<ModalStep>('source')
  const [inputMode, setInputMode] = useState<InputMode>('csv')
  const [isDragging, setIsDragging] = useState(false)
  const [pasteText, setPasteText] = useState('')
  const [ytInput, setYtInput] = useState('')
  const [isFetchingYt, setIsFetchingYt] = useState(false)
  const [ytError, setYtError] = useState<string | null>(null)
  const [isImportingM3u, setIsImportingM3u] = useState(false)

  const [playlistName, setPlaylistName] = useState('Imported Playlist')
  const [rows, setRows] = useState<ReviewRow[]>([])
  const [filter, setFilter] = useState<ReviewFilter>('all')
  const [onlineSource, setOnlineSource] = useState<OnlineSource>('youtube')
  const [ytDlpInstalled, setYtDlpInstalled] = useState<boolean>(true)
  const [isInstallingYtDlp, setIsInstallingYtDlp] = useState(false)
  const [legalAccepted, setLegalAccepted] = useState<boolean>(() => {
    try {
      return localStorage.getItem('omus_discover_accepted_v1') === '1'
    } catch {
      return false
    }
  })
  const [legalChecked, setLegalChecked] = useState<boolean>(false)

  const [isRunning, setIsRunning] = useState(false)
  const [isFinished, setIsFinished] = useState(false)
  const [isCancelled, setIsCancelled] = useState(false)
  const [createdPlaylist, setCreatedPlaylist] = useState<Playlist | null>(null)
  const [runStates, setRunStates] = useState<Record<string, RowRunState>>({})

  const fileInputRef = useRef<HTMLInputElement>(null)
  const cancelRef = useRef(false)
  const inFlightIdsRef = useRef<Set<string>>(new Set())
  const onImportJobChangeRef = useRef(onImportJobChange)
  const registerCancelHandlerRef = useRef(registerCancelHandler)
  useEffect(() => {
    onImportJobChangeRef.current = onImportJobChange
    registerCancelHandlerRef.current = registerCancelHandler
  }, [onImportJobChange, registerCancelHandler])

  const handleCloseModal = useCallback(() => {
    if (!isRunning && isFinished) {
      setStep('source')
      setIsFinished(false)
      setIsCancelled(false)
      setCreatedPlaylist(null)
      setRunStates({})
    }
    onClose()
  }, [isFinished, isRunning, onClose])

  const libraryIndex = useMemo(() => buildLibraryIndex(library), [library])
  const parsedPasteEntries = useMemo(() => parsePlaylistText(pasteText), [pasteText])

  useEffect(() => {
    if (!isOpen) return
    let cancelled = false
    window.api
      ?.discoverYtDlpStatus?.()
      .then((res) => {
        if (!cancelled && res && typeof res.installed === 'boolean') {
          setYtDlpInstalled(res.installed)
        }
      })
      .catch(() => {
        /* keep optimistic default */
      })
    return () => {
      cancelled = true
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        handleCloseModal()
      }
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [isOpen, handleCloseModal])

  const buildReviewRows = useCallback(
    (entries: ImportedEntry[]): ReviewRow[] =>
      entries.map((entry) => {
        const match = matchEntryToLibrary(entry, libraryIndex)
        const hasLocal = Boolean(match.track)
        const autoLocal = match.confidence === 'exact' || match.confidence === 'strong'
        return {
          entry,
          matchedTrack: match.track,
          confidence: match.confidence,
          useLocal: autoLocal && hasLocal,
          checked: true
        }
      }),
    [libraryIndex]
  )

  const proceedToReview = useCallback(
    (name: string, entries: ImportedEntry[]) => {
      if (entries.length === 0) {
        onToast(
          'No tracks found',
          'Check the file format or paste Artist - Song Title lines.',
          'info'
        )
        return
      }
      setPlaylistName(name.trim() || 'Imported Playlist')
      setRows(buildReviewRows(entries))
      setFilter('all')
      setStep('review')
    },
    [buildReviewRows, onToast]
  )

  const handleCsvFile = useCallback(
    (file: File | undefined) => {
      if (!file) return
      const reader = new FileReader()
      reader.onload = () => {
        const content = typeof reader.result === 'string' ? reader.result : ''
        if (/\.(m3u8?)$/i.test(file.name)) {
          onToast('Use the .m3u tab', 'Choose .m3u File for local M3U playlists.', 'info')
          return
        }
        const { name, entries } = parsePlaylistCsv(content, file.name)
        if (entries.length === 0) {
          const fallbackEntries = parsePlaylistText(content)
          if (fallbackEntries.length > 0) {
            proceedToReview(name, fallbackEntries)
            return
          }
        }
        proceedToReview(name, entries)
      }
      reader.readAsText(file)
    },
    [onToast, proceedToReview]
  )

  const acceptLegalNotice = useCallback((): void => {
    try {
      localStorage.setItem('omus_discover_accepted_v1', '1')
    } catch {
      /* ignore storage errors */
    }
    setLegalAccepted(true)
  }, [])

  const handleFetchYouTube = useCallback(async () => {
    if (!legalAccepted) {
      if (!legalChecked) return
      acceptLegalNotice()
    }
    const playlistId = extractYouTubePlaylistId(ytInput)
    if (!playlistId) {
      setYtError('Enter a valid YouTube playlist URL or playlist ID (e.g. PL...).')
      return
    }
    setYtError(null)
    setIsFetchingYt(true)
    try {
      const items = (await window.api?.discoverPlaylistItems?.(playlistId)) || []
      if (items.length === 0) {
        setYtError('No tracks found in that playlist, or it is private.')
        return
      }
      const entries: ImportedEntry[] = items.map((item, idx) => ({
        key: `yt_${item.id}_${idx}`,
        title: item.title,
        artist: item.artist,
        album: item.album || undefined,
        durationSec: item.duration > 0 ? Math.round(item.duration) : undefined,
        discoverItem: item
      }))
      proceedToReview('YouTube Playlist', entries)
    } catch {
      setYtError('Could not load playlist. Check your internet connection or yt-dlp setup.')
    } finally {
      setIsFetchingYt(false)
    }
  }, [acceptLegalNotice, legalAccepted, legalChecked, proceedToReview, ytInput])

  const handleInstallYtDlp = useCallback(async () => {
    setIsInstallingYtDlp(true)
    try {
      const res = await window.api?.discoverInstallYtDlp?.()
      if (res?.installed) {
        setYtDlpInstalled(true)
        onToast('yt-dlp ready', 'YouTube search and downloads are enabled.', 'success')
      } else {
        onToast('Install failed', res?.error || 'Could not install yt-dlp.', 'error')
      }
    } catch {
      onToast('Install failed', 'Could not install yt-dlp.', 'error')
    } finally {
      setIsInstallingYtDlp(false)
    }
  }, [onToast])

  const handleRunM3u = useCallback(async () => {
    setIsImportingM3u(true)
    try {
      await onImportM3u()
    } finally {
      setIsImportingM3u(false)
    }
  }, [onImportM3u])

  const counts = useMemo(() => {
    let local = 0
    let missing = 0
    let selectedLocal = 0
    let selectedMissing = 0
    for (const r of rows) {
      const isLocal = Boolean(r.matchedTrack && r.useLocal)
      if (isLocal) {
        local++
        if (r.checked) selectedLocal++
      } else {
        missing++
        if (r.checked) selectedMissing++
      }
    }
    return {
      total: rows.length,
      local,
      missing,
      selectedLocal,
      selectedMissing,
      selectedTotal: selectedLocal + selectedMissing
    }
  }, [rows])

  const visibleRows = useMemo(() => {
    if (filter === 'all') return rows
    if (filter === 'local') return rows.filter((r) => Boolean(r.matchedTrack && r.useLocal))
    return rows.filter((r) => !(r.matchedTrack && r.useLocal))
  }, [filter, rows])

  const toggleRowChecked = (key: string) => {
    setRows((prev) => prev.map((r) => (r.entry.key === key ? { ...r, checked: !r.checked } : r)))
  }

  const toggleRowMode = (key: string) => {
    setRows((prev) =>
      prev.map((r) => (r.entry.key === key && r.matchedTrack ? { ...r, useLocal: !r.useLocal } : r))
    )
  }

  const selectAll = () => setRows((prev) => prev.map((r) => ({ ...r, checked: true })))
  const selectLocalOnly = () =>
    setRows((prev) => prev.map((r) => ({ ...r, checked: Boolean(r.matchedTrack && r.useLocal) })))

  const handleStartImport = async () => {
    if (counts.selectedTotal === 0) return
    if (counts.selectedMissing > 0 && !legalAccepted) {
      if (!legalChecked) return
      acceptLegalNotice()
    }

    cancelRef.current = false
    inFlightIdsRef.current.clear()
    setIsRunning(true)
    setIsFinished(false)
    setIsCancelled(false)
    setStep('import')

    const initialStates: Record<string, RowRunState> = {}
    for (const r of rows) {
      if (!r.checked) {
        initialStates[r.entry.key] = { status: 'skipped' }
      } else if (r.matchedTrack && r.useLocal) {
        initialStates[r.entry.key] = {
          status: 'added',
          trackId: r.matchedTrack.id,
          detail: 'Matched in library'
        }
      } else {
        initialStates[r.entry.key] = { status: 'queued' }
      }
    }
    setRunStates(initialStates)

    let playlist: Playlist
    try {
      playlist = await window.api.createPlaylist(playlistName.trim() || 'Imported Playlist')
      setCreatedPlaylist(playlist)
      onPlaylistCreated(playlist, false)
    } catch {
      onToast('Import failed', 'Could not create playlist.', 'error')
      setIsRunning(false)
      setStep('review')
      return
    }

    const resolvedIdsByKey = new Map<string, string>()

    // 1. Add all matched local tracks immediately.
    for (const r of rows) {
      if (r.checked && r.matchedTrack && r.useLocal) {
        resolvedIdsByKey.set(r.entry.key, r.matchedTrack.id)
        try {
          await window.api.addTrackToPlaylist(playlist.id, r.matchedTrack.id)
        } catch {
          /* continue importing remaining tracks */
        }
      }
    }

    // 2. Download selected missing tracks in parallel with automatic retries.
    const missingQueue = rows.filter((r) => r.checked && !(r.matchedTrack && r.useLocal))
    let cursor = 0

    const setRowState = (key: string, next: RowRunState) => {
      setRunStates((prev) => ({ ...prev, [key]: next }))
    }

    const runWorker = async () => {
      while (!cancelRef.current) {
        const idx = cursor++
        if (idx >= missingQueue.length) break
        const row = missingQueue[idx]
        const { entry } = row

        try {
          let candidates: DiscoverItem[] = entry.discoverItem ? [entry.discoverItem] : []

          if (candidates.length === 0) {
            setRowState(entry.key, { status: 'searching' })
            const query = `${entry.artist} ${entry.title}`.trim()
            candidates = (await window.api?.discoverSearch?.(query, onlineSource, 'songs')) || []
            if (candidates.length === 0 && !cancelRef.current) {
              await sleepCancellable(700, cancelRef)
              if (!cancelRef.current) {
                candidates =
                  (await window.api?.discoverSearch?.(query, onlineSource, 'songs')) || []
              }
            }
            if (cancelRef.current) {
              setRowState(entry.key, { status: 'cancelled' })
              break
            }
          }

          const primaryItem = pickBestDiscoverMatch(entry, candidates)
          if (!primaryItem) {
            setRowState(entry.key, { status: 'not_found', detail: 'No match found' })
            continue
          }

          const triedIds = new Set<string>()
          let savedTrack: Track | null = null
          let manuallyCancelled = false

          for (let attempt = 1; attempt <= MAX_DOWNLOAD_ATTEMPTS; attempt++) {
            if (cancelRef.current || manuallyCancelled) break

            if (attempt > 1) {
              setRowState(entry.key, {
                status: 'searching',
                detail: `Retrying (${attempt}/${MAX_DOWNLOAD_ATTEMPTS})…`
              })
              await sleepCancellable(700 * (attempt - 1), cancelRef)
              if (cancelRef.current || manuallyCancelled) break
            }

            const untried = candidates.filter((c) => !triedIds.has(c.id))
            const candidate =
              (untried.length > 0 ? pickBestDiscoverMatch(entry, untried) : null) || primaryItem
            triedIds.add(candidate.id)

            inFlightIdsRef.current.add(candidate.id)
            setRowState(entry.key, {
              status: 'downloading',
              discoverId: candidate.id,
              detail: attempt > 1 ? `Retry ${attempt}/${MAX_DOWNLOAD_ATTEMPTS}` : undefined
            })

            try {
              savedTrack = await onDownloadTrack(candidate)
            } finally {
              inFlightIdsRef.current.delete(candidate.id)
            }

            if (savedTrack || cancelRef.current) break
            if (isDownloadCancelled?.(candidate.id)) {
              manuallyCancelled = true
              break
            }
          }

          if (manuallyCancelled && !savedTrack) {
            setRowState(entry.key, { status: 'cancelled' })
            continue
          }

          if (cancelRef.current && !savedTrack) {
            setRowState(entry.key, { status: 'cancelled' })
            break
          }

          if (!savedTrack) {
            setRowState(entry.key, {
              status: 'failed',
              detail: `Failed after ${MAX_DOWNLOAD_ATTEMPTS} tries`
            })
            continue
          }

          await window.api.addTrackToPlaylist(playlist.id, savedTrack.id)
          resolvedIdsByKey.set(entry.key, savedTrack.id)
          setRowState(entry.key, {
            status: 'added',
            trackId: savedTrack.id,
            detail: savedTrack.lyrics ? 'Downloaded · Lyrics synced' : 'Downloaded'
          })
        } catch {
          setRowState(entry.key, {
            status: cancelRef.current ? 'cancelled' : 'failed',
            detail: cancelRef.current ? undefined : `Failed after ${MAX_DOWNLOAD_ATTEMPTS} tries`
          })
        }
      }
    }

    if (missingQueue.length > 0) {
      const workerCount = Math.min(IMPORT_CONCURRENCY, missingQueue.length)
      await Promise.all(Array.from({ length: workerCount }, () => runWorker()))
    }

    // 3. Preserve original playlist order.
    const orderedUniqueIds: string[] = []
    const seenTrackIds = new Set<string>()
    for (const r of rows) {
      const id = resolvedIdsByKey.get(r.entry.key)
      if (id && !seenTrackIds.has(id)) {
        seenTrackIds.add(id)
        orderedUniqueIds.push(id)
      }
    }
    if (orderedUniqueIds.length > 0) {
      try {
        await window.api.reorderPlaylistTracks(playlist.id, orderedUniqueIds)
      } catch {
        /* order best-effort */
      }
    }

    if (cancelRef.current) {
      setRunStates((prev) => {
        const next = { ...prev }
        for (const r of missingQueue) {
          const cur = next[r.entry.key]
          if (cur && (cur.status === 'queued' || cur.status === 'searching')) {
            next[r.entry.key] = { status: 'cancelled' }
          }
        }
        return next
      })
    }

    onPlaylistCreated(playlist, false)
    setIsRunning(false)
    setIsFinished(true)
    if (!cancelRef.current) {
      onToast(
        'Playlist imported',
        `${orderedUniqueIds.length} ${orderedUniqueIds.length === 1 ? 'track' : 'tracks'} added to "${playlist.name}"`,
        'success'
      )
    }
  }

  const handleCancelImport = useCallback(() => {
    cancelRef.current = true
    setIsCancelled(true)
    for (const id of inFlightIdsRef.current) {
      onCancelDownload(id)
    }
    inFlightIdsRef.current.clear()
  }, [onCancelDownload])

  const progressStats = useMemo(() => {
    const activeRows = rows.filter((r) => r.checked)
    const total = activeRows.length
    let done = 0
    let added = 0
    let failed = 0
    for (const r of activeRows) {
      const st = runStates[r.entry.key]?.status
      if (st === 'added') {
        done++
        added++
      } else if (st === 'not_found' || st === 'failed' || st === 'cancelled') {
        done++
        failed++
      }
    }
    const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0
    return { total, done, added, failed, pct }
  }, [rows, runStates])

  useEffect(() => {
    registerCancelHandlerRef.current?.(isRunning ? handleCancelImport : null)
    return () => {
      registerCancelHandlerRef.current?.(null)
    }
  }, [isRunning, handleCancelImport])

  useEffect(() => {
    if (isRunning) {
      onImportJobChangeRef.current?.({
        playlistName: playlistName.trim() || 'Imported Playlist',
        done: progressStats.done,
        total: progressStats.total,
        running: true
      })
    } else {
      onImportJobChangeRef.current?.(null)
    }
  }, [isRunning, playlistName, progressStats.done, progressStats.total])

  useEffect(() => {
    return () => {
      onImportJobChangeRef.current?.(null)
      registerCancelHandlerRef.current?.(null)
    }
  }, [])

  if (!isOpen) return null

  const needsYtDlpWarning =
    !ytDlpInstalled &&
    ((step === 'source' && inputMode === 'youtube') ||
      (step === 'review' && onlineSource === 'youtube' && counts.selectedMissing > 0))
  const needsLegalNotice =
    !legalAccepted &&
    ((step === 'source' && inputMode === 'youtube') ||
      (step === 'review' && counts.selectedMissing > 0))
  const legalGateBlocked = needsLegalNotice && !legalChecked

  const legalNoticeCard = (
    <div className="pl-migrate-legal" role="note">
      <div className="pl-migrate-legal-text">
        <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 2, color: '#f59e0b' }} />
        <div>
          <strong style={{ color: 'var(--text-primary)' }}>Legal notice:</strong> omus does not
          host, store, or distribute any media.{' '}
          <strong style={{ color: 'var(--text-primary)' }}>
            You are solely responsible for what you fetch or download
          </strong>{' '}
          and for following your local copyright laws and provider terms.
        </div>
      </div>
      <button
        type="button"
        className="pl-migrate-legal-check"
        onClick={() => setLegalChecked((v) => !v)}
      >
        <span className="pl-migrate-check" data-checked={legalChecked} aria-hidden="true">
          {legalChecked && <Check size={12} strokeWidth={3} />}
        </span>
        <span>I understand and accept full responsibility</span>
      </button>
    </div>
  )

  const stepHint =
    step === 'source'
      ? 'Step 1 of 2 · Choose where your playlist is coming from'
      : step === 'review'
        ? 'Step 2 of 2 · Name your playlist and pick which tracks to add'
        : isFinished
          ? isCancelled
            ? 'Import stopped — tracks already added are saved'
            : 'All done — your playlist is ready to play'
          : 'Adding local matches and fetching missing tracks…'

  return (
    <div className="modal-overlay" onClick={handleCloseModal}>
      <div className="modal pl-migrate-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div style={{ minWidth: 0 }}>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 900, letterSpacing: '-0.3px' }}>
              Import Playlist
            </h2>
            <div className="pl-migrate-hint">{stepHint}</div>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={handleCloseModal}
            aria-label={isRunning ? 'Run in background' : 'Close'}
            title={isRunning ? 'Minimize to background' : 'Close'}
          >
            <X size={16} />
          </button>
        </div>

        <div className="pl-migrate-body">
          {step === 'source' && (
            <div key="source" className="pl-migrate-pane">
              <div>
                <div className="pl-migrate-label">1. Select import source</div>
                <div className="pl-migrate-source-grid" role="tablist" aria-label="Import source">
                  <button
                    type="button"
                    className="pl-migrate-source-card"
                    data-active={inputMode === 'csv'}
                    onClick={() => setInputMode('csv')}
                  >
                    <span className="pl-migrate-source-ico">
                      <FileSpreadsheet size={16} />
                    </span>
                    <div>
                      <div className="pl-migrate-source-name">CSV File</div>
                      <div className="pl-migrate-source-desc">Spotify, Apple Music, Soundiiz</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    className="pl-migrate-source-card"
                    data-active={inputMode === 'text'}
                    onClick={() => setInputMode('text')}
                  >
                    <span className="pl-migrate-source-ico">
                      <FileText size={16} />
                    </span>
                    <div>
                      <div className="pl-migrate-source-name">Paste List</div>
                      <div className="pl-migrate-source-desc">Artist - Song per line</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    className="pl-migrate-source-card"
                    data-active={inputMode === 'youtube'}
                    onClick={() => setInputMode('youtube')}
                  >
                    <span className="pl-migrate-source-ico">
                      <Link2 size={16} />
                    </span>
                    <div>
                      <div className="pl-migrate-source-name">YouTube Link</div>
                      <div className="pl-migrate-source-desc">Public playlist URL</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    className="pl-migrate-source-card"
                    data-active={inputMode === 'm3u'}
                    onClick={() => setInputMode('m3u')}
                  >
                    <span className="pl-migrate-source-ico">
                      <ListMusic size={16} />
                    </span>
                    <div>
                      <div className="pl-migrate-source-name">.m3u File</div>
                      <div className="pl-migrate-source-desc">Local playlist on your PC</div>
                    </div>
                  </button>
                </div>
              </div>

              {needsYtDlpWarning && (
                <div className="pl-migrate-notice">
                  <AlertTriangle size={15} style={{ flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <strong>yt-dlp not installed yet.</strong> Required to fetch YouTube playlists.
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    disabled={isInstallingYtDlp}
                    onClick={() => void handleInstallYtDlp()}
                  >
                    {isInstallingYtDlp ? (
                      <>
                        <Loader2 size={13} className="spin" /> Installing…
                      </>
                    ) : (
                      'Install yt-dlp'
                    )}
                  </button>
                </div>
              )}

              {inputMode === 'csv' && (
                <div className="pl-migrate-panel">
                  <div className="pl-migrate-label">
                    2. Drop your exported file — we&apos;ll match your local songs first
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv,.txt"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      handleCsvFile(f)
                      e.target.value = ''
                    }}
                  />
                  <div
                    className="pl-migrate-dropzone"
                    data-drag={isDragging}
                    role="button"
                    tabIndex={0}
                    onClick={() => fileInputRef.current?.click()}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        fileInputRef.current?.click()
                      }
                    }}
                    onDragOver={(e) => {
                      e.preventDefault()
                      setIsDragging(true)
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault()
                      setIsDragging(false)
                      handleCsvFile(e.dataTransfer.files?.[0])
                    }}
                  >
                    <div className="pl-migrate-drop-ico">
                      <Upload size={18} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>
                        Drop a playlist .csv file here, or click to browse
                      </div>
                      <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 3 }}>
                        Export from Spotify (Exportify), Apple Music, TuneMyMusic, or Soundiiz.
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {inputMode === 'text' && (
                <div className="pl-migrate-panel">
                  <label className="pl-migrate-label" htmlFor="pl-migrate-textarea">
                    2. Paste one track per line (<code>Artist - Song Title</code>)
                  </label>
                  <textarea
                    id="pl-migrate-textarea"
                    className="pl-migrate-textarea"
                    placeholder={
                      'Bohemian Rhapsody - Queen\nBillie Jean by Michael Jackson\nYesterday by The Beatles'
                    }
                    value={pasteText}
                    onChange={(e) => setPasteText(e.target.value)}
                    rows={6}
                  />
                  <div className="pl-migrate-subfoot">
                    <span className="pl-migrate-count">
                      {parsedPasteEntries.length}{' '}
                      {parsedPasteEntries.length === 1 ? 'track' : 'tracks'} detected
                    </span>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={parsedPasteEntries.length === 0}
                      onClick={() => proceedToReview('Imported Playlist', parsedPasteEntries)}
                    >
                      Continue
                    </button>
                  </div>
                </div>
              )}

              {inputMode === 'youtube' && (
                <div className="pl-migrate-panel">
                  <label className="pl-migrate-label" htmlFor="pl-migrate-yt">
                    2. Paste a public YouTube or YouTube Music playlist URL
                  </label>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <input
                      id="pl-migrate-yt"
                      type="text"
                      className="pl-migrate-input"
                      placeholder="https://www.youtube.com/playlist?list=..."
                      value={ytInput}
                      onChange={(e) => {
                        setYtInput(e.target.value)
                        if (ytError) setYtError(null)
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && ytInput.trim() && !isFetchingYt) {
                          void handleFetchYouTube()
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={!ytInput.trim() || isFetchingYt || legalGateBlocked}
                      onClick={() => void handleFetchYouTube()}
                    >
                      {isFetchingYt ? (
                        <>
                          <Loader2 size={14} className="spin" /> Loading…
                        </>
                      ) : (
                        'Load Playlist'
                      )}
                    </button>
                  </div>
                  {ytError && <div className="pl-migrate-error">{ytError}</div>}
                  {needsLegalNotice && legalNoticeCard}
                </div>
              )}

              {inputMode === 'm3u' && (
                <div className="pl-migrate-panel">
                  <div className="pl-migrate-label">
                    2. Pick an .m3u or .m3u8 file to import directly from disk
                  </div>
                  <div className="pl-migrate-dropzone" onClick={() => void handleRunM3u()}>
                    <div className="pl-migrate-drop-ico">
                      <FolderOpen size={18} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>
                        Choose a local .m3u or .m3u8 file
                      </div>
                      <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 3 }}>
                        Adds any missing local audio files and creates the playlist immediately.
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={isImportingM3u}
                      onClick={(e) => {
                        e.stopPropagation()
                        void handleRunM3u()
                      }}
                    >
                      {isImportingM3u ? (
                        <>
                          <Loader2 size={14} className="spin" /> Importing…
                        </>
                      ) : (
                        'Browse .m3u'
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 'review' && (
            <div key="review" className="pl-migrate-pane">
              <div className="pl-migrate-review-top">
                <div style={{ flex: 1, minWidth: 200 }}>
                  <label className="pl-migrate-label" htmlFor="pl-migrate-name">
                    Playlist name
                  </label>
                  <input
                    id="pl-migrate-name"
                    type="text"
                    className="pl-migrate-input"
                    value={playlistName}
                    onChange={(e) => setPlaylistName(e.target.value)}
                    placeholder="Imported Playlist"
                  />
                </div>
                {counts.missing > 0 && (
                  <div style={{ minWidth: 220 }}>
                    <div className="pl-migrate-label">Fetch missing songs from</div>
                    <div className="seg" role="group" aria-label="Discover source">
                      <button
                        type="button"
                        data-active={onlineSource === 'youtube'}
                        onClick={() => setOnlineSource('youtube')}
                      >
                        YouTube<i>(recommended)</i>
                      </button>
                      <button
                        type="button"
                        data-active={onlineSource === 'audius'}
                        onClick={() => setOnlineSource('audius')}
                      >
                        Audius
                      </button>
                      <button
                        type="button"
                        data-active={onlineSource === 'archive'}
                        onClick={() => setOnlineSource('archive')}
                      >
                        Archive
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {needsYtDlpWarning && (
                <div className="pl-migrate-notice">
                  <AlertTriangle size={15} style={{ flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <strong>yt-dlp not installed.</strong> Install it or switch to Audius / Archive.
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    disabled={isInstallingYtDlp}
                    onClick={() => void handleInstallYtDlp()}
                  >
                    {isInstallingYtDlp ? (
                      <>
                        <Loader2 size={13} className="spin" /> Installing…
                      </>
                    ) : (
                      'Install yt-dlp'
                    )}
                  </button>
                </div>
              )}

              {needsLegalNotice && legalNoticeCard}

              <div className="pl-migrate-toolbar">
                <div className="seg" role="tablist" aria-label="Filter matches">
                  <button
                    type="button"
                    data-active={filter === 'all'}
                    onClick={() => setFilter('all')}
                  >
                    All ({counts.total})
                  </button>
                  <button
                    type="button"
                    data-active={filter === 'local'}
                    onClick={() => setFilter('local')}
                  >
                    In Library ({counts.local})
                  </button>
                  <button
                    type="button"
                    data-active={filter === 'missing'}
                    onClick={() => setFilter('missing')}
                  >
                    Missing ({counts.missing})
                  </button>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="btn btn-sm btn-ghost" onClick={selectAll}>
                    Select all
                  </button>
                  <button type="button" className="btn btn-sm btn-ghost" onClick={selectLocalOnly}>
                    Local only
                  </button>
                </div>
              </div>

              <div className="pl-migrate-list">
                {visibleRows.map((row, idx) => {
                  const isLocal = Boolean(row.matchedTrack && row.useLocal)
                  const dur = formatDuration(row.entry.durationSec)
                  return (
                    <div
                      key={row.entry.key}
                      className="pl-migrate-row"
                      data-unchecked={!row.checked}
                      onClick={() => toggleRowChecked(row.entry.key)}
                    >
                      <button
                        type="button"
                        className="pl-migrate-check"
                        data-checked={row.checked}
                        aria-label={row.checked ? 'Exclude track' : 'Include track'}
                      >
                        {row.checked && <Check size={12} strokeWidth={3} />}
                      </button>
                      <span className="pl-migrate-num">{idx + 1}</span>
                      <div className="pl-migrate-meta">
                        <div className="pl-migrate-title">{row.entry.title}</div>
                        <div className="pl-migrate-artist">
                          {row.entry.artist || 'Unknown artist'}
                          {dur ? ` · ${dur}` : ''}
                          {row.confidence === 'review' && row.matchedTrack && (
                            <span className="pl-migrate-review-hint">
                              {' '}
                              · Local candidate: {row.matchedTrack.title} (
                              {row.matchedTrack.artist || 'Unknown'})
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="pl-migrate-actions" onClick={(e) => e.stopPropagation()}>
                        {row.matchedTrack && (
                          <button
                            type="button"
                            className="pl-migrate-badge"
                            data-tone={isLocal ? 'local' : 'review'}
                            onClick={() => toggleRowMode(row.entry.key)}
                            title={
                              isLocal
                                ? 'Click to download a fresh copy instead'
                                : 'Click to use matched library track'
                            }
                          >
                            {isLocal ? (
                              <>
                                <Music size={11} /> In Library
                              </>
                            ) : (
                              <>
                                <Sparkles size={11} /> Use Local
                              </>
                            )}
                          </button>
                        )}
                        {!isLocal && (
                          <span
                            className="pl-migrate-badge"
                            data-tone={row.checked ? 'download' : 'muted'}
                          >
                            {row.checked ? (
                              <>
                                <Download size={11} /> Fetch
                              </>
                            ) : (
                              'Skip'
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {step === 'import' && (
            <div key="import" className="pl-migrate-pane">
              <div className="pl-migrate-progress-head">
                <div>
                  <div style={{ fontWeight: 800, fontSize: 15 }}>
                    {isFinished
                      ? isCancelled
                        ? 'Import stopped'
                        : 'Import complete'
                      : `Importing "${playlistName.trim() || 'Imported Playlist'}"…`}
                  </div>
                  <div className="pl-migrate-count" style={{ marginTop: 2 }}>
                    {progressStats.added} of {progressStats.total} tracks added
                    {progressStats.failed > 0 ? ` · ${progressStats.failed} unavailable` : ''}
                  </div>
                </div>
                <span className="pl-migrate-pct">{progressStats.pct}%</span>
              </div>

              <div
                className="pl-migrate-progress-bar"
                role="progressbar"
                aria-valuenow={progressStats.pct}
              >
                <div
                  className="pl-migrate-progress-fill"
                  style={{ transform: `scaleX(${progressStats.pct / 100})` }}
                />
              </div>

              <div className="pl-migrate-list">
                {rows
                  .filter((r) => r.checked)
                  .map((row, idx) => {
                    const st = runStates[row.entry.key] || { status: 'queued' }
                    const dl = st.discoverId ? activeDownloads[st.discoverId] : undefined
                    const dlPct = dl ? Math.round(dl.progress.percent) : undefined
                    return (
                      <div key={row.entry.key} className="pl-migrate-row">
                        <span className="pl-migrate-num">{idx + 1}</span>
                        <div className="pl-migrate-meta">
                          <div className="pl-migrate-title">{row.entry.title}</div>
                          <div className="pl-migrate-artist">
                            {row.entry.artist || 'Unknown artist'}
                            {st.detail ? ` · ${st.detail}` : ''}
                          </div>
                        </div>
                        <span className="pl-migrate-badge" data-tone={st.status}>
                          {st.status === 'queued' && 'Queued'}
                          {st.status === 'searching' && (
                            <>
                              <Loader2 size={11} className="spin" /> Searching
                            </>
                          )}
                          {st.status === 'downloading' && (
                            <>
                              <Loader2 size={11} className="spin" />{' '}
                              {dlPct !== undefined && dlPct > 0 ? `${dlPct}%` : 'Fetching'}
                            </>
                          )}
                          {st.status === 'added' && (
                            <>
                              <Check size={11} /> Added
                            </>
                          )}
                          {st.status === 'not_found' && 'Not found'}
                          {st.status === 'failed' && 'Failed'}
                          {st.status === 'cancelled' && 'Stopped'}
                        </span>
                      </div>
                    )
                  })}
              </div>
            </div>
          )}
        </div>

        <div className="modal-foot pl-migrate-foot">
          {step === 'source' && (
            <button type="button" className="btn btn-ghost" onClick={handleCloseModal}>
              Cancel
            </button>
          )}

          {step === 'review' && (
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setStep('source')}>
                <ArrowLeft size={14} /> Back
              </button>
              <div style={{ flex: 1 }} />
              <span className="pl-migrate-count">
                {counts.selectedLocal} local · {counts.selectedMissing} to fetch
              </span>
              <button
                type="button"
                className="btn btn-primary"
                disabled={counts.selectedTotal === 0 || legalGateBlocked}
                onClick={() => void handleStartImport()}
              >
                Create &amp; Import ({counts.selectedTotal})
              </button>
            </>
          )}

          {step === 'import' && (
            <>
              {isRunning ? (
                <>
                  <button type="button" className="btn btn-ghost" onClick={handleCancelImport}>
                    Stop Import
                  </button>
                  <div style={{ flex: 1 }} />
                  <button type="button" className="btn btn-primary" onClick={handleCloseModal}>
                    Run in Background
                  </button>
                </>
              ) : (
                <>
                  <button type="button" className="btn btn-ghost" onClick={handleCloseModal}>
                    Done
                  </button>
                  {createdPlaylist && (
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => {
                        onPlaylistCreated(createdPlaylist, true)
                        handleCloseModal()
                      }}
                    >
                      <Play size={14} /> Open Playlist
                    </button>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
