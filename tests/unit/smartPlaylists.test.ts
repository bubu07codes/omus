import { describe, expect, it } from 'vitest'
import {
  buildSmartPlaylists,
  pickSimilarTracks,
  type PlayHistoryEntry
} from '../../src/renderer/src/utils/smartPlaylists'
import type { Track } from '../../src/renderer/src/types'

function makeTrack(overrides: Partial<Track> & { id: string }): Track {
  return {
    filepath: `C:/music/${overrides.id}.mp3`,
    title: `Track ${overrides.id}`,
    artist: 'Artist A',
    album: 'Album A',
    duration: 180,
    cover: '',
    lyrics: '',
    ...overrides
  }
}

describe('buildSmartPlaylists', () => {
  it('builds On Repeat, Recently Added, Forgotten Favorites, and Late Night accurately', () => {
    const now = 1_700_000_000_000
    const lib: Track[] = [
      makeTrack({ id: 't1', added_at: 100 }),
      makeTrack({ id: 't2', added_at: 300 }),
      makeTrack({ id: 't3', added_at: 200 }),
      makeTrack({ id: 't4', added_at: 50 })
    ]
    const playCounts: Record<string, number> = {
      t1: 8,
      t2: 1,
      t3: 5,
      t4: 10
    }
    // t1 is recent, t4 was removed from recent / stale
    const recentlyPlayed = ['t1', 't2']
    const playHistory: Record<string, PlayHistoryEntry> = {
      t1: { lastPlayed: now - 1000, nightPlays: 1 },
      t3: { lastPlayed: now - 10 * 24 * 60 * 60 * 1000, nightPlays: 4 },
      t4: { lastPlayed: now - 12 * 24 * 60 * 60 * 1000, nightPlays: 0 }
    }

    const pls = buildSmartPlaylists(lib, playCounts, recentlyPlayed, playHistory, now)
    expect(pls.map((p) => p.id)).toEqual([
      'on-repeat',
      'recently-added',
      'forgotten-favorites',
      'late-night'
    ])

    const onRepeat = pls.find((p) => p.id === 'on-repeat')!
    expect(onRepeat.tracks.map((t) => t.id)).toEqual(['t4', 't1', 't3'])

    const recentAdded = pls.find((p) => p.id === 'recently-added')!
    expect(recentAdded.tracks.map((t) => t.id)).toEqual(['t2', 't3', 't1', 't4'])

    const forgotten = pls.find((p) => p.id === 'forgotten-favorites')!
    expect(forgotten.tracks.map((t) => t.id)).toEqual(['t4', 't3'])

    const lateNight = pls.find((p) => p.id === 'late-night')!
    expect(lateNight.tracks.map((t) => t.id)).toEqual(['t3', 't1'])
  })
})

describe('pickSimilarTracks', () => {
  it('prioritizes same artist and album while excluding already queued ids', () => {
    const seed = makeTrack({
      id: 'seed',
      artist: 'Daft Punk',
      album: 'Discovery',
      title: 'One More Time'
    })
    const lib: Track[] = [
      seed,
      makeTrack({
        id: 'same-both',
        artist: 'Daft Punk',
        album: 'Discovery',
        title: 'Digital Love'
      }),
      makeTrack({
        id: 'same-artist',
        artist: 'Daft Punk',
        album: 'Homework',
        title: 'Around the World'
      }),
      makeTrack({ id: 'different', artist: 'Mozart', album: 'Requiem', title: 'Lacrimosa' })
    ]
    const picked = pickSimilarTracks(seed, lib, new Set(['seed']), { 'same-both': 2 }, 3, () => 0)
    expect(picked[0].id).toBe('same-both')
    expect(picked[1].id).toBe('same-artist')
    expect(picked[2].id).toBe('different')
  })
})
