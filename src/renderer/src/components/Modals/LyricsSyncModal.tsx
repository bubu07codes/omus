import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Check,
  Clock,
  Download,
  Music,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Search,
  Undo2,
  X
} from 'lucide-react'
import type { Track } from '../../types'
import { NiceSlider } from '../NiceSlider'

interface LyricsSyncModalProps {
  isOpen: boolean
  onClose: () => void
  library: Track[]
  initialTrack: Track | null
  onSaveLyrics: (track: Track, lrc: string) => void
  onPauseMain?: () => void
  appVolume?: number
}

type SyncStep = 'setup' | 'record' | 'review'

const formatLrcTimestamp = (seconds: number): string => {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0)
  const mins = Math.floor(safe / 60)
  const secs = Math.floor(safe % 60)
  const cs = Math.floor((safe - Math.floor(safe)) * 100)
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${cs
    .toString()
    .padStart(2, '0')}`
}

const stripLrcToPlainText = (raw: string): string => {
  if (!raw.trim()) return ''
  const metaTagRe = /^\[(ar|ti|al|by|offset|length|re|ve):.*\]$/i
  return raw
    .split(/\r?\n/)
    .filter((line) => !metaTagRe.test(line.trim()))
    .map((line) =>
      line
        .replace(/\[\d{1,3}:\d{2}(?:[.:]\d{1,3})?\]/g, '')
        .replace(/<\d{1,3}:\d{2}(?:[.:]\d{1,3})?>/g, '')
        .trim()
    )
    .filter((line, idx, arr) => line.length > 0 || (idx > 0 && arr[idx - 1].length > 0))
    .join('\n')
    .trim()
}

const hasTimedTags = (raw?: string): boolean =>
  Boolean(raw && /\[\d{1,3}:\d{2}(?:[.:]\d{1,3})?\]/.test(raw))

export function LyricsSyncModal({
  isOpen,
  onClose,
  library,
  initialTrack,
  onSaveLyrics,
  onPauseMain,
  appVolume = 1
}: LyricsSyncModalProps) {
  const [wasOpen, setWasOpen] = useState(false)
  const [selectedTrackId, setSelectedTrackId] = useState<string>('')
  const [trackSearch, setTrackSearch] = useState('')
  const [showPicker, setShowPicker] = useState(false)
  const [step, setStep] = useState<SyncStep>('setup')
  const [rawText, setRawText] = useState('')
  const [isFetchingOnline, setIsFetchingOnline] = useState(false)
  const [fetchNote, setFetchNote] = useState('')

  // Record step state
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const fetchReqRef = useRef(0)
  const [isAudioPlaying, setIsAudioPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [playbackRate, setPlaybackRate] = useState<0.75 | 1>(1)
  const [activeLineIdx, setActiveLineIdx] = useState(0)
  const [timestamps, setTimestamps] = useState<(number | null)[]>([])
  const [confirmRestart, setConfirmRestart] = useState(false)
  const [autoSpacedCount, setAutoSpacedCount] = useState(0)

  // Review step state
  const [generatedLrc, setGeneratedLrc] = useState('')

  // Reset modal state cleanly whenever opened
  if (isOpen && !wasOpen) {
    setWasOpen(true)
    const startTrack = initialTrack ?? library[0] ?? null
    setSelectedTrackId(startTrack?.id ?? '')
    setRawText(startTrack?.lyrics ? stripLrcToPlainText(startTrack.lyrics) : '')
    setTrackSearch('')
    setShowPicker(false)
    setStep('setup')
    setFetchNote('')
    setActiveLineIdx(0)
    setTimestamps([])
    setConfirmRestart(false)
    setAutoSpacedCount(0)
    setGeneratedLrc('')
    setCurrentTime(0)
    setDuration(0)
    setIsAudioPlaying(false)
  } else if (!isOpen && wasOpen) {
    setWasOpen(false)
  }

  const selectedTrack = useMemo(
    () => library.find((t) => t.id === selectedTrackId) ?? initialTrack ?? library[0] ?? null,
    [library, selectedTrackId, initialTrack]
  )

  const lines = useMemo(
    () =>
      rawText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l.length > 0),
    [rawText]
  )

  const filteredLibrary = useMemo(() => {
    const q = trackSearch.trim().toLowerCase()
    if (!q) return library.slice(0, 40)
    return library
      .filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          (t.artist || '').toLowerCase().includes(q) ||
          (t.album || '').toLowerCase().includes(q)
      )
      .slice(0, 40)
  }, [library, trackSearch])

  const mediaUrl = useMemo(() => {
    if (!selectedTrack?.filepath) return ''
    return window.api?.getMediaUrl
      ? window.api.getMediaUrl(selectedTrack.filepath)
      : selectedTrack.filepath
  }, [selectedTrack?.filepath])

  const stopAudio = useCallback(() => {
    const el = audioRef.current
    if (!el) return
    el.pause()
    el.currentTime = 0
    setIsAudioPlaying(false)
  }, [])

  const handleSelectTrack = (track: Track) => {
    stopAudio()
    setSelectedTrackId(track.id)
    setRawText(track.lyrics ? stripLrcToPlainText(track.lyrics) : '')
    setShowPicker(false)
    setFetchNote('')
    setDuration(0)
    setCurrentTime(0)
    setTimestamps([])
    setActiveLineIdx(0)
    setGeneratedLrc('')
    setStep('setup')
  }

  const handleClose = useCallback(() => {
    stopAudio()
    onClose()
  }, [onClose, stopAudio])

  const buildLrcFromTimestamps = useCallback(
    (stamps: (number | null)[]): string => {
      let lastTime = 0
      const maxDur = duration > 0 ? duration : Infinity
      return lines
        .map((line, i) => {
          const t = stamps[i]
          if (typeof t === 'number' && Number.isFinite(t)) {
            lastTime = Math.min(maxDur, Math.max(0, t))
          } else {
            lastTime = Math.min(maxDur, lastTime + 2.5)
          }
          return `[${formatLrcTimestamp(lastTime)}] ${line}`
        })
        .join('\n')
    },
    [duration, lines]
  )

  const finishRecording = useCallback(
    (finalStamps: (number | null)[]) => {
      stopAudio()
      const unstamped = Math.max(
        0,
        lines.length - finalStamps.filter((t) => typeof t === 'number' && Number.isFinite(t)).length
      )
      setAutoSpacedCount(unstamped)
      setConfirmRestart(false)
      setGeneratedLrc(buildLrcFromTimestamps(finalStamps))
      setStep('review')
    },
    [buildLrcFromTimestamps, lines.length, stopAudio]
  )

  const handleStampLine = useCallback(() => {
    if (step !== 'record' || activeLineIdx >= lines.length) return
    const now = audioRef.current ? audioRef.current.currentTime : currentTime
    const nextStamps = [...timestamps]
    nextStamps[activeLineIdx] = now
    setTimestamps(nextStamps)
    const nextIdx = activeLineIdx + 1
    if (nextIdx >= lines.length) {
      finishRecording(nextStamps)
    } else {
      setActiveLineIdx(nextIdx)
    }
  }, [activeLineIdx, currentTime, finishRecording, lines.length, step, timestamps])

  const handleUndoStamp = useCallback(() => {
    if (step !== 'record' || activeLineIdx <= 0) return
    const prevIdx = activeLineIdx - 1
    const nextStamps = [...timestamps]
    nextStamps[prevIdx] = null
    setTimestamps(nextStamps)
    setActiveLineIdx(prevIdx)
  }, [activeLineIdx, step, timestamps])

  // Keyboard shortcuts while modal is open
  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        handleClose()
        return
      }
      if (step !== 'record') return
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase()
      if (tag === 'input' || tag === 'textarea') return
      if (e.code === 'Space') {
        e.preventDefault()
        e.stopPropagation()
        handleStampLine()
      } else if (e.key === 'Backspace') {
        e.preventDefault()
        e.stopPropagation()
        handleUndoStamp()
      }
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [handleClose, handleStampLine, handleUndoStamp, isOpen, step])

  // Keep playback rate and volume synced to audio element
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate
      audioRef.current.volume = Math.max(0, Math.min(1, appVolume))
    }
  }, [appVolume, playbackRate, step, mediaUrl])

  // Pause audio whenever leaving record step or closing
  useEffect(() => {
    if (!isOpen || step !== 'record') {
      const el = audioRef.current
      if (el && !el.paused) el.pause()
    }
  }, [isOpen, step])

  if (!isOpen) return null

  const handleFetchOnlinePlain = async () => {
    if (!selectedTrack) return
    const q = `${selectedTrack.artist || ''} ${selectedTrack.title}`.trim()
    if (!q) return
    const reqId = ++fetchReqRef.current
    setIsFetchingOnline(true)
    setFetchNote('')
    try {
      const url = `https://lrclib.net/api/search?q=${encodeURIComponent(q)}`
      const res = await fetch(url, { headers: { 'Lrclib-Client': 'omus v2.0.0' } })
      if (fetchReqRef.current !== reqId) return
      if (!res.ok) throw new Error('HTTP error')
      const data = await res.json()
      if (fetchReqRef.current !== reqId) return
      if (Array.isArray(data) && data.length > 0) {
        const match = data.find((r) => r.plainLyrics || r.syncedLyrics)
        const text =
          match?.plainLyrics || (match?.syncedLyrics ? stripLrcToPlainText(match.syncedLyrics) : '')
        if (text) {
          setRawText(text)
          setFetchNote('Loaded lyrics from online search.')
        } else {
          setFetchNote('No lyrics found online for this track.')
        }
      } else {
        setFetchNote('No lyrics found online for this track.')
      }
    } catch {
      if (fetchReqRef.current === reqId) setFetchNote("Couldn't reach the lyrics server.")
    } finally {
      if (fetchReqRef.current === reqId) setIsFetchingOnline(false)
    }
  }

  const startRecording = () => {
    if (!selectedTrack || lines.length === 0) return
    onPauseMain?.()
    setTimestamps(new Array(lines.length).fill(null))
    setActiveLineIdx(0)
    setCurrentTime(0)
    setStep('record')
    requestAnimationFrame(() => {
      const el = audioRef.current
      if (!el) return
      el.volume = Math.max(0, Math.min(1, appVolume))
      el.currentTime = 0
      el.playbackRate = playbackRate
      void el.play().catch(() => {})
    })
  }

  const resumeOrStartRecordStep = () => {
    if (timestamps.length === lines.length && timestamps.some((t) => t !== null)) {
      onPauseMain?.()
      setStep('record')
      return
    }
    startRecording()
  }

  const toggleAudioPlay = () => {
    const el = audioRef.current
    if (!el) return
    if (el.paused) {
      void el.play().catch(() => {})
    } else {
      el.pause()
    }
  }

  const handleExportLrc = () => {
    if (!selectedTrack || !generatedLrc.trim()) return
    const safeTitle = (selectedTrack.title || 'lyrics').replace(/[\\/:*?"<>|]/g, '_')
    const safeArtist = (selectedTrack.artist || '').replace(/[\\/:*?"<>|]/g, '_')
    const filename = safeArtist ? `${safeArtist} - ${safeTitle}.lrc` : `${safeTitle}.lrc`
    const blob = new Blob([generatedLrc], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const hasRecordedProgress = step === 'record' || timestamps.some((t) => t !== null)

  return (
    <div
      className="modal-overlay"
      onClick={() => {
        if (!hasRecordedProgress) handleClose()
      }}
    >
      <div className="modal sync-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Clock size={18} color="var(--accent)" />
            <div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>Timing Studio</h3>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 1 }}>
                {selectedTrack
                  ? `${selectedTrack.title}${selectedTrack.artist ? ` · ${selectedTrack.artist}` : ''}`
                  : 'Sync lyrics line by line as the track plays.'}
              </div>
            </div>
          </div>
          <button className="btn-plain" onClick={handleClose} title="Close (Esc)">
            <X size={16} />
          </button>
        </div>

        {/* Hidden audio player used strictly inside this editor */}
        <audio
          ref={audioRef}
          src={mediaUrl}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
          onPlay={() => setIsAudioPlaying(true)}
          onPause={() => setIsAudioPlaying(false)}
          onEnded={() => {
            setIsAudioPlaying(false)
            if (step === 'record' && timestamps.some((t) => t !== null)) {
              finishRecording(timestamps)
            }
          }}
        />

        {/* Stepper bar */}
        <div className="sync-stepper">
          <div className="seg">
            <button data-active={step === 'setup'} onClick={() => setStep('setup')}>
              1. Prepare
            </button>
            <button
              data-active={step === 'record'}
              disabled={!selectedTrack || lines.length === 0}
              onClick={resumeOrStartRecordStep}
            >
              2. Time Lyrics
            </button>
            <button
              data-active={step === 'review'}
              disabled={!generatedLrc.trim()}
              onClick={() => setStep('review')}
            >
              3. Save &amp; Export
            </button>
          </div>
        </div>

        <div className="sync-body">
          {/* STEP 1: SETUP */}
          {step === 'setup' && (
            <>
              {/* Song selector */}
              <div>
                <label className="lbl-caps" style={{ marginBottom: 6 }}>
                  Track
                </label>
                {selectedTrack ? (
                  <div className="sync-card">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                      <div
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: 8,
                          overflow: 'hidden',
                          background: 'rgba(128,128,128,0.16)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}
                      >
                        {selectedTrack.cover ? (
                          <img
                            src={selectedTrack.cover}
                            alt=""
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        ) : (
                          <Music size={16} />
                        )}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontWeight: 800,
                            fontSize: 13.5,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }}
                        >
                          {selectedTrack.title}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                          {selectedTrack.artist || 'Unknown Artist'} ·{' '}
                          {hasTimedTags(selectedTrack.lyrics)
                            ? 'Already timed (plain text loaded)'
                            : selectedTrack.lyrics?.trim()
                              ? 'Plain text loaded'
                              : 'No saved lyrics'}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm btn-morph"
                      onClick={() => setShowPicker((v) => !v)}
                    >
                      {showPicker ? 'Hide list' : 'Change song'}
                    </button>
                  </div>
                ) : (
                  <div className="pl-empty" style={{ padding: 14 }}>
                    Add songs to your library first to time their lyrics.
                  </div>
                )}

                <div className="omus-collapse" data-open={showPicker && library.length > 0}>
                  <div className="omus-collapse-inner">
                    <div className="sync-picker-box">
                      <div className="search-pill" style={{ maxWidth: 'none', marginBottom: 8 }}>
                        <Search size={13} />
                        <input
                          type="text"
                          placeholder="Search your library..."
                          value={trackSearch}
                          onChange={(e) => setTrackSearch(e.target.value)}
                        />
                      </div>
                      <div
                        style={{
                          maxHeight: 180,
                          overflowY: 'auto',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 4
                        }}
                      >
                        {filteredLibrary.map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            className="pl-track"
                            style={{
                              padding: '8px 10px',
                              borderRadius: 8,
                              border: 'none',
                              textAlign: 'left',
                              width: '100%',
                              background:
                                t.id === selectedTrack?.id
                                  ? 'color-mix(in srgb, var(--accent) 14%, transparent)'
                                  : 'transparent'
                            }}
                            onClick={() => handleSelectTrack(t)}
                          >
                            <div style={{ minWidth: 0, flex: 1 }}>
                              <div style={{ fontWeight: 700, fontSize: 12.5 }}>{t.title}</div>
                              <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                                {t.artist || 'Unknown Artist'}
                              </div>
                            </div>
                            <span
                              style={{
                                fontSize: 11,
                                fontWeight: 700,
                                color: hasTimedTags(t.lyrics)
                                  ? '#22c55e'
                                  : t.lyrics?.trim()
                                    ? 'var(--accent)'
                                    : 'var(--text-secondary)'
                              }}
                            >
                              {hasTimedTags(t.lyrics)
                                ? 'Timed'
                                : t.lyrics?.trim()
                                  ? 'Unsynced'
                                  : 'Empty'}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Plain lyrics textarea */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8
                  }}
                >
                  <label className="lbl-caps" style={{ margin: 0 }}>
                    Lyrics ({lines.length} {lines.length === 1 ? 'line' : 'lines'})
                  </label>
                  {selectedTrack && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm btn-morph"
                      disabled={isFetchingOnline}
                      onClick={handleFetchOnlinePlain}
                    >
                      <RefreshCw size={13} className={isFetchingOnline ? 'animate-spin' : ''} />
                      {isFetchingOnline ? 'Searching…' : 'Find text online'}
                    </button>
                  )}
                </div>
                {fetchNote && (
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{fetchNote}</div>
                )}
                <textarea
                  className="field"
                  style={{
                    height: 220,
                    fontSize: 13.5,
                    lineHeight: 1.55,
                    resize: 'vertical'
                  }}
                  placeholder="Paste plain lyrics here — one line per lyric line..."
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                />
              </div>
            </>
          )}

          {/* STEP 2: RECORD */}
          {step === 'record' && selectedTrack && (
            <>
              {/* Player controls */}
              <div className="sync-transport">
                <button
                  type="button"
                  className="btn btn-primary btn-sm btn-morph"
                  onClick={toggleAudioPlay}
                >
                  {isAudioPlaying ? <Pause size={13} /> : <Play size={13} />}
                  {isAudioPlaying ? 'Pause' : 'Play'}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    if (audioRef.current) {
                      audioRef.current.currentTime = Math.max(0, audioRef.current.currentTime - 3)
                    }
                  }}
                >
                  -3s
                </button>
                <button
                  type="button"
                  className={
                    confirmRestart
                      ? 'btn btn-danger btn-sm btn-morph'
                      : 'btn btn-ghost btn-sm btn-morph'
                  }
                  onClick={() => {
                    if (timestamps.some((t) => t !== null) && !confirmRestart) {
                      setConfirmRestart(true)
                      return
                    }
                    setConfirmRestart(false)
                    startRecording()
                  }}
                  title={
                    confirmRestart
                      ? 'Click again to erase progress and restart from 0:00'
                      : 'Restart from 0:00'
                  }
                >
                  <RotateCcw size={13} /> {confirmRestart ? 'Confirm restart' : 'Restart'}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm btn-morph"
                  onClick={() => setPlaybackRate((r) => (r === 1 ? 0.75 : 1))}
                  title="Slow down to 0.75x for fast verses"
                >
                  {playbackRate}×
                </button>
                <NiceSlider
                  compact
                  min={0}
                  max={Math.max(1, duration)}
                  step={0.05}
                  value={Math.min(currentTime, Math.max(1, duration))}
                  onChange={(t) => {
                    if (audioRef.current) audioRef.current.currentTime = t
                    setCurrentTime(t)
                  }}
                  formatValue={formatLrcTimestamp}
                  style={{ flex: 1, minWidth: 110 }}
                  ariaLabel="Seek preview audio"
                />
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    fontVariantNumeric: 'tabular-nums',
                    color: 'var(--text-primary)',
                    minWidth: 58,
                    textAlign: 'right'
                  }}
                >
                  {formatLrcTimestamp(currentTime)}
                </span>
              </div>

              {/* Clean, left-aligned timing stage */}
              <div
                className="sync-stage"
                onClick={handleStampLine}
                title="Click or press Space right when this line starts"
              >
                <div className="sync-stage-meta">
                  <span>
                    LINE {Math.min(activeLineIdx + 1, lines.length)} OF {lines.length}
                  </span>
                  <span>Press Space to stamp · Backspace to undo</span>
                </div>

                <div className="sync-progress-bar">
                  <div
                    className="sync-progress-fill"
                    style={{
                      width: `${lines.length > 0 ? Math.min(100, (activeLineIdx / lines.length) * 100) : 0}%`
                    }}
                  />
                </div>

                {activeLineIdx > 0 && (
                  <div key={`signed-${activeLineIdx - 1}`} className="sync-line-prev">
                    <Check size={13} color="var(--accent)" />
                    <span className="sync-line-prev-time">
                      {formatLrcTimestamp(timestamps[activeLineIdx - 1] ?? 0)}
                    </span>
                    <span
                      style={{
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}
                    >
                      {lines[activeLineIdx - 1]}
                    </span>
                  </div>
                )}

                <div key={`active-${activeLineIdx}`} className="sync-line-active">
                  {lines[activeLineIdx] || 'All lines timed!'}
                </div>

                {lines.slice(activeLineIdx + 1, activeLineIdx + 3).length > 0 && (
                  <div className="sync-line-next">
                    {lines.slice(activeLineIdx + 1, activeLineIdx + 3).map((upcoming, idx) => (
                      <div key={idx} className="sync-line-next-item">
                        {upcoming}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Stamp & undo action bar */}
              <div className="sync-actions">
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={activeLineIdx <= 0}
                  onClick={handleUndoStamp}
                >
                  <Undo2 size={14} /> Undo
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ flex: 1, minWidth: 180 }}
                  onClick={handleStampLine}
                >
                  Stamp &amp; Next (Space)
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => finishRecording(timestamps)}
                >
                  Finish &amp; Review
                </button>
              </div>
            </>
          )}

          {/* STEP 3: REVIEW & EXPORT */}
          {step === 'review' && selectedTrack && (
            <>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10
                }}
              >
                <label className="lbl-caps" style={{ margin: 0 }}>
                  Generated Timed Lyrics (.lrc)
                </label>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: 'var(--text-secondary)',
                    fontVariantNumeric: 'tabular-nums'
                  }}
                >
                  {lines.length} {lines.length === 1 ? 'line' : 'lines'}
                </span>
              </div>
              {autoSpacedCount > 0 && (
                <div className="sync-notice">
                  {autoSpacedCount} unstamped {autoSpacedCount === 1 ? 'line was' : 'lines were'}{' '}
                  auto-spaced (+2.5s each). Edit below or click Re-time.
                </div>
              )}
              <textarea
                className="field"
                style={{
                  height: 270,
                  fontFamily: 'ui-monospace, monospace',
                  fontSize: 12.5,
                  lineHeight: 1.55,
                  resize: 'vertical'
                }}
                value={generatedLrc}
                onChange={(e) => setGeneratedLrc(e.target.value)}
              />
            </>
          )}
        </div>

        <div className="modal-foot" style={{ justifyContent: 'space-between', gap: 10 }}>
          <button type="button" className="btn-plain" onClick={handleClose}>
            Close
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {step === 'setup' && (
              <button
                type="button"
                className="btn btn-primary"
                disabled={!selectedTrack || lines.length === 0}
                onClick={startRecording}
              >
                <Play size={14} /> Start Timing
              </button>
            )}
            {step === 'review' && selectedTrack && (
              <>
                <button type="button" className="btn btn-ghost" onClick={startRecording}>
                  <RotateCcw size={14} /> Re-time
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={!generatedLrc.trim()}
                  onClick={handleExportLrc}
                >
                  <Download size={14} /> Export .lrc
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!generatedLrc.trim()}
                  onClick={() => {
                    onSaveLyrics(selectedTrack, generatedLrc)
                    handleClose()
                  }}
                >
                  <Check size={14} /> Save to Song
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
