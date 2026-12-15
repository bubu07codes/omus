import { describe, expect, it } from 'vitest'
import {
  sanitizeFilename,
  mapAudiusTrack,
  mapArchiveDoc,
  mapYtDlpEntry,
  mapYtDlpPlaylist,
  scoreYouTubeTrack
} from '../../src/main/discover'

describe('discover helpers', () => {
  it('sanitizes illegal filename characters and collapses whitespace', () => {
    expect(sanitizeFilename('Artist: "Song" <2026>? / Mix*')).toBe('Artist Song 2026 Mix')
    expect(sanitizeFilename('   ')).toBe('track')
    expect(sanitizeFilename('a'.repeat(160)).length).toBe(120)
  })

  it('maps Audius tracks and picks best artwork URL', () => {
    const item = mapAudiusTrack({
      id: 'abc123',
      title: 'Night Drive',
      duration: 215,
      genre: 'Electronic',
      user: { name: 'Synth Artist' },
      artwork: {
        '150x150': 'https://example.com/150.jpg',
        '480x480': 'https://example.com/480.jpg'
      }
    })
    expect(item).toEqual({
      id: 'abc123',
      source: 'audius',
      title: 'Night Drive',
      artist: 'Synth Artist',
      album: '',
      duration: 215,
      genre: 'Electronic',
      artworkUrl: 'https://example.com/480.jpg'
    })
    expect(mapAudiusTrack({ id: '', title: 'No ID' })).toBeNull()
  })

  it('maps Internet Archive docs with creator string or array', () => {
    const item = mapArchiveDoc({
      identifier: 'live-piano-01',
      title: 'Piano Session',
      creator: ['Alice', 'Bob']
    })
    expect(item).toEqual({
      id: 'live-piano-01',
      source: 'archive',
      title: 'Piano Session',
      artist: 'Alice',
      album: '',
      duration: 0,
      genre: 'Archive',
      artworkUrl: 'https://archive.org/services/img/live-piano-01'
    })
    expect(mapArchiveDoc({ identifier: 'x' })).toBeNull()
  })

  it('maps YouTube yt-dlp entries and extracts clean title & artist', () => {
    const item = mapYtDlpEntry({
      id: 'dQw4w9WgXcQ',
      title: 'Rick Astley - Never Gonna Give You Up (Official Music Video) [4K]',
      channel: 'RandomUploaderVEVO',
      duration: 213
    })
    expect(item).toEqual({
      id: 'dQw4w9WgXcQ',
      source: 'youtube',
      kind: 'track',
      title: 'Never Gonna Give You Up',
      artist: 'Rick Astley',
      album: '',
      duration: 213,
      genre: 'YouTube',
      artworkUrl: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg'
    })
  })

  it('scores official - Topic tracks higher than slowed/reverb reuploads', () => {
    const official = scoreYouTubeTrack({
      title: 'Get Lucky',
      channel: 'Daft Punk - Topic',
      duration: 248,
      view_count: 5_000_000
    })
    const reupload = scoreYouTubeTrack({
      title: 'Get Lucky (Slowed + Reverb) 1 hour loop',
      channel: 'RandomEdits99',
      duration: 3600,
      view_count: 50_000
    })
    expect(official).toBeGreaterThan(reupload)
  })

  it('maps YouTube playlist entries cleanly', () => {
    const pl = mapYtDlpPlaylist({
      id: 'PL12345',
      title: 'Random Access Memories',
      channel: 'Daft Punk - Topic',
      playlist_count: 13,
      thumbnail: 'https://example.com/pl.jpg'
    })
    expect(pl).toEqual({
      id: 'PL12345',
      source: 'youtube',
      kind: 'playlist',
      title: 'Random Access Memories',
      artist: 'Daft Punk',
      album: '',
      duration: 0,
      trackCount: 13,
      genre: 'Playlist',
      artworkUrl: 'https://example.com/pl.jpg'
    })
  })
})
