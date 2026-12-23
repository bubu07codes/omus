import type { Track } from '../types'

export interface PlayHistoryEntry {
  lastPlayed: number
  nightPlays: number
}

export type SmartPlaylistId = 'on-repeat' | 'recently-added' | 'forgotten-favorites' | 'late-night'

export interface SmartPlaylist {
  id: SmartPlaylistId
  name: string
  subtitle: string
  gradient: [string, string]
  tracks: Track[]
}

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000
const MAX_SMART_TRACKS = 30

export function buildSmartPlaylists(
  library: Track[],
  playCounts: Record<string, number>,
  recentlyPlayed: string[],
  playHistory: Record<string, PlayHistoryEntry>,
  now: number = Date.now()
): SmartPlaylist[] {
  const trackById = new Map(library.map((t) => [t.id, t]))

  // 1. On Repeat: playCount >= 2, sorted by playCount desc
  const onRepeat = library
    .filter((t) => (playCounts[t.id] || 0) >= 2)
    .sort((a, b) => (playCounts[b.id] || 0) - (playCounts[a.id] || 0))
    .slice(0, MAX_SMART_TRACKS)

  // 2. Recently Added: newest tracks by added_at desc, falling back to reverse library order
  const recentlyAdded = library
    .map((t, idx) => ({ track: t, idx, addedAt: typeof t.added_at === 'number' ? t.added_at : 0 }))
    .sort((a, b) => {
      if (b.addedAt !== a.addedAt) return b.addedAt - a.addedAt
      return b.idx - a.idx
    })
    .slice(0, MAX_SMART_TRACKS)
    .map((entry) => entry.track)

  // 3. Forgotten Favorites: playCount >= 3 and not in the last 15 recentlyPlayed (or > 7 days old)
  const recentSet = new Set(recentlyPlayed.slice(0, 15))
  const forgottenFavorites = library
    .filter((t) => {
      const count = playCounts[t.id] || 0
      if (count < 3) return false
      const last = playHistory[t.id]?.lastPlayed ?? 0
      const stale = last > 0 && now - last >= SEVEN_DAYS_MS
      return !recentSet.has(t.id) || stale
    })
    .sort((a, b) => (playCounts[b.id] || 0) - (playCounts[a.id] || 0))
    .slice(0, MAX_SMART_TRACKS)

  // 4. Late Night: tracks played between 21:00 and 04:59 local time
  const lateNight = Object.entries(playHistory)
    .filter(([id, entry]) => entry.nightPlays > 0 && trackById.has(id))
    .sort((a, b) => b[1].nightPlays - a[1].nightPlays)
    .slice(0, MAX_SMART_TRACKS)
    .map(([id]) => trackById.get(id)!)

  return [
    {
      id: 'on-repeat',
      name: 'On Repeat',
      subtitle: 'Tracks you play non-stop',
      gradient: ['#7c3aed', '#ec4899'],
      tracks: onRepeat
    },
    {
      id: 'recently-added',
      name: 'Recently Added',
      subtitle: 'Fresh arrivals in your library',
      gradient: ['#0284c7', '#2dd4bf'],
      tracks: recentlyAdded
    },
    {
      id: 'forgotten-favorites',
      name: 'Forgotten Favorites',
      subtitle: 'Loved before, ready for a comeback',
      gradient: ['#d97706', '#ef4444'],
      tracks: forgottenFavorites
    },
    {
      id: 'late-night',
      name: 'Late Night',
      subtitle: 'Your after-hours soundtrack',
      gradient: ['#312e81', '#6366f1'],
      tracks: lateNight
    }
  ]
}

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((tok) => tok.length >= 3)
  )
}

export function pickSimilarTracks(
  seedTrack: Track,
  library: Track[],
  excludeIds: Set<string>,
  playCounts: Record<string, number>,
  count = 8,
  randomFn: () => number = Math.random
): Track[] {
  const seedArtist = (seedTrack.artist || '').trim().toLowerCase()
  const seedAlbum = (seedTrack.album || '').trim().toLowerCase()
  const seedTokens = tokenize(`${seedTrack.title} ${seedTrack.artist} ${seedTrack.album}`)

  const candidates = library.filter((t) => t.id !== seedTrack.id && !excludeIds.has(t.id))
  if (candidates.length === 0) return []

  const scored = candidates.map((candidate) => {
    let score = randomFn() * 1.5
    const candArtist = (candidate.artist || '').trim().toLowerCase()
    const candAlbum = (candidate.album || '').trim().toLowerCase()

    if (seedArtist && candArtist && candArtist === seedArtist) score += 4
    if (seedAlbum && candAlbum && candAlbum === seedAlbum) score += 2

    if (seedTokens.size > 0) {
      const candTokens = tokenize(`${candidate.title} ${candidate.artist} ${candidate.album}`)
      let overlap = 0
      for (const tok of candTokens) {
        if (seedTokens.has(tok)) overlap++
      }
      if (overlap > 0) score += Math.min(3, overlap * 1.5)
    }

    const plays = playCounts[candidate.id] || 0
    if (plays > 0) score += Math.min(1.5, Math.log2(plays + 1) * 0.4)

    return { track: candidate, score }
  })

  scored.sort((a, b) => b.score - a.score)
  return scored.slice(0, count).map((item) => item.track)
}
