import { describe, expect, it } from 'vitest'
import type { DiscoverItem, Track } from '../../src/renderer/src/types'
import {
  buildLibraryIndex,
  extractYouTubePlaylistId,
  matchEntryToLibrary,
  normalizeTrackText,
  parsePlaylistCsv,
  parsePlaylistText,
  pickBestDiscoverMatch
} from '../../src/renderer/src/utils/playlistImport'

const makeTrack = (overrides: Partial<Track>): Track => ({
  id: '/music/test.mp3',
  filepath: '/music/test.mp3',
  title: 'Test Track',
  artist: 'Test Artist',
  album: 'Test Album',
  duration: 200,
  cover: '',
  lyrics: '',
  added_at: 1,
  ...overrides
})

const makeDiscover = (overrides: Partial<DiscoverItem>): DiscoverItem => ({
  id: 'yt_1',
  source: 'youtube',
  title: 'Test Track',
  artist: 'Test Artist',
  album: '',
  duration: 200,
  artworkUrl: '',
  ...overrides
})

describe('normalizeTrackText', () => {
  it('strips accents, noise tags, and punctuation cleanly', () => {
    expect(normalizeTrackText('Café del Mar (feat. Someone) [Official Video]')).toBe('cafe del mar')
    expect(normalizeTrackText('Blinding Lights - Remastered 2020 (Official Audio)')).toBe(
      'blinding lights remastered 2020'
    )
    expect(normalizeTrackText('Night, Blooming Jasmine (Lyrics)')).toBe('night blooming jasmine')
  })
})

describe('parsePlaylistCsv', () => {
  it('parses Exportify / Spotify CSV with BOM, quoted commas, multi-artists, and ms durations', () => {
    const csv =
      '\uFEFFTrack URI,Track Name,Album Name,Artist Name(s),Duration (ms)\r\n' +
      'spotify:track:1,"Hello, World",Test Album,"Artist A; Artist B",214560\r\n' +
      'spotify:track:2,"Hello, World",Test Album,"Artist A; Artist B",214560\r\n' +
      'spotify:track:3,"Quoted ""Echo"" Song",Night Album,Solo Artist,180000\r\n'

    const parsed = parsePlaylistCsv(csv, 'Late_Night_Vibes.csv')
    expect(parsed.name).toBe('Late Night Vibes')
    expect(parsed.entries).toHaveLength(2)
    expect(parsed.entries[0]).toMatchObject({
      title: 'Hello, World',
      artist: 'Artist A, Artist B',
      album: 'Test Album',
      durationSec: 215
    })
    expect(parsed.entries[1]).toMatchObject({
      title: 'Quoted "Echo" Song',
      artist: 'Solo Artist',
      durationSec: 180
    })
  })

  it('parses generic CSV with m:ss durations', () => {
    const csv = 'Title,Artist,Duration\nSpiral Song,overtonight,1:51\nRed Eyes,overtonight,2:32\n'
    const parsed = parsePlaylistCsv(csv, 'indie.csv')
    expect(parsed.name).toBe('indie')
    expect(parsed.entries).toHaveLength(2)
    expect(parsed.entries[0].durationSec).toBe(111)
    expect(parsed.entries[1].durationSec).toBe(152)
  })
})

describe('parsePlaylistText', () => {
  it('parses numbered Artist - Title, Title by Artist, and plain titles while deduping', () => {
    const raw = [
      '# My list',
      '1. overtonight - spiral song',
      '2) Red Eyes by overtonight',
      'overtonight – spiral song',
      'Night Blooming Jasmine'
    ].join('\n')

    const entries = parsePlaylistText(raw)
    expect(entries).toHaveLength(3)
    expect(entries[0]).toMatchObject({ artist: 'overtonight', title: 'spiral song' })
    expect(entries[1]).toMatchObject({ title: 'Red Eyes', artist: 'overtonight' })
    expect(entries[2]).toMatchObject({ title: 'Night Blooming Jasmine', artist: '' })
  })
})

describe('extractYouTubePlaylistId', () => {
  it('extracts playlist IDs from youtube URLs and raw IDs', () => {
    expect(
      extractYouTubePlaylistId(
        'https://www.youtube.com/playlist?list=PLFgquLnL59alCl_2TQvOiD5Vgm1hCaGSI'
      )
    ).toBe('PLFgquLnL59alCl_2TQvOiD5Vgm1hCaGSI')
    expect(
      extractYouTubePlaylistId('https://music.youtube.com/watch?v=abc123&list=OLAK5uy_n1234567890')
    ).toBe('OLAK5uy_n1234567890')
    expect(extractYouTubePlaylistId('PL1234567890abcdef')).toBe('PL1234567890abcdef')
    expect(extractYouTubePlaylistId('https://open.spotify.com/playlist/123')).toBeNull()
  })
})

describe('matchEntryToLibrary', () => {
  const library: Track[] = [
    makeTrack({ id: '1', title: 'spiral song', artist: 'overtonight', duration: 111 }),
    makeTrack({
      id: '2',
      title: 'Midnight Echo (feat. Luna)',
      artist: 'Kaysnoto',
      duration: 215
    }),
    makeTrack({ id: '3', title: 'Same Title', artist: 'Other Artist', duration: 240 })
  ]
  const index = buildLibraryIndex(library)

  it('finds exact, strong, review, and missing matches accurately', () => {
    const exact = matchEntryToLibrary(
      { key: 'a', title: 'Spiral Song [Official Video]', artist: 'overtonight', durationSec: 112 },
      index
    )
    expect(exact.confidence).toBe('exact')
    expect(exact.track?.id).toBe('1')

    const multiArtist = matchEntryToLibrary(
      { key: 'b', title: 'Midnight Echo', artist: 'Kaysnoto, Luna' },
      index
    )
    expect(multiArtist.confidence).toBe('exact')
    expect(multiArtist.track?.id).toBe('2')

    const review = matchEntryToLibrary(
      { key: 'c', title: 'Same Title', artist: 'Someone Else', durationSec: 140 },
      index
    )
    expect(review.confidence).toBe('review')
    expect(review.track?.id).toBe('3')

    const missing = matchEntryToLibrary(
      { key: 'd', title: 'Brand New Song', artist: 'Unknown' },
      index
    )
    expect(missing.confidence).toBe('none')
    expect(missing.track).toBeNull()
  })
})

describe('pickBestDiscoverMatch', () => {
  it('prefers matching artist and duration over full-album uploads', () => {
    const candidates: DiscoverItem[] = [
      makeDiscover({
        id: 'full_album',
        title: 'Spiral Song (Full Album 1 Hour Mix)',
        artist: 'Random Uploader',
        duration: 3600
      }),
      makeDiscover({
        id: 'real',
        title: 'spiral song (Official Audio)',
        artist: 'overtonight',
        duration: 112
      })
    ]

    const chosen = pickBestDiscoverMatch(
      { key: 'x', title: 'spiral song', artist: 'overtonight', durationSec: 111 },
      candidates
    )
    expect(chosen?.id).toBe('real')
  })
})
