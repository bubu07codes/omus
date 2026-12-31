import type { DiscoverItem, Track } from '../types'

export interface ImportedEntry {
  key: string
  title: string
  artist: string
  album?: string
  durationSec?: number
  rawLine?: string
  discoverItem?: DiscoverItem
}

export type MatchConfidence = 'exact' | 'strong' | 'review' | 'none'

export interface LibraryMatchResult {
  track: Track | null
  confidence: MatchConfidence
  score: number
}

interface IndexedLibraryTrack {
  track: Track
  normTitle: string
  normArtist: string
  artistTokens: string[]
  titleTokens: Set<string>
}

export interface LibraryMatchIndex {
  byTitle: Map<string, IndexedLibraryTrack[]>
  all: IndexedLibraryTrack[]
}

const NOISE_BRACKET_RE =
  /\s*[([]\s*(?:feat\.?|ft\.?|featuring|with\s+[^)\]]+|official(?:\s+(?:music|lyric|audio))?(?:\s+video|\s+audio)?|lyric(?:\s+video)?|lyrics?|remaster(?:ed)?(?:\s+\d{4})?|deluxe(?:\s+edition)?|radio\s+edit|audio(?:\s+only)?|hd|hq|4k|explicit|clean|version|bonus\s+track)\b[^)\]]*[)\]]/gi

const TRAILING_FEAT_RE = /\s+(?:feat\.?|ft\.?|featuring)\s+.+$/i

export function normalizeTrackText(value: string): string {
  if (!value) return ''
  let s = value.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  s = s.replace(NOISE_BRACKET_RE, ' ')
  s = s.replace(TRAILING_FEAT_RE, ' ')
  s = s.toLowerCase()
  s = s.replace(/&/g, ' and ')
  s = s.replace(/['’`]/g, '')
  s = s.replace(/[^a-z0-9]+/g, ' ')
  return s.trim().replace(/\s+/g, ' ')
}

export function splitArtists(artist: string): string[] {
  if (!artist) return []
  const parts = artist
    .split(/\s*(?:;|,|\/|&|\bfeat\.?\b|\bft\.?\b|\bx\b)\s*/i)
    .map((part) => normalizeTrackText(part))
    .filter(Boolean)
  return Array.from(new Set(parts))
}

export function parseDurationToSeconds(raw: string): number | undefined {
  const trimmed = raw.trim()
  if (!trimmed) return undefined

  if (trimmed.includes(':')) {
    const parts = trimmed.split(':').map((p) => Number(p.trim()))
    if (parts.some((n) => !Number.isFinite(n) || n < 0)) return undefined
    if (parts.length === 2) return Math.round(parts[0] * 60 + parts[1])
    if (parts.length === 3) return Math.round(parts[0] * 3600 + parts[1] * 60 + parts[2])
    return undefined
  }

  const num = Number(trimmed)
  if (!Number.isFinite(num) || num <= 0) return undefined
  // Exportify / Spotify / Soundiiz export durations in milliseconds (e.g. 214560).
  return num > 3600 ? Math.round(num / 1000) : Math.round(num)
}

export function parseCsvRows(text: string): string[][] {
  const cleaned = text.replace(/^\uFEFF/, '')
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i]
    if (inQuotes) {
      if (ch === '"') {
        if (cleaned[i + 1] === '"') {
          field += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        field += ch
      }
      continue
    }

    if (ch === '"') {
      inQuotes = true
    } else if (ch === ',') {
      row.push(field)
      field = ''
    } else if (ch === '\r') {
      if (cleaned[i + 1] === '\n') i++
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else if (ch === '\n') {
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else {
      field += ch
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field)
    rows.push(row)
  }

  return rows.filter((r) => r.some((cell) => cell.trim() !== ''))
}

function findHeaderIndex(headers: string[], candidates: string[]): number {
  const normalized = headers.map((h) => h.trim().toLowerCase().replace(/\s+/g, ' '))
  for (const candidate of candidates) {
    const exact = normalized.indexOf(candidate)
    if (exact !== -1) return exact
  }
  for (const candidate of candidates) {
    const partial = normalized.findIndex((h) => h.includes(candidate))
    if (partial !== -1) return partial
  }
  return -1
}

function makeEntryKey(title: string, artist: string, index: number): string {
  const nt = normalizeTrackText(title)
  const na = normalizeTrackText(artist)
  return `${nt}|${na}|${index}`
}

function dedupeEntries(entries: ImportedEntry[]): ImportedEntry[] {
  const seen = new Set<string>()
  const out: ImportedEntry[] = []
  for (const entry of entries) {
    const dedupeKey = `${normalizeTrackText(entry.title)}::${normalizeTrackText(entry.artist)}`
    if (!normalizeTrackText(entry.title) || seen.has(dedupeKey)) continue
    seen.add(dedupeKey)
    out.push(entry)
  }
  return out
}

export function cleanPlaylistNameFromFilename(filename?: string): string {
  if (!filename) return 'Imported Playlist'
  const base = filename
    .replace(/\.[^.]+$/, '')
    .replace(/[_]+/g, ' ')
    .trim()
  return base || 'Imported Playlist'
}

export function parsePlaylistCsv(
  csvText: string,
  filename?: string
): { name: string; entries: ImportedEntry[] } {
  const name = cleanPlaylistNameFromFilename(filename)
  const rows = parseCsvRows(csvText)
  if (rows.length < 2) {
    return { name, entries: [] }
  }

  const headers = rows[0]
  const titleIdx = findHeaderIndex(headers, [
    'track name',
    'song name',
    'title',
    'song',
    'name',
    'track'
  ])
  const artistIdx = findHeaderIndex(headers, [
    'artist name(s)',
    'artist name',
    'artists',
    'artist',
    'album artist name(s)',
    'album artist'
  ])
  const albumIdx = findHeaderIndex(headers, ['album name', 'album'])
  const durationIdx = findHeaderIndex(headers, [
    'duration (ms)',
    'track duration (ms)',
    'duration_ms',
    'duration',
    'length',
    'time'
  ])

  if (titleIdx === -1) {
    return { name, entries: [] }
  }

  const entries: ImportedEntry[] = []
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i]
    const rawTitle = (row[titleIdx] ?? '').trim()
    if (!rawTitle) continue
    const rawArtist = artistIdx !== -1 ? (row[artistIdx] ?? '').trim() : ''
    // Spotify/Exportify uses ';' for multiple artists; keep first cleanly readable.
    const cleanArtist = rawArtist.replace(/\s*;\s*/g, ', ')
    const album = albumIdx !== -1 ? (row[albumIdx] ?? '').trim() || undefined : undefined
    const durationSec =
      durationIdx !== -1 ? parseDurationToSeconds(row[durationIdx] ?? '') : undefined

    entries.push({
      key: makeEntryKey(rawTitle, cleanArtist, entries.length),
      title: rawTitle,
      artist: cleanArtist,
      album,
      durationSec
    })
  }

  return { name, entries: dedupeEntries(entries) }
}

export function parsePlaylistText(text: string): ImportedEntry[] {
  const lines = text.split(/\r?\n/)
  const entries: ImportedEntry[] = []

  for (const rawLine of lines) {
    const trimmed = rawLine.trim()
    if (!trimmed || trimmed.startsWith('#')) continue

    // Strip leading track numbers such as "1. ", "01 - ", "1) ".
    const stripped = trimmed.replace(/^\d{1,4}\s*(?:[.)]|-)\s+/, '').trim()
    if (!stripped) continue

    let title = stripped
    let artist = ''

    const dashMatch = stripped.match(/^(.+?)\s+(?:-|—|–)\s+(.+)$/)
    if (dashMatch) {
      artist = dashMatch[1].trim()
      title = dashMatch[2].trim()
    } else {
      const byMatch = stripped.match(/^(.+?)\s+by\s+(.+)$/i)
      if (byMatch) {
        title = byMatch[1].trim()
        artist = byMatch[2].trim()
      }
    }

    if (!title) continue
    entries.push({
      key: makeEntryKey(title, artist, entries.length),
      title,
      artist,
      rawLine: trimmed
    })
  }

  return dedupeEntries(entries)
}

export function extractYouTubePlaylistId(input: string): string | null {
  const trimmed = input.trim()
  if (!trimmed) return null

  if (/^(?:PL|OLAK5uy_|RD|UU|LL)[A-Za-z0-9_-]{8,}$/.test(trimmed)) {
    return trimmed
  }

  try {
    const url = new URL(trimmed)
    const host = url.hostname.toLowerCase()
    const isYt =
      host === 'youtube.com' ||
      host.endsWith('.youtube.com') ||
      host === 'youtu.be' ||
      host.endsWith('.youtu.be')
    if (!isYt) return null
    const listId = url.searchParams.get('list')?.trim()
    if (listId && /^[A-Za-z0-9_-]{6,}$/.test(listId)) {
      return listId
    }
  } catch {
    return null
  }

  return null
}

function tokenSet(normText: string): Set<string> {
  return new Set(normText.split(' ').filter(Boolean))
}

function tokenOverlapRatio(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0
  let common = 0
  for (const tok of a) {
    if (b.has(tok)) common++
  }
  return common / Math.max(a.size, b.size)
}

function artistsMatch(
  entryArtists: string[],
  trackArtists: string[],
  entryNorm: string,
  trackNorm: string
): boolean {
  if (!entryNorm || !trackNorm) return false
  if (entryNorm === trackNorm) return true
  if (entryNorm.includes(trackNorm) || trackNorm.includes(entryNorm)) return true
  for (const ea of entryArtists) {
    for (const ta of trackArtists) {
      if (ea === ta || ea.includes(ta) || ta.includes(ea)) return true
    }
  }
  return false
}

export function buildLibraryIndex(library: Track[]): LibraryMatchIndex {
  const byTitle = new Map<string, IndexedLibraryTrack[]>()
  const all: IndexedLibraryTrack[] = []

  for (const track of library) {
    const normTitle = normalizeTrackText(track.title || '')
    const normArtist = normalizeTrackText(track.artist || '')
    const entry: IndexedLibraryTrack = {
      track,
      normTitle,
      normArtist,
      artistTokens: splitArtists(track.artist || ''),
      titleTokens: tokenSet(normTitle)
    }
    all.push(entry)
    if (normTitle) {
      const bucket = byTitle.get(normTitle)
      if (bucket) bucket.push(entry)
      else byTitle.set(normTitle, [entry])
    }
  }

  return { byTitle, all }
}

export function matchEntryToLibrary(
  entry: ImportedEntry,
  index: LibraryMatchIndex
): LibraryMatchResult {
  const normTitle = normalizeTrackText(entry.title)
  if (!normTitle) return { track: null, confidence: 'none', score: 0 }

  const normArtist = normalizeTrackText(entry.artist)
  const entryArtists = splitArtists(entry.artist)
  const entryTokens = tokenSet(normTitle)

  const exactBucket = index.byTitle.get(normTitle)
  if (exactBucket && exactBucket.length > 0) {
    let best: LibraryMatchResult = { track: null, confidence: 'none', score: 0 }
    for (const cand of exactBucket) {
      const artistHit = artistsMatch(entryArtists, cand.artistTokens, normArtist, cand.normArtist)
      const durDiff =
        entry.durationSec && cand.track.duration
          ? Math.abs(entry.durationSec - cand.track.duration)
          : null

      if (artistHit) {
        const bonus = durDiff !== null && durDiff <= 4 ? 0.05 : 0
        return { track: cand.track, confidence: 'exact', score: 1 + bonus }
      }
      if (!normArtist) {
        const candidateScore = 0.85
        if (candidateScore > best.score) {
          best = { track: cand.track, confidence: 'strong', score: candidateScore }
        }
        continue
      }
      if (durDiff !== null && durDiff <= 4) {
        const candidateScore = 0.85
        if (candidateScore > best.score) {
          best = { track: cand.track, confidence: 'strong', score: candidateScore }
        }
        continue
      }
      if (0.55 > best.score) {
        best = { track: cand.track, confidence: 'review', score: 0.55 }
      }
    }
    if (best.track) return best
  }

  // Fallback fuzzy pass across library for slight punctuation/subtitle variations.
  let bestFuzzy: LibraryMatchResult = { track: null, confidence: 'none', score: 0 }
  for (const cand of index.all) {
    if (!cand.normTitle) continue
    const artistHit = artistsMatch(entryArtists, cand.artistTokens, normArtist, cand.normArtist)
    if (!artistHit && normArtist) continue

    const overlap = tokenOverlapRatio(entryTokens, cand.titleTokens)
    const contained =
      (entryTokens.size >= 2 && cand.normTitle.includes(normTitle)) ||
      (cand.titleTokens.size >= 2 && normTitle.includes(cand.normTitle))

    if ((overlap >= 0.8 || contained) && artistHit) {
      const score = 0.8 + overlap * 0.1
      if (score > bestFuzzy.score) {
        bestFuzzy = { track: cand.track, confidence: 'strong', score }
      }
    }
  }

  return bestFuzzy
}

export function pickBestDiscoverMatch(
  entry: ImportedEntry,
  candidates: DiscoverItem[]
): DiscoverItem | null {
  if (candidates.length === 0) return null

  const normTitle = normalizeTrackText(entry.title)
  const entryTitleTokens = tokenSet(normTitle)
  const normArtist = normalizeTrackText(entry.artist)
  const entryArtists = splitArtists(entry.artist)

  let bestItem: DiscoverItem | null = null
  let bestScore = -Infinity

  for (let i = 0; i < candidates.length; i++) {
    const item = candidates[i]
    const candTitleNorm = normalizeTrackText(item.title)
    const candArtistNorm = normalizeTrackText(item.artist)
    const combinedNorm = `${candArtistNorm} ${candTitleNorm}`.trim()
    const candTitleTokens = tokenSet(candTitleNorm)

    let score = 0
    if (candTitleNorm === normTitle) score += 50
    else if (candTitleNorm.includes(normTitle) || normTitle.includes(candTitleNorm)) score += 32
    else score += tokenOverlapRatio(entryTitleTokens, candTitleTokens) * 28

    if (normArtist) {
      const candArtists = splitArtists(item.artist)
      if (artistsMatch(entryArtists, candArtists, normArtist, candArtistNorm)) {
        score += 30
      } else if (
        combinedNorm.includes(normArtist) ||
        entryArtists.some((a) => combinedNorm.includes(a))
      ) {
        score += 20
      }
    }

    if (entry.durationSec && item.duration > 0) {
      const diff = Math.abs(entry.durationSec - item.duration)
      if (diff <= 5) score += 18
      else if (diff <= 12) score += 8
      else if (item.duration > entry.durationSec * 2.2) score -= 25
    } else if (item.duration > 900) {
      // Avoid picking full albums / 1-hour mixes for normal tracks.
      score -= 20
    }

    // Slight tie-breaker favoring top search rank.
    score -= i * 0.5

    if (score > bestScore) {
      bestScore = score
      bestItem = item
    }
  }

  return bestItem
}
