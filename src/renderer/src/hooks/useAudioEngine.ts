import { useRef, useState, useEffect, useCallback } from 'react'
import { Track, EQBand, EQPreset, SleepTimerState } from '../types'

export const EQ_FREQUENCIES: { freq: number; label: string; type: BiquadFilterType }[] = [
  { freq: 32, label: '32Hz', type: 'lowshelf' },
  { freq: 64, label: '64Hz', type: 'peaking' },
  { freq: 125, label: '125Hz', type: 'peaking' },
  { freq: 250, label: '250Hz', type: 'peaking' },
  { freq: 500, label: '500Hz', type: 'peaking' },
  { freq: 1000, label: '1kHz', type: 'peaking' },
  { freq: 2000, label: '2kHz', type: 'peaking' },
  { freq: 4000, label: '4kHz', type: 'peaking' },
  { freq: 8000, label: '8kHz', type: 'peaking' },
  { freq: 16000, label: '16kHz', type: 'highshelf' }
]

export const EQ_PRESETS: EQPreset[] = [
  { id: 'flat', name: 'Flat', preamp: 0, gains: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { id: 'bass_boost', name: 'Bass Boost', preamp: -1.5, gains: [7, 6, 4, 2, 0, 0, 0, 0, 1, 2] },
  { id: 'treble_boost', name: 'Treble Boost', preamp: -1.5, gains: [0, 0, 0, 0, 0, 2, 4, 6, 7, 8] },
  { id: 'rock', name: 'Rock', preamp: -1.0, gains: [4.5, 3.5, 2, 0, -1, 0.5, 2.5, 4, 5, 5.5] },
  { id: 'pop', name: 'Pop', preamp: -1.0, gains: [-1, 1, 3, 4, 4, 3, 1, 0, 2, 3] },
  { id: 'electronic', name: 'Electronic', preamp: -2.0, gains: [6, 5, 2, 0, -2, 1, 3, 4, 5.5, 6] },
  { id: 'hiphop', name: 'Hip Hop', preamp: -2.0, gains: [7, 5.5, 3, 1, -1, -0.5, 1.5, 2, 3.5, 4] },
  {
    id: 'acoustic',
    name: 'Acoustic',
    preamp: -0.5,
    gains: [3, 2, 1, 1.5, 2, 2.5, 3.5, 4, 3.5, 2.5]
  },
  { id: 'vocal', name: 'Vocal Boost', preamp: -1.0, gains: [-2, -1, 0, 2, 4.5, 5, 4, 2, 0.5, -1] },
  { id: 'classical', name: 'Classical', preamp: 0, gains: [4, 3, 2, 1.5, -1, -1, 0, 2, 3.5, 4] },
  { id: 'jazz', name: 'Jazz', preamp: -0.5, gains: [3, 2.5, 1, 1.5, -1, 1, 2, 3, 3.5, 4] },
  { id: 'metal', name: 'Metal', preamp: -1.5, gains: [4, 3, 1, 0, -1, -1, 1, 3, 4.5, 5] },
  { id: 'rnb', name: 'R&B', preamp: -0.5, gains: [4, 3, 2, 1, -1, 1.5, 3, 3.5, 3, 2] },
  {
    id: 'lounge',
    name: 'Lounge',
    preamp: 0,
    gains: [-2, -1.5, 0, 1.5, 2.5, 2, 1.5, 0.5, -0.5, -1]
  },
  { id: 'edm', name: 'EDM', preamp: -1.5, gains: [5, 4.5, 2.5, 0.5, -1, 0.5, 2, 3, 4, 5] },
  { id: 'speech', name: 'Speech', preamp: -0.5, gains: [-1, 0, 1, 2.5, 4, 4, 3.5, 2.5, 1.5, 0] }
]

// ---------------------------------------------------------------------------
// OS MediaSession artwork
// ---------------------------------------------------------------------------
// Chromium only accepts http(s), data and blob URLs as MediaImage src. Disk
// backed covers are exposed as omus-cover:// URLs, so those are fetched through
// the privileged protocol and handed to the OS as a data: URL instead.
const MEDIA_ARTWORK_SAFE = /^(https?:|data:|blob:)/i

function mediaArtworkFor(src: string): Array<{ src: string; sizes: string; type: string }> {
  return MEDIA_ARTWORK_SAFE.test(src) ? [{ src, sizes: '512x512', type: 'image/png' }] : []
}

async function mediaArtworkDataUrl(src: string): Promise<string | null> {
  try {
    const res = await fetch(src)
    if (!res.ok) return null
    const blob = await res.blob()
    const bytes = new Uint8Array(await blob.arrayBuffer())
    const type = blob.type.startsWith('image/') ? blob.type : 'image/jpeg'
    let bin = ''
    for (let i = 0; i < bytes.length; i += 0x8000) {
      const chunk = Array.from(bytes.subarray(i, Math.min(i + 0x8000, bytes.length)))
      bin += String.fromCharCode(...chunk)
    }
    return `data:${type};base64,${btoa(bin)}`
  } catch {
    return null
  }
}

export function useAudioEngine(
  onTrackEnded: () => void,
  onPrevTrack?: () => void,
  onNextTrack?: () => void,
  onSeamlessAdvance?: (trackId: string) => void
) {
  const audioElRef = useRef<HTMLAudioElement | null>(null)
  const decksRef = useRef<
    Array<{
      audioEl: HTMLAudioElement
      source: MediaElementAudioSourceNode
      deckGain: GainNode
    }>
  >([])
  const activeDeckIdxRef = useRef<0 | 1>(0)
  const preloadedNextRef = useRef<{ track: Track; url: string } | null>(null)
  const fadeCleanupTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const seamlessLockRef = useRef<boolean>(false)
  const onTrackEndedRef = useRef(onTrackEnded)
  const onSeamlessAdvanceRef = useRef(onSeamlessAdvance)
  useEffect(() => {
    onTrackEndedRef.current = onTrackEnded
    onSeamlessAdvanceRef.current = onSeamlessAdvance
  }, [onTrackEnded, onSeamlessAdvance])
  const audioCtxRef = useRef<AudioContext | null>(null)
  const gainNodeRef = useRef<GainNode | null>(null)
  const preampNodeRef = useRef<GainNode | null>(null)
  const eqFiltersRef = useRef<BiquadFilterNode[]>([])
  const pannerNodeRef = useRef<StereoPannerNode | null>(null)
  const balanceRef = useRef<number>(0)
  const idleSuspendTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const playRequestIdRef = useRef<number>(0)

  const [isPlaying, setIsPlaying] = useState<boolean>(false)
  const [currentTime, setCurrentTime] = useState<number>(0)
  const [duration, setDuration] = useState<number>(0)
  const [volume, setVolume] = useState<number>(0.8)
  // Always reflects the latest volume so callbacks built before a re-render
  // (e.g. graph init during startup resume) can read the restored value.
  const volumeRef = useRef<number>(0.8)
  const [isMuted, setIsMuted] = useState<boolean>(false)
  const [prevVolume, setPrevVolume] = useState<number>(0.8)
  const [playbackRate, setPlaybackRate] = useState<number>(1.0)
  const playbackRateRef = useRef<number>(1.0)
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [audioError, setAudioError] = useState<string | null>(null)
  const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null)

  // 10-band Graphic EQ state
  const [currentEQPreset, setCurrentEQPreset] = useState<string>('flat')
  const [eqPreamp, setEqPreamp] = useState<number>(0)
  const [eqBands, setEqBands] = useState<EQBand[]>(EQ_FREQUENCIES.map((f) => ({ ...f, gain: 0 })))
  // Stereo balance (-1 = full left, +1 = full right, 0 = center)
  const [balance, setBalanceState] = useState<number>(0)

  // Sleep Timer state
  const [sleepTimer, setSleepTimer] = useState<SleepTimerState>({
    active: false,
    remainingSeconds: 0,
    targetMinutes: 0,
    mode: 'duration',
    fadeVolume: true
  })
  const sleepTimerIntervalRef = useRef<NodeJS.Timeout | null>(null)

  // Song-to-song transition (overlapping crossfade + gapless preload)
  const transitionRef = useRef<{ enabled: boolean; durationSec: number }>({
    enabled: false,
    durationSec: 2
  })
  const gaplessRef = useRef<boolean>(true)

  const setSongTransition = useCallback((enabled: boolean, durationSec: number) => {
    transitionRef.current = { enabled, durationSec: Math.max(0, Math.min(6, durationSec)) }
  }, [])

  const setGapless = useCallback((enabled: boolean) => {
    gaplessRef.current = enabled
  }, [])

  const calculateGain = (slider: number) => (slider <= 0 ? 0 : Math.pow(slider, 3))

  const syncMediaSessionMetadata = useCallback((track: Track) => {
    if (!('mediaSession' in navigator)) return
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.artist || 'Unknown Artist',
        album: track.album || '',
        artwork: mediaArtworkFor(track.cover || '')
      })
    } catch {
      /* non-fatal */
    }
    if (track.cover && !MEDIA_ARTWORK_SAFE.test(track.cover)) {
      void mediaArtworkDataUrl(track.cover).then((dataUrl) => {
        if (!dataUrl) return
        try {
          navigator.mediaSession.metadata = new MediaMetadata({
            title: track.title,
            artist: track.artist || 'Unknown Artist',
            album: track.album || '',
            artwork: [{ src: dataUrl, sizes: '512x512', type: 'image/png' }]
          })
        } catch {
          /* non-fatal */
        }
      })
    }
  }, [])

  const performSeamlessSwap = useCallback(
    (outgoingIdx: 0 | 1, fadeSec: number) => {
      const ctx = audioCtxRef.current
      const decks = decksRef.current
      const preloaded = preloadedNextRef.current
      if (!ctx || decks.length < 2 || !preloaded || seamlessLockRef.current) return
      if (outgoingIdx !== activeDeckIdxRef.current) return

      const incomingIdx: 0 | 1 = outgoingIdx === 0 ? 1 : 0
      const outgoing = decks[outgoingIdx]
      const incoming = decks[incomingIdx]
      if (!incoming.audioEl.src || incoming.audioEl.readyState < 1) return

      seamlessLockRef.current = true
      preloadedNextRef.current = null
      if (fadeCleanupTimerRef.current) {
        clearTimeout(fadeCleanupTimerRef.current)
        fadeCleanupTimerRef.current = null
      }

      const now = ctx.currentTime
      const actualFade = Math.max(0.04, fadeSec)

      // Equal-power cosine/sine crossfade curve so perceived loudness stays smooth with no dip or cut
      const steps = 32
      const outCurve = new Float32Array(steps)
      const inCurve = new Float32Array(steps)
      const startOut = Math.max(0, Math.min(1, outgoing.deckGain.gain.value))
      for (let i = 0; i < steps; i++) {
        const p = i / (steps - 1)
        outCurve[i] = startOut * Math.cos(p * Math.PI * 0.5)
        inCurve[i] = Math.sin(p * Math.PI * 0.5)
      }

      outgoing.deckGain.gain.cancelScheduledValues(now)
      outgoing.deckGain.gain.setValueCurveAtTime(outCurve, now, actualFade)

      incoming.audioEl.currentTime = 0
      incoming.audioEl.volume = volumeRef.current
      incoming.audioEl.playbackRate = playbackRateRef.current
      incoming.deckGain.gain.cancelScheduledValues(now)
      incoming.deckGain.gain.setValueCurveAtTime(inCurve, now, actualFade)

      // Also restore master gain in case an earlier tail-fade moved it
      if (gainNodeRef.current) {
        gainNodeRef.current.gain.cancelScheduledValues(now)
        gainNodeRef.current.gain.setValueAtTime(calculateGain(volumeRef.current), now)
      }

      activeDeckIdxRef.current = incomingIdx
      audioElRef.current = incoming.audioEl

      incoming.audioEl.play().catch(() => {})
      setIsPlaying(true)
      setCurrentTime(0)
      if (incoming.audioEl.duration && !isNaN(incoming.audioEl.duration)) {
        setDuration(incoming.audioEl.duration)
      }
      syncMediaSessionMetadata(preloaded.track)
      onSeamlessAdvanceRef.current?.(preloaded.track.id)

      fadeCleanupTimerRef.current = setTimeout(
        () => {
          fadeCleanupTimerRef.current = null
          seamlessLockRef.current = false
          if (outgoingIdx !== activeDeckIdxRef.current) {
            outgoing.audioEl.pause()
            outgoing.audioEl.removeAttribute('src')
            outgoing.audioEl.load()
          }
        },
        actualFade * 1000 + 80
      )
    },
    [syncMediaSessionMetadata]
  )

  // Initialize Dual-Deck Web Audio graph
  const initAudioGraph = useCallback(() => {
    if (audioCtxRef.current) return

    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new AudioContextClass()

    const preamp = ctx.createGain()
    preamp.gain.value = 1.0

    // Build 10 BiquadFilterNodes
    const filters: BiquadFilterNode[] = EQ_FREQUENCIES.map(({ freq, type }) => {
      const f = ctx.createBiquadFilter()
      f.type = type
      f.frequency.value = freq
      f.gain.value = 0
      f.Q.value = 1.4
      return f
    })

    // Connect shared filter chain
    let lastNode: AudioNode = preamp
    for (const filter of filters) {
      lastNode.connect(filter)
      lastNode = filter
    }

    const analyser = ctx.createAnalyser()
    analyser.fftSize = 256
    analyser.smoothingTimeConstant = 0.8
    lastNode.connect(analyser)

    const masterGain = ctx.createGain()
    masterGain.gain.value = calculateGain(volumeRef.current)
    const panner = ctx.createStereoPanner()
    panner.pan.value = balanceRef.current
    analyser.connect(panner)
    panner.connect(masterGain)
    masterGain.connect(ctx.destination)

    const buildDeck = (deckIdx: 0 | 1) => {
      const audioEl = new Audio()
      audioEl.crossOrigin = 'anonymous'
      audioEl.preload = 'auto'
      const source = ctx.createMediaElementSource(audioEl)
      const deckGain = ctx.createGain()
      deckGain.gain.value = deckIdx === 0 ? 1 : 0
      source.connect(deckGain)
      deckGain.connect(preamp)

      audioEl.addEventListener('play', () => {
        if (deckIdx !== activeDeckIdxRef.current) return
        if (idleSuspendTimerRef.current) {
          clearTimeout(idleSuspendTimerRef.current)
          idleSuspendTimerRef.current = null
        }
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {})
        }
        setIsPlaying(true)
      })
      audioEl.addEventListener('pause', () => {
        if (deckIdx !== activeDeckIdxRef.current) return
        setIsPlaying(false)
        if (idleSuspendTimerRef.current) clearTimeout(idleSuspendTimerRef.current)
        idleSuspendTimerRef.current = setTimeout(() => {
          const activeEl = decksRef.current[activeDeckIdxRef.current]?.audioEl
          if (activeEl?.paused && ctx.state === 'running') {
            ctx.suspend().catch(() => {})
          }
        }, 15000)
      })
      audioEl.addEventListener('ended', () => {
        if (deckIdx !== activeDeckIdxRef.current) return
        const standby = decksRef.current[deckIdx === 0 ? 1 : 0]
        if (gaplessRef.current && preloadedNextRef.current && standby?.audioEl.readyState >= 1) {
          performSeamlessSwap(deckIdx, 0.08)
          return
        }
        setIsPlaying(false)
        onTrackEndedRef.current()
      })
      audioEl.addEventListener('timeupdate', () => {
        if (deckIdx !== activeDeckIdxRef.current) return
        if (!document.hidden) {
          setCurrentTime(audioEl.currentTime)
        }
        if (
          !audioEl.paused &&
          audioEl.duration &&
          audioEl.duration > 0 &&
          audioEl.currentTime > 0
        ) {
          const remaining = audioEl.duration - audioEl.currentTime
          const t = transitionRef.current
          const standby = decksRef.current[deckIdx === 0 ? 1 : 0]
          const hasPreloaded =
            Boolean(preloadedNextRef.current) &&
            Boolean(standby?.audioEl.src) &&
            (standby?.audioEl.readyState ?? 0) >= 2

          // Overlapping crossfade when standby deck is ready
          if (t.enabled && t.durationSec > 0 && remaining <= t.durationSec && remaining > 0.04) {
            if (hasPreloaded) {
              performSeamlessSwap(deckIdx, Math.max(0.15, Math.min(t.durationSec, remaining)))
              return
            }
            // Fallback tail fade when no standby track is queued
            const g = gainNodeRef.current
            if (g) {
              const now = ctx.currentTime
              g.gain.cancelScheduledValues(now)
              g.gain.setValueAtTime(g.gain.value, now)
              g.gain.linearRampToValueAtTime(0, now + remaining)
            }
          } else if (!t.enabled && gaplessRef.current && hasPreloaded && remaining <= 0.25) {
            performSeamlessSwap(deckIdx, Math.max(0.18, Math.min(0.28, remaining)))
          }
        }
      })
      audioEl.addEventListener('durationchange', () => {
        if (deckIdx !== activeDeckIdxRef.current) return
        if (audioEl.duration && !isNaN(audioEl.duration)) {
          setDuration(audioEl.duration)
        }
      })
      audioEl.addEventListener('waiting', () => {
        if (deckIdx === activeDeckIdxRef.current) setIsLoading(true)
      })
      audioEl.addEventListener('canplay', () => {
        if (deckIdx === activeDeckIdxRef.current) setIsLoading(false)
      })
      audioEl.addEventListener('error', () => {
        if (deckIdx !== activeDeckIdxRef.current) return
        setIsLoading(false)
        setIsPlaying(false)
        setAudioError('Failed to decode or play audio file.')
      })

      return { audioEl, source, deckGain }
    }

    const deck0 = buildDeck(0)
    const deck1 = buildDeck(1)
    decksRef.current = [deck0, deck1]
    activeDeckIdxRef.current = 0

    audioElRef.current = deck0.audioEl
    audioCtxRef.current = ctx
    preampNodeRef.current = preamp
    eqFiltersRef.current = filters
    pannerNodeRef.current = panner
    setAnalyserNode(analyser)
    gainNodeRef.current = masterGain
  }, [performSeamlessSwap])

  const preloadNextTrack = useCallback((track: Track | null) => {
    if (!track) {
      preloadedNextRef.current = null
      return
    }
    const url = window.api?.getMediaUrl ? window.api.getMediaUrl(track.filepath) : track.filepath
    preloadedNextRef.current = { track, url }
    const decks = decksRef.current
    if (decks.length < 2) return
    const standby = decks[activeDeckIdxRef.current === 0 ? 1 : 0]
    if (!standby) return
    if (standby.audioEl.src !== url) {
      standby.audioEl.pause()
      standby.audioEl.src = url
      standby.audioEl.load()
    }
    if (audioCtxRef.current) {
      standby.deckGain.gain.cancelScheduledValues(audioCtxRef.current.currentTime)
      standby.deckGain.gain.setValueAtTime(0, audioCtxRef.current.currentTime)
    }
  }, [])

  // Play a track with streaming URL
  const playTrack = useCallback(
    async (track: Track, startTime = 0) => {
      const reqId = ++playRequestIdRef.current
      initAudioGraph()
      const ctx = audioCtxRef.current
      const decks = decksRef.current
      if (!ctx || decks.length === 0) return

      // Cancel any in-flight crossfade and silence the standby deck cleanly on manual play
      if (fadeCleanupTimerRef.current) {
        clearTimeout(fadeCleanupTimerRef.current)
        fadeCleanupTimerRef.current = null
      }
      seamlessLockRef.current = false
      const activeDeck = decks[activeDeckIdxRef.current]
      const standbyDeck = decks[activeDeckIdxRef.current === 0 ? 1 : 0]
      const audioEl = activeDeck.audioEl
      audioElRef.current = audioEl
      if (standbyDeck && standbyDeck !== activeDeck) {
        standbyDeck.audioEl.pause()
        standbyDeck.deckGain.gain.cancelScheduledValues(ctx.currentTime)
        standbyDeck.deckGain.gain.setValueAtTime(0, ctx.currentTime)
      }
      activeDeck.deckGain.gain.cancelScheduledValues(ctx.currentTime)
      activeDeck.deckGain.gain.setValueAtTime(1, ctx.currentTime)

      if (ctx.state === 'suspended') {
        await ctx.resume()
        if (playRequestIdRef.current !== reqId) return
      }

      if (audioEl) audioEl.volume = volumeRef.current

      setAudioError(null)
      setIsLoading(true)

      const streamUrl = window.api?.getMediaUrl
        ? window.api.getMediaUrl(track.filepath)
        : track.filepath

      // If this file is already the loaded, ready source and hasn't ended,
      // don't reassign src or seek to 0 — that would make the currently-playing
      // track jump back to the start (the "replays from start" bug) whenever
      // this was re-invoked for the same track on some incidental state change.
      const alreadyLoadedThis =
        audioEl.src === streamUrl && audioEl.readyState >= 1 && !audioEl.ended

      const g0 = gainNodeRef.current
      const targetGain = calculateGain(volumeRef.current)

      if (!alreadyLoadedThis) {
        // Micro-fade-out current audio before swapping src to prevent a hard waveform cut (click/pop)
        if (!audioEl.paused && g0) {
          const now = ctx.currentTime
          g0.gain.cancelScheduledValues(now)
          g0.gain.setValueAtTime(g0.gain.value, now)
          g0.gain.linearRampToValueAtTime(0, now + 0.012)
          await new Promise((r) => setTimeout(r, 14))
          if (playRequestIdRef.current !== reqId) return
        }
        audioEl.pause()

        // Mute gain before starting the new track so it never pops at full volume on frame 1
        if (g0) {
          const now = ctx.currentTime
          g0.gain.cancelScheduledValues(now)
          g0.gain.setValueAtTime(0, now)
        }

        audioEl.src = streamUrl
        if (startTime > 0) {
          audioEl.currentTime = startTime
        }
      } else if (startTime > 0) {
        audioEl.currentTime = startTime
      }
      audioEl.playbackRate = playbackRate

      try {
        await audioEl.play()
        if (playRequestIdRef.current !== reqId) return
        setIsPlaying(true)
      } catch {
        if (playRequestIdRef.current !== reqId) return
        // Retry once after canplay if the stream wasn't ready yet on first click
        try {
          await new Promise<void>((resolve, reject) => {
            if (audioEl.readyState >= 2) {
              resolve()
              return
            }
            const timer = setTimeout(() => {
              cleanup()
              reject(new Error('Audio load timeout'))
            }, 3000)
            const onCanPlay = (): void => {
              cleanup()
              resolve()
            }
            const onErr = (): void => {
              cleanup()
              reject(new Error('Audio error'))
            }
            const cleanup = (): void => {
              clearTimeout(timer)
              audioEl.removeEventListener('canplay', onCanPlay)
              audioEl.removeEventListener('error', onErr)
            }
            audioEl.addEventListener('canplay', onCanPlay)
            audioEl.addEventListener('error', onErr)
          })
          if (playRequestIdRef.current !== reqId) return
          await audioEl.play()
          if (playRequestIdRef.current !== reqId) return
          setIsPlaying(true)
        } catch {
          // Autoplay or decode failure handled by audio error listener
        }
      } finally {
        if (playRequestIdRef.current === reqId) {
          setIsLoading(false)
        }
      }

      if (playRequestIdRef.current !== reqId) return

      // Smoothly ramp gain in: either the configured song transition or a 15ms anti-click micro-fade.
      if (g0 && ctx) {
        const t = transitionRef.current
        const fadeSec = t.enabled && t.durationSec > 0 ? Math.min(t.durationSec, 4) : 0.015
        const now = ctx.currentTime
        g0.gain.cancelScheduledValues(now)
        g0.gain.setValueAtTime(0, now)
        g0.gain.linearRampToValueAtTime(targetGain, now + fadeSec)
      }

      // Sync OS MediaSession metadata
      syncMediaSessionMetadata(track)
    },
    [initAudioGraph, playbackRate, syncMediaSessionMetadata]
  )

  const togglePlay = useCallback(async () => {
    initAudioGraph()
    const audioEl = audioElRef.current
    const ctx = audioCtxRef.current
    if (!audioEl || !ctx) return

    if (ctx.state === 'suspended') {
      await ctx.resume()
    }

    if (audioEl.paused) {
      audioEl.play().catch(() => {})
    } else {
      audioEl.pause()
    }
  }, [initAudioGraph])

  // Load a track's source and seek (without auto-playing). Used to restore
  // "current track" + resume position on startup without an autoplay gesture.
  const cue = useCallback(
    (track: Track, startTime = 0): Promise<void> => {
      initAudioGraph()
      const ctx = audioCtxRef.current
      const decks = decksRef.current
      if (!ctx || decks.length === 0) return Promise.resolve()

      // Cancel any in-flight crossfade and silence the standby deck cleanly on manual play
      if (fadeCleanupTimerRef.current) {
        clearTimeout(fadeCleanupTimerRef.current)
        fadeCleanupTimerRef.current = null
      }
      seamlessLockRef.current = false
      const activeDeck = decks[activeDeckIdxRef.current]
      const standbyDeck = decks[activeDeckIdxRef.current === 0 ? 1 : 0]
      const audioEl = activeDeck.audioEl
      audioElRef.current = audioEl
      if (standbyDeck && standbyDeck !== activeDeck) {
        standbyDeck.audioEl.pause()
        standbyDeck.deckGain.gain.cancelScheduledValues(ctx.currentTime)
        standbyDeck.deckGain.gain.setValueAtTime(0, ctx.currentTime)
      }
      activeDeck.deckGain.gain.cancelScheduledValues(ctx.currentTime)
      activeDeck.deckGain.gain.setValueAtTime(1, ctx.currentTime)

      // Ensure the graph uses the restored volume even if the graph was built
      // before React re-rendered with the loaded settings.
      const g0 = gainNodeRef.current
      if (g0 && ctx) {
        g0.gain.cancelScheduledValues(ctx.currentTime)
        g0.gain.setValueAtTime(calculateGain(volumeRef.current), ctx.currentTime)
      }
      if (audioEl) audioEl.volume = volumeRef.current

      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {})
      }

      setAudioError(null)
      const streamUrl = window.api?.getMediaUrl
        ? window.api.getMediaUrl(track.filepath)
        : track.filepath
      audioEl.src = streamUrl
      audioEl.playbackRate = playbackRate

      return new Promise<void>((resolve) => {
        const onMeta = () => {
          if (startTime > 0 && audioEl.duration && !isNaN(audioEl.duration)) {
            audioEl.currentTime = Math.min(startTime, audioEl.duration)
          }
          audioEl.pause()
          resolve()
        }
        if (audioEl.readyState >= 1) onMeta()
        else audioEl.addEventListener('loadedmetadata', onMeta, { once: true })
      })
    },
    [initAudioGraph, playbackRate]
  )

  const seek = useCallback((timeSecs: number) => {
    const audioEl = audioElRef.current
    if (!audioEl) return
    const target = Math.max(0, Math.min(audioEl.duration || 0, timeSecs))
    audioEl.currentTime = target
    setCurrentTime(target)
  }, [])

  const seekRelative = useCallback((deltaSecs: number) => {
    const audioEl = audioElRef.current
    if (!audioEl) return
    const target = Math.max(0, Math.min(audioEl.duration || 0, audioEl.currentTime + deltaSecs))
    audioEl.currentTime = target
    setCurrentTime(target)
  }, [])

  const handleVolumeChange = useCallback(
    (v: number) => {
      setVolume(v)
      volumeRef.current = v
      if (v > 0 && isMuted) setIsMuted(false)
      const actual = calculateGain(v)
      if (gainNodeRef.current && audioCtxRef.current) {
        gainNodeRef.current.gain.setValueAtTime(actual, audioCtxRef.current.currentTime)
      }
      if (audioElRef.current) audioElRef.current.volume = v
    },
    [isMuted]
  )

  const toggleMute = useCallback(() => {
    if (isMuted) {
      setIsMuted(false)
      handleVolumeChange(prevVolume > 0 ? prevVolume : 0.8)
    } else {
      setPrevVolume(volume)
      setIsMuted(true)
      handleVolumeChange(0)
    }
  }, [isMuted, prevVolume, volume, handleVolumeChange])

  const handlePlaybackRateChange = useCallback((rate: number) => {
    setPlaybackRate(rate)
    playbackRateRef.current = rate
    if (audioElRef.current) {
      audioElRef.current.playbackRate = rate
    }
  }, [])

  // Equalizer controls
  const setEQBandGain = useCallback((index: number, gain: number) => {
    setEqBands((prev) => {
      const next = [...prev]
      next[index] = { ...next[index], gain }
      return next
    })
    setCurrentEQPreset('custom')
    if (eqFiltersRef.current[index] && audioCtxRef.current) {
      eqFiltersRef.current[index].gain.setValueAtTime(gain, audioCtxRef.current.currentTime)
    }
  }, [])

  const setPreampGain = useCallback((preampDb: number) => {
    setEqPreamp(preampDb)
    setCurrentEQPreset('custom')
    if (preampNodeRef.current && audioCtxRef.current) {
      const linear = Math.pow(10, preampDb / 20)
      preampNodeRef.current.gain.setValueAtTime(linear, audioCtxRef.current.currentTime)
    }
  }, [])

  const applyEQPreset = useCallback((presetId: string) => {
    const preset = EQ_PRESETS.find((p) => p.id === presetId) || EQ_PRESETS[0]
    setCurrentEQPreset(preset.id)
    setEqPreamp(preset.preamp)

    if (preampNodeRef.current && audioCtxRef.current) {
      const linear = Math.pow(10, preset.preamp / 20)
      preampNodeRef.current.gain.setValueAtTime(linear, audioCtxRef.current.currentTime)
    }

    setEqBands((prev) =>
      prev.map((band, idx) => {
        const gain = preset.gains[idx] ?? 0
        if (eqFiltersRef.current[idx] && audioCtxRef.current) {
          eqFiltersRef.current[idx].gain.setValueAtTime(gain, audioCtxRef.current.currentTime)
        }
        return { ...band, gain }
      })
    )
  }, [])

  // Stereo balance control.
  const setBalance = useCallback((value: number) => {
    const val = Math.max(-1, Math.min(1, value))
    balanceRef.current = val
    setBalanceState(val)
    if (pannerNodeRef.current && audioCtxRef.current) {
      pannerNodeRef.current.pan.setTargetAtTime(val, audioCtxRef.current.currentTime, 0.02)
    }
  }, [])

  // Sleep Timer logic
  const startSleepTimer = useCallback(
    (minutes: number, mode: 'duration' | 'end_of_track' = 'duration', fadeVolume = true) => {
      if (sleepTimerIntervalRef.current) clearInterval(sleepTimerIntervalRef.current)

      if (mode === 'end_of_track') {
        setSleepTimer({
          active: true,
          remainingSeconds: 0,
          targetMinutes: 0,
          mode: 'end_of_track',
          fadeVolume
        })
        return
      }

      const totalSecs = minutes * 60
      setSleepTimer({
        active: true,
        remainingSeconds: totalSecs,
        targetMinutes: minutes,
        mode: 'duration',
        fadeVolume
      })

      sleepTimerIntervalRef.current = setInterval(() => {
        setSleepTimer((prev) => {
          if (!prev.active || prev.remainingSeconds <= 1) {
            if (sleepTimerIntervalRef.current) clearInterval(sleepTimerIntervalRef.current)
            if (audioElRef.current) audioElRef.current.pause()
            setIsPlaying(false)
            return { ...prev, active: false, remainingSeconds: 0 }
          }
          // Optional gradual fade in last 20 seconds
          if (
            prev.fadeVolume &&
            prev.remainingSeconds <= 20 &&
            gainNodeRef.current &&
            audioCtxRef.current
          ) {
            const fraction = prev.remainingSeconds / 20
            gainNodeRef.current.gain.setValueAtTime(
              calculateGain(volume * fraction),
              audioCtxRef.current.currentTime
            )
          }
          return { ...prev, remainingSeconds: prev.remainingSeconds - 1 }
        })
      }, 1000)
    },
    [volume]
  )

  const cancelSleepTimer = useCallback(() => {
    if (sleepTimerIntervalRef.current) clearInterval(sleepTimerIntervalRef.current)
    setSleepTimer((prev) => ({ ...prev, active: false, remainingSeconds: 0 }))
    if (gainNodeRef.current && audioCtxRef.current) {
      gainNodeRef.current.gain.setValueAtTime(
        calculateGain(volume),
        audioCtxRef.current.currentTime
      )
    }
  }, [volume])

  // Setup Hardware & OS MediaSession Actions
  useEffect(() => {
    if (!('mediaSession' in navigator)) return

    navigator.mediaSession.setActionHandler('play', () => togglePlay())
    navigator.mediaSession.setActionHandler('pause', () => togglePlay())
    navigator.mediaSession.setActionHandler('seekbackward', () => seekRelative(-10))
    navigator.mediaSession.setActionHandler('seekforward', () => seekRelative(10))
    if (onPrevTrack) navigator.mediaSession.setActionHandler('previoustrack', onPrevTrack)
    if (onNextTrack) navigator.mediaSession.setActionHandler('nexttrack', onNextTrack)
    navigator.mediaSession.setActionHandler('seekto', (details) => {
      if (typeof details.seekTime === 'number') seek(details.seekTime)
    })
  }, [togglePlay, seekRelative, seek, onPrevTrack, onNextTrack])

  // Sync UI currentTime when returning to foreground
  useEffect(() => {
    const onVisibilityChange = (): void => {
      if (!document.hidden && audioElRef.current) {
        setCurrentTime(audioElRef.current.currentTime)
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => document.removeEventListener('visibilitychange', onVisibilityChange)
  }, [])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (sleepTimerIntervalRef.current) clearInterval(sleepTimerIntervalRef.current)
      if (idleSuspendTimerRef.current) clearTimeout(idleSuspendTimerRef.current)
      if (fadeCleanupTimerRef.current) clearTimeout(fadeCleanupTimerRef.current)
      for (const d of decksRef.current) {
        d.audioEl.pause()
        d.audioEl.src = ''
      }
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close()
      }
    }
  }, [])

  return {
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    playbackRate,
    isLoading,
    audioError,
    playTrack,
    togglePlay,
    cue,
    seek,
    seekRelative,
    handleVolumeChange,
    toggleMute,
    handlePlaybackRateChange,
    analyserNode,
    eqBands,
    eqPreamp,
    currentEQPreset,
    balance,
    setEQBandGain,
    setPreampGain,
    setBalance,
    applyEQPreset,
    sleepTimer,
    startSleepTimer,
    cancelSleepTimer,
    setSongTransition,
    setGapless,
    preloadNextTrack
  }
}
