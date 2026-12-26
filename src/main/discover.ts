import path from 'path'
import fs from 'fs/promises'
import { createWriteStream } from 'fs'
import { createHash } from 'crypto'
import { execFile, spawn } from 'child_process'
import { promisify } from 'util'

const execFileAsync = promisify(execFile)

export interface DiscoverItem {
  id: string
  source: 'youtube' | 'audius' | 'archive'
  kind?: 'track' | 'playlist'
  title: string
  artist: string
  album: string
  duration: number
  trackCount?: number
  genre?: string
  artworkUrl: string
  downloadUrl?: string
  canPreview?: boolean
}

export interface LrclibCandidate {
  id?: number
  trackName?: string
  artistName?: string
  albumName?: string
  duration?: number
  syncedLyrics?: string
  plainLyrics?: string
}

const USER_AGENT = 'omus/2.0.0 (https://github.com/bubu07codes/omus)'
const LRCLIB_HEADERS = {
  'User-Agent': USER_AGENT,
  'Lrclib-Client': 'omus v2.0.0 (https://github.com/bubu07codes/omus)'
}

const COVER_EXT_BY_MIME: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/avif': '.avif'
}

const SUPPORTED_ARCHIVE_EXTS = ['.mp3', '.flac', '.m4a', '.ogg', '.wav']

const TITLE_NOISE_RE =
  /\s*[([](?:official|lyric|lyrics|audio|video|music\s*video|visualizer|hd|4k|8k|hq|mv|remaster(?:ed)?|explicit|clean|live|acoustic|slowed|reverb|bass\s*boosted|feat\.?|ft\.?|prod\.?|with\s+lyrics|full\s+song|full\s+album|out\s+now)[^\])]*[\])]/gi

const ARTIST_NOISE_RE = /(?:\s*-\s*Topic|\s+VEVO|\s+Official)$/i

/**
 * Cleans messy titles like `"Artist - Song (Official Video) [4K]"`
 * into `{ title, artist, fallbackTitle }` for display and lyrics matching.
 */
export function cleanTrackMetadata(
  rawTitle: string,
  rawArtist: string
): { title: string; artist: string; fallbackTitle: string } {
  const cleanedTitle = rawTitle.replace(TITLE_NOISE_RE, '').replace(/\s+/g, ' ').trim()
  const cleanedArtist = rawArtist.replace(ARTIST_NOISE_RE, '').replace(/\s+/g, ' ').trim()

  const sepMatch = /^(.+?)\s+(?:-|\u2013|\u2014|\|)\s+(.+)$/.exec(cleanedTitle)
  if (sepMatch) {
    const left = sepMatch[1].replace(ARTIST_NOISE_RE, '').trim()
    const right = sepMatch[2].replace(TITLE_NOISE_RE, '').replace(/\s+/g, ' ').trim()
    if (left && right) {
      return {
        title: right,
        artist: left,
        fallbackTitle: cleanedTitle
      }
    }
  }

  return {
    title: cleanedTitle || rawTitle.trim(),
    artist: cleanedArtist,
    fallbackTitle: cleanedTitle || rawTitle.trim()
  }
}

function tokenizeForMatch(text: string): string[] {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
}

function tokenSimilarity(a: string, b: string): number {
  const tokA = tokenizeForMatch(a)
  const tokB = tokenizeForMatch(b)
  if (tokA.length === 0 || tokB.length === 0) return 0

  const setA = new Set(tokA)
  const setB = new Set(tokB)
  let shared = 0
  for (const t of setA) {
    if (setB.has(t)) shared++
  }
  if (shared === 0) return 0

  const union = new Set([...setA, ...setB]).size
  const jaccard = shared / union
  const normA = tokA.join(' ')
  const normB = tokB.join(' ')
  const containsBonus = normA.includes(normB) || normB.includes(normA) ? 0.15 : 0
  return Math.min(1, jaccard + containsBonus)
}

/**
 * Ranks LRCLIB candidates by title similarity, artist similarity, duration
 * proximity, and synced-lyrics availability. Returns null if nothing fits.
 */
export function pickBestLrclibMatch(
  candidates: LrclibCandidate[],
  targetTitle: string,
  targetArtist: string,
  targetDuration = 0
): LrclibCandidate | null {
  let best: LrclibCandidate | null = null
  let bestScore = 0

  for (const cand of candidates) {
    if (!cand.syncedLyrics && !cand.plainLyrics) continue
    const rawCandTitle = cand.trackName || ''
    const strippedCandTitle = rawCandTitle.replace(/\s*[([][^\])]*[\])]/g, '').trim()
    const titleSim = Math.max(
      tokenSimilarity(rawCandTitle, targetTitle),
      strippedCandTitle ? tokenSimilarity(strippedCandTitle, targetTitle) * 0.95 : 0
    )
    if (titleSim < 0.35) continue

    const artistSim = targetArtist ? tokenSimilarity(cand.artistName || '', targetArtist) : 0
    let score = titleSim * 0.65 + artistSim * 0.3

    if (targetDuration > 0 && typeof cand.duration === 'number' && cand.duration > 0) {
      const diff = Math.abs(cand.duration - targetDuration)
      if (diff <= 5) score += 0.2
      else if (diff <= 15) score += 0.1
      else if (diff > 45) score -= 0.25
    }

    if (cand.syncedLyrics) score += 0.35

    if (score > bestScore) {
      bestScore = score
      best = cand
    }
  }

  return best
}

/** Strips illegal filesystem characters and trims to a safe filename stem. */
export function sanitizeFilename(name: string): string {
  const cleaned = name
    .replace(/[<>:"/\\|?*]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  return (cleaned || 'track').slice(0, 120)
}

const REUPLOAD_NOISE_RE =
  /\b(?:slowed|reverb|nightcore|sped\s*up|8d\s*audio|bass\s*boosted|karaoke|instrumental|reaction|1\s*hour|loop|remix\s*edit|reupload)\b/i

const OFFICIAL_TITLE_RE =
  /\b(?:official\s*(?:audio|music\s*video|lyric\s*video|video)|provided\s+to\s+youtube)\b/i

/**
 * Scores a YouTube search entry so real studio releases (- Topic, VEVO, verified
 * artist channels, official audio) rank above fan reuploads and edits.
 */
export function scoreYouTubeTrack(raw: Record<string, unknown>): number {
  const title = typeof raw.title === 'string' ? raw.title : ''
  const channel =
    (typeof raw.channel === 'string' && raw.channel) ||
    (typeof raw.uploader === 'string' && raw.uploader) ||
    ''
  const duration =
    typeof raw.duration === 'number' && Number.isFinite(raw.duration) ? raw.duration : 0
  const views =
    typeof raw.view_count === 'number' && Number.isFinite(raw.view_count) ? raw.view_count : 0
  const verified = raw.channel_is_verified === true

  let score = 0
  if (/\s-\sTopic$/i.test(channel)) score += 60
  else if (/VEVO$/i.test(channel) || verified) score += 35
  else if (/official/i.test(channel)) score += 18

  if (OFFICIAL_TITLE_RE.test(title)) score += 15
  if (views > 0) score += Math.min(20, Math.log10(views + 1) * 3)

  if (REUPLOAD_NOISE_RE.test(title)) score -= 55
  if (duration > 900 || (duration > 0 && duration < 30)) score -= 30

  return score
}

/** Maps a raw yt-dlp JSON entry into a normalized DiscoverItem with cleaned metadata. */
export function mapYtDlpEntry(raw: Record<string, unknown>): DiscoverItem | null {
  const id = typeof raw.id === 'string' ? raw.id.trim() : ''
  const rawTitle = typeof raw.title === 'string' ? raw.title.trim() : ''
  if (!id || !rawTitle) return null

  const rawArtist =
    (typeof raw.artist === 'string' && raw.artist.trim()) ||
    (typeof raw.creator === 'string' && raw.creator.trim()) ||
    (typeof raw.channel === 'string' && raw.channel.trim()) ||
    (typeof raw.uploader === 'string' && raw.uploader.trim()) ||
    ''

  const cleaned = cleanTrackMetadata(rawTitle, rawArtist)

  let artworkUrl = ''
  if (typeof raw.thumbnail === 'string' && raw.thumbnail) {
    artworkUrl = raw.thumbnail
  } else if (Array.isArray(raw.thumbnails) && raw.thumbnails.length > 0) {
    const last = raw.thumbnails[raw.thumbnails.length - 1]
    if (last && typeof last === 'object' && typeof (last as { url?: unknown }).url === 'string') {
      artworkUrl = (last as { url: string }).url
    }
  }
  if (!artworkUrl) {
    artworkUrl = `https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg`
  }

  const duration =
    typeof raw.duration === 'number' && Number.isFinite(raw.duration) ? raw.duration : 0
  if (raw.live_status === 'is_live' || raw.is_live === true || duration <= 0) return null
  const album = typeof raw.album === 'string' ? raw.album.trim() : ''

  return {
    id,
    source: 'youtube',
    kind: 'track',
    title: cleaned.title || rawTitle,
    artist: cleaned.artist || rawArtist || 'YouTube',
    album,
    duration,
    genre: 'YouTube',
    artworkUrl
  }
}

/** Maps a raw yt-dlp playlist/album search entry into a DiscoverItem. */
export function mapYtDlpPlaylist(raw: Record<string, unknown>): DiscoverItem | null {
  const id = typeof raw.id === 'string' ? raw.id.trim() : ''
  const title = typeof raw.title === 'string' ? raw.title.trim() : ''
  if (!id || !title) return null

  const artist =
    (typeof raw.channel === 'string' && raw.channel.trim()) ||
    (typeof raw.uploader === 'string' && raw.uploader.trim()) ||
    'YouTube Playlist'

  let artworkUrl = ''
  if (typeof raw.thumbnail === 'string' && raw.thumbnail) {
    artworkUrl = raw.thumbnail
  } else if (Array.isArray(raw.thumbnails) && raw.thumbnails.length > 0) {
    const last = raw.thumbnails[raw.thumbnails.length - 1]
    if (last && typeof last === 'object' && typeof (last as { url?: unknown }).url === 'string') {
      artworkUrl = (last as { url: string }).url
    }
  }

  const trackCount =
    typeof raw.playlist_count === 'number' && Number.isFinite(raw.playlist_count)
      ? raw.playlist_count
      : undefined

  return {
    id,
    source: 'youtube',
    kind: 'playlist',
    title,
    artist: artist.replace(ARTIST_NOISE_RE, '').trim() || artist,
    album: '',
    duration: 0,
    trackCount,
    genre: 'Playlist',
    artworkUrl
  }
}

/** Maps a raw Audius API track object into a normalized DiscoverItem. */
export function mapAudiusTrack(raw: Record<string, unknown>): DiscoverItem | null {
  const id = typeof raw.id === 'string' || typeof raw.id === 'number' ? String(raw.id) : ''
  const rawTitle = typeof raw.title === 'string' ? raw.title.trim() : ''
  if (!id || !rawTitle) return null
  if (raw.is_streamable === false) return null

  const user = raw.user && typeof raw.user === 'object' ? (raw.user as Record<string, unknown>) : {}
  const rawArtist =
    (typeof user.name === 'string' && user.name.trim()) ||
    (typeof user.handle === 'string' && user.handle.trim()) ||
    'Unknown Artist'

  const artwork =
    raw.artwork && typeof raw.artwork === 'object' ? (raw.artwork as Record<string, unknown>) : {}
  const artworkUrl =
    (typeof artwork['480x480'] === 'string' && artwork['480x480']) ||
    (typeof artwork['1000x1000'] === 'string' && artwork['1000x1000']) ||
    (typeof artwork['150x150'] === 'string' && artwork['150x150']) ||
    ''

  const duration =
    typeof raw.duration === 'number' && Number.isFinite(raw.duration) ? raw.duration : 0
  const genre = typeof raw.genre === 'string' && raw.genre.trim() ? raw.genre.trim() : undefined

  return {
    id,
    source: 'audius',
    title: rawTitle,
    artist: rawArtist,
    album: '',
    duration,
    genre,
    artworkUrl
  }
}

/** Maps an Internet Archive search doc into a normalized DiscoverItem. */
export function mapArchiveDoc(raw: Record<string, unknown>): DiscoverItem | null {
  const id = typeof raw.identifier === 'string' ? raw.identifier.trim() : ''
  const title = typeof raw.title === 'string' ? raw.title.trim() : ''
  if (!id || !title) return null

  let artist = 'Internet Archive'
  if (typeof raw.creator === 'string' && raw.creator.trim()) {
    artist = raw.creator.trim()
  } else if (Array.isArray(raw.creator) && typeof raw.creator[0] === 'string') {
    artist = raw.creator[0].trim() || artist
  }

  return {
    id,
    source: 'archive',
    title,
    artist,
    album: '',
    duration: 0,
    genre: 'Archive',
    artworkUrl: `https://archive.org/services/img/${encodeURIComponent(id)}`
  }
}

/** Resolves the yt-dlp binary path (managed binDir first, then system PATH). */
export async function getYtDlpPath(binDir: string): Promise<string | null> {
  const exeName = process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp'
  const localPath = path.join(binDir, exeName)
  try {
    await fs.access(localPath)
    return localPath
  } catch {
    // Check PATH
  }
  try {
    await execFileAsync(exeName, ['--version'], { timeout: 4000 })
    return exeName
  } catch {
    return null
  }
}

/** Downloads the official standalone yt-dlp release binary into binDir. */
export async function installYtDlp(binDir: string): Promise<string> {
  await fs.mkdir(binDir, { recursive: true })
  const asset =
    process.platform === 'win32'
      ? 'yt-dlp.exe'
      : process.platform === 'darwin'
        ? 'yt-dlp_macos'
        : 'yt-dlp'
  const destName = process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp'
  const destPath = path.join(binDir, destName)
  const url = `https://github.com/yt-dlp/yt-dlp/releases/latest/download/${asset}`

  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT },
    redirect: 'follow'
  })
  if (!res.ok || !res.body) {
    throw new Error(`Failed to download yt-dlp (${res.status})`)
  }

  const reader = res.body.getReader()
  const out = createWriteStream(destPath)
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (value && !out.write(value)) {
        await new Promise<void>((resolve) => out.once('drain', resolve))
      }
    }
    await new Promise<void>((resolve, reject) => {
      out.end(() => resolve())
      out.on('error', reject)
    })
    if (process.platform !== 'win32') {
      await fs.chmod(destPath, 0o755)
    }
    return destPath
  } catch (err) {
    out.destroy()
    await fs.unlink(destPath).catch(() => {})
    throw err
  }
}

/** Searches YouTube via yt-dlp and prioritizes official releases over reuploads. */
export async function searchYouTube(
  query: string,
  ytDlpPath: string,
  limit = 18
): Promise<DiscoverItem[]> {
  const q = query.trim()
  if (!q) return []

  const fetchCount = Math.max(limit, 24)
  const args = [
    '--dump-json',
    '--flat-playlist',
    '--no-warnings',
    '--skip-download',
    `ytsearch${fetchCount}:${q}`
  ]

  const { stdout } = await execFileAsync(ytDlpPath, args, {
    maxBuffer: 10 * 1024 * 1024,
    timeout: 25000,
    env: { ...process.env, PYTHONIOENCODING: 'utf-8' }
  })

  const scored: Array<{ item: DiscoverItem; score: number }> = []
  for (const line of stdout.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed.startsWith('{')) continue
    try {
      const raw = JSON.parse(trimmed) as Record<string, unknown>
      const mapped = mapYtDlpEntry(raw)
      if (mapped) scored.push({ item: mapped, score: scoreYouTubeTrack(raw) })
    } catch {
      // Skip malformed line
    }
  }
  scored.sort((a, b) => b.score - a.score)
  return scored.slice(0, limit).map((s) => s.item)
}

/** Searches YouTube playlists and artist albums via yt-dlp. */
export async function searchYouTubePlaylists(
  query: string,
  ytDlpPath: string,
  limit = 16
): Promise<DiscoverItem[]> {
  const q = query.trim()
  if (!q) return []

  const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&sp=EgIQAw%3D%3D`
  const args = [
    '--dump-json',
    '--flat-playlist',
    '--playlist-end',
    String(limit),
    '--no-warnings',
    '--skip-download',
    searchUrl
  ]

  const { stdout } = await execFileAsync(ytDlpPath, args, {
    maxBuffer: 10 * 1024 * 1024,
    timeout: 25000,
    env: { ...process.env, PYTHONIOENCODING: 'utf-8' }
  })

  const items: DiscoverItem[] = []
  for (const line of stdout.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed.startsWith('{')) continue
    try {
      const raw = JSON.parse(trimmed) as Record<string, unknown>
      const mapped = mapYtDlpPlaylist(raw)
      if (mapped) items.push(mapped)
    } catch {
      // Skip malformed line
    }
  }
  return items
}

/** Fetches the tracks inside a YouTube playlist or album before downloading. */
export async function fetchYouTubePlaylistTracks(
  playlistId: string,
  ytDlpPath: string,
  limit = 60
): Promise<DiscoverItem[]> {
  const id = playlistId.trim()
  if (!id) return []

  const url = id.startsWith('http')
    ? id
    : `https://www.youtube.com/playlist?list=${encodeURIComponent(id)}`
  const args = [
    '--dump-json',
    '--flat-playlist',
    '--playlist-end',
    String(limit),
    '--no-warnings',
    '--skip-download',
    url
  ]

  const { stdout } = await execFileAsync(ytDlpPath, args, {
    maxBuffer: 12 * 1024 * 1024,
    timeout: 30000,
    env: { ...process.env, PYTHONIOENCODING: 'utf-8' }
  })

  const items: DiscoverItem[] = []
  for (const line of stdout.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed.startsWith('{')) continue
    try {
      const raw = JSON.parse(trimmed) as Record<string, unknown>
      const mapped = mapYtDlpEntry(raw)
      if (mapped) items.push(mapped)
    } catch {
      // Skip malformed line
    }
  }
  return items
}

/** Runs a single yt-dlp audio download attempt with the given extra args. */
function runYtDlpDownload(
  ytDlpPath: string,
  args: string[],
  onProgress: (percent: number) => void,
  onRegisterCancel?: (cancel: () => void) => void
): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    let cancelled = false
    const child = spawn(ytDlpPath, args, {
      windowsHide: true,
      env: { ...process.env, PYTHONIOENCODING: 'utf-8' }
    })
    onRegisterCancel?.(() => {
      cancelled = true
      try {
        child.kill()
      } catch {
        // ignore
      }
    })
    let finalPath = ''
    let stderrBuf = ''
    let stdoutBuf = ''

    child.stdout.on('data', (chunk: Buffer) => {
      stdoutBuf += chunk.toString('utf8')
      const lines = stdoutBuf.split(/\r?\n/)
      stdoutBuf = lines.pop() ?? ''
      for (const line of lines) {
        const pctMatch = /\[download\]\s+(\d+(?:\.\d+)?)%/.exec(line)
        if (pctMatch) {
          onProgress(Math.min(99, Math.floor(Number(pctMatch[1]))))
          continue
        }
        const trimmed = line.trim()
        if (trimmed && !trimmed.startsWith('[')) {
          finalPath = trimmed
        }
      }
    })

    child.stderr.on('data', (chunk: Buffer) => {
      stderrBuf += chunk.toString('utf8')
    })

    child.on('error', reject)
    child.on('close', (code) => {
      if (cancelled) {
        if (finalPath) void fs.unlink(finalPath).catch(() => {})
        reject(new Error('Download cancelled'))
        return
      }
      const tail = stdoutBuf.trim()
      if (tail && !tail.startsWith('[')) finalPath = tail
      if (code === 0 && finalPath) {
        fs.stat(finalPath)
          .then((st) => {
            if (!st.isFile() || st.size === 0) {
              reject(new Error('Downloaded file is empty'))
              return
            }
            onProgress(100)
            resolve(finalPath)
          })
          .catch(() => reject(new Error('Downloaded file could not be verified on disk')))
      } else {
        reject(new Error(stderrBuf.trim() || `yt-dlp exited with code ${code}`))
      }
    })
  })
}

/** Downloads best available audio from YouTube using yt-dlp and reports 0..100 progress. */
export async function downloadYouTubeAudio(
  item: DiscoverItem,
  ytDlpPath: string,
  destDir: string,
  stem: string,
  onProgress: (percent: number) => void,
  onRegisterCancel?: (cancel: () => void) => void
): Promise<string> {
  await fs.mkdir(destDir, { recursive: true })
  const outTemplate = path.join(destDir, `${stem}.%(ext)s`)
  const targetUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(item.id)}`

  const baseArgs = [
    '-f',
    'bestaudio[ext=m4a][protocol^=http]/bestaudio[ext=m4a]/bestaudio[ext=mp3]/bestaudio[ext=webm][protocol^=http]/bestaudio/best',
    '--no-playlist',
    '--no-part',
    '--no-mtime',
    '--no-simulate',
    '--force-overwrites',
    '--newline',
    '--no-warnings',
    '-o',
    outTemplate,
    '--print',
    'after_move:filepath',
    targetUrl
  ]

  try {
    return await runYtDlpDownload(ytDlpPath, baseArgs, onProgress, onRegisterCancel)
  } catch (err) {
    if (err instanceof Error && err.message === 'Download cancelled') {
      throw err
    }
    // Retry with Android/Web player client args when default web client gets blocked (403/SABR)
    const fallbackArgs = ['--extractor-args', 'youtube:player_client=android,web', ...baseArgs]
    return await runYtDlpDownload(ytDlpPath, fallbackArgs, onProgress, onRegisterCancel)
  }
}

/** Resolves the ffmpeg binary path (managed binDir first, then system PATH). */
export async function getFfmpegPath(binDir: string): Promise<string | null> {
  const exeName = process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg'
  const managed = path.join(binDir, exeName)
  try {
    const st = await fs.stat(managed)
    if (st.isFile() && st.size > 0) return managed
  } catch {
    // Not in managed binDir
  }
  const checker = process.platform === 'win32' ? 'where' : 'which'
  try {
    const { stdout } = await execFileAsync(checker, [exeName], { windowsHide: true, timeout: 4000 })
    const first = stdout
      .split(/\r?\n/)
      .map((l) => l.trim())
      .find(Boolean)
    return first || null
  } catch {
    return null
  }
}

/** Strips video from a media container into a smaller audio-only .m4a file using ffmpeg. */
export async function convertVideoToAudio(inputPath: string, ffmpegPath: string): Promise<string> {
  const parsed = path.parse(inputPath)
  const outputPath = path.join(parsed.dir, `${parsed.name}.m4a`)
  const tmpOutput = path.join(parsed.dir, `${parsed.name}.audio-tmp.m4a`)
  try {
    // Fast remux first (no quality loss, near-instant); fallback to AAC encode if codec isn't m4a-compatible.
    try {
      await execFileAsync(
        ffmpegPath,
        ['-y', '-i', inputPath, '-vn', '-c:a', 'copy', '-movflags', '+faststart', tmpOutput],
        { windowsHide: true, timeout: 120_000 }
      )
    } catch {
      await execFileAsync(
        ffmpegPath,
        [
          '-y',
          '-i',
          inputPath,
          '-vn',
          '-c:a',
          'aac',
          '-b:a',
          '192k',
          '-movflags',
          '+faststart',
          tmpOutput
        ],
        { windowsHide: true, timeout: 180_000 }
      )
    }
    const st = await fs.stat(tmpOutput)
    if (!st.isFile() || st.size === 0) {
      throw new Error('Converted audio file is empty')
    }
    if (path.resolve(outputPath) !== path.resolve(inputPath)) {
      await fs.unlink(inputPath).catch(() => {})
    }
    try {
      await fs.rename(tmpOutput, outputPath)
    } catch {
      await fs.unlink(outputPath).catch(() => {})
      await fs.rename(tmpOutput, outputPath)
    }
    return outputPath
  } catch (err) {
    await fs.unlink(tmpOutput).catch(() => {})
    throw err
  }
}

/** Fetches current trending tracks from the public Audius API. */
export async function fetchAudiusTrending(limit = 24): Promise<DiscoverItem[]> {
  const url = `https://api.audius.co/v1/tracks/trending?limit=${limit}&app_name=omus`
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(15_000)
  })
  if (!res.ok) throw new Error(`Audius trending returned ${res.status}`)
  const json = (await res.json()) as { data?: unknown[] }
  if (!Array.isArray(json.data)) return []
  return json.data
    .map((entry) =>
      entry && typeof entry === 'object' ? mapAudiusTrack(entry as Record<string, unknown>) : null
    )
    .filter((item): item is DiscoverItem => item !== null)
}

/** Filters Audius items to those whose stream endpoint responds (drops 404/410/5xx). */
async function filterReachableAudius(items: DiscoverItem[]): Promise<DiscoverItem[]> {
  const checked = await Promise.all(
    items.map(async (item): Promise<DiscoverItem | null> => {
      const streamUrl = `https://api.audius.co/v1/tracks/${encodeURIComponent(item.id)}/stream?app_name=omus`
      try {
        const res = await fetch(streamUrl, {
          method: 'HEAD',
          headers: { 'User-Agent': USER_AGENT },
          signal: AbortSignal.timeout(3500)
        })
        if (res.status === 404 || res.status === 410 || res.status >= 500) return null
        return { ...item, downloadUrl: streamUrl, canPreview: true }
      } catch {
        return { ...item, downloadUrl: streamUrl, canPreview: true }
      }
    })
  )
  return checked.filter((item): item is DiscoverItem => item !== null)
}

/** Searches tracks on the public Audius API. */
export async function searchAudius(query: string, limit = 28): Promise<DiscoverItem[]> {
  const q = query.trim()
  if (!q) return fetchAudiusTrending(24)
  const url = `https://api.audius.co/v1/tracks/search?query=${encodeURIComponent(q)}&limit=${limit}&app_name=omus`
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(15_000)
  })
  if (!res.ok) throw new Error(`Audius search returned ${res.status}`)
  const json = (await res.json()) as { data?: unknown[] }
  if (!Array.isArray(json.data)) return []
  const mapped = json.data
    .map((entry) =>
      entry && typeof entry === 'object' ? mapAudiusTrack(entry as Record<string, unknown>) : null
    )
    .filter((item): item is DiscoverItem => item !== null)
  return filterReachableAudius(mapped)
}

/** Searches free/public-domain audio items on Internet Archive, keeping only downloadable items. */
export async function searchArchive(query: string, limit = 20): Promise<DiscoverItem[]> {
  const q = query.trim()
  if (!q) return []
  const lucene = `mediatype:audio AND format:(MP3 OR "VBR MP3" OR FLAC OR "Ogg Vorbis" OR M4A) AND (${q})`
  const url = `https://archive.org/advancedsearch.php?q=${encodeURIComponent(lucene)}&fl[]=identifier,title,creator&rows=${limit}&output=json`
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(15_000)
  })
  if (!res.ok) throw new Error(`Internet Archive search returned ${res.status}`)
  const json = (await res.json()) as { response?: { docs?: unknown[] } }
  const docs = json.response?.docs
  if (!Array.isArray(docs)) return []
  const candidates = docs
    .map((doc) =>
      doc && typeof doc === 'object' ? mapArchiveDoc(doc as Record<string, unknown>) : null
    )
    .filter((item): item is DiscoverItem => item !== null)

  const verified = await Promise.all(
    candidates.map(async (item): Promise<DiscoverItem | null> => {
      try {
        const resolved = await resolveDownloadUrl(item)
        if (!resolved) return null
        return { ...item, downloadUrl: resolved.url, canPreview: true }
      } catch {
        return null
      }
    })
  )
  return verified.filter((item): item is DiscoverItem => item !== null)
}

/** Resolves the direct downloadable audio URL and file extension for an item. */
export async function resolveDownloadUrl(
  item: DiscoverItem
): Promise<{ url: string; ext: string } | null> {
  if (item.source === 'audius') {
    return {
      url:
        item.downloadUrl ||
        `https://api.audius.co/v1/tracks/${encodeURIComponent(item.id)}/stream?app_name=omus`,
      ext: '.mp3'
    }
  }

  if (item.downloadUrl) {
    try {
      const ext = path.extname(new URL(item.downloadUrl).pathname).toLowerCase()
      return { url: item.downloadUrl, ext: ext || '.mp3' }
    } catch {
      return { url: item.downloadUrl, ext: '.mp3' }
    }
  }

  const metaUrl = `https://archive.org/metadata/${encodeURIComponent(item.id)}`
  const res = await fetch(metaUrl, {
    headers: { 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(15_000)
  })
  if (!res.ok) return null
  const json = (await res.json()) as { files?: Array<{ name?: string }> }
  const files = Array.isArray(json.files) ? json.files : []

  for (const preferredExt of SUPPORTED_ARCHIVE_EXTS) {
    const match = files.find(
      (f) => typeof f.name === 'string' && f.name.toLowerCase().endsWith(preferredExt)
    )
    if (match?.name) {
      const encodedName = match.name
        .split('/')
        .map((seg) => encodeURIComponent(seg))
        .join('/')
      return {
        url: `https://archive.org/download/${encodeURIComponent(item.id)}/${encodedName}`,
        ext: preferredExt
      }
    }
  }
  return null
}

/** Resolves a direct stream URL for a quick 15-second preview without downloading. */
export async function resolvePreviewUrl(
  item: DiscoverItem,
  ytDlpPath: string | null
): Promise<string | null> {
  if (item.source === 'youtube') {
    if (!ytDlpPath || !item.id) return null
    const ytUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(item.id)}`
    const baseArgs = [
      '--no-playlist',
      '--no-warnings',
      '-f',
      'bestaudio[ext=m4a][protocol^=http]/bestaudio[ext=m4a]/bestaudio[ext=mp3]/bestaudio[ext=webm][protocol^=http]/bestaudio/best',
      '-g',
      ytUrl
    ]
    const runGetUrl = (args: string[]): Promise<string | null> =>
      new Promise<string>((resolve, reject) => {
        execFile(
          ytDlpPath,
          args,
          { windowsHide: true, timeout: 20_000, maxBuffer: 1024 * 1024 },
          (err, out) => {
            if (err) reject(err)
            else resolve(out)
          }
        )
      }).then(
        (stdout) =>
          stdout
            .split(/\r?\n/)
            .map((l) => l.trim())
            .find((l) => l.startsWith('http')) || null
      )
    try {
      const direct = await runGetUrl(baseArgs)
      if (direct) return direct
    } catch {
      // Retry with Android/Web player client when default client gets blocked (403/SABR)
    }
    try {
      return await runGetUrl(['--extractor-args', 'youtube:player_client=android,web', ...baseArgs])
    } catch {
      return null
    }
  }
  if (item.downloadUrl) return item.downloadUrl
  const resolved = await resolveDownloadUrl(item)
  return resolved?.url || null
}

/** Best-effort synced LRC lookup from LRCLIB using metadata cleaning and similarity scoring. */
export async function fetchLrclibLyrics(
  rawArtist: string,
  rawTitle: string,
  duration: number
): Promise<string> {
  try {
    const cleaned = cleanTrackMetadata(rawTitle, rawArtist)
    const title = cleaned.title || rawTitle.trim()
    const artist = cleaned.artist || rawArtist.trim()
    if (!title && !artist) return ''

    if (title && artist) {
      const params = new URLSearchParams({
        artist_name: artist,
        track_name: title
      })
      if (duration > 0) params.set('duration', String(Math.round(duration)))

      const exact = await fetch(`https://lrclib.net/api/get?${params.toString()}`, {
        headers: LRCLIB_HEADERS,
        signal: AbortSignal.timeout(15_000)
      })
      if (exact.ok) {
        const data = (await exact.json()) as LrclibCandidate
        if (data.syncedLyrics) return data.syncedLyrics
        if (data.plainLyrics) return data.plainLyrics
      }
    }

    const searchUrls: string[] = []
    if (title && artist) {
      const u = new URL('https://lrclib.net/api/search')
      u.searchParams.set('track_name', title)
      u.searchParams.set('artist_name', artist)
      searchUrls.push(u.toString())
      searchUrls.push(`https://lrclib.net/api/search?q=${encodeURIComponent(`${artist} ${title}`)}`)
    }
    if (title) {
      searchUrls.push(`https://lrclib.net/api/search?q=${encodeURIComponent(title)}`)
    }

    const candidates: LrclibCandidate[] = []
    for (const searchUrl of searchUrls) {
      const res = await fetch(searchUrl, {
        headers: LRCLIB_HEADERS,
        signal: AbortSignal.timeout(15_000)
      })
      if (res.ok) {
        const hits = (await res.json()) as LrclibCandidate[]
        if (Array.isArray(hits)) candidates.push(...hits)
      }
      const early = pickBestLrclibMatch(candidates, title, artist, duration)
      if (early?.syncedLyrics) return early.syncedLyrics
    }

    const best =
      pickBestLrclibMatch(candidates, title, artist, duration) ||
      pickBestLrclibMatch(candidates, title, '', duration) ||
      (cleaned.fallbackTitle !== title
        ? pickBestLrclibMatch(candidates, cleaned.fallbackTitle, '', duration)
        : null)

    return best?.syncedLyrics || best?.plainLyrics || ''
  } catch {
    // Lyrics lookup is best-effort; never block import.
  }
  return ''
}

/** Downloads cover artwork into COVERS_DIR and returns its relative filename. */
export async function downloadCoverToDir(
  artworkUrl: string,
  trackId: string,
  coversDir: string
): Promise<string | null> {
  if (!artworkUrl) return null
  try {
    const res = await fetch(artworkUrl, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(15_000)
    })
    if (!res.ok) return null
    const buf = Buffer.from(await res.arrayBuffer())
    if (buf.length === 0) return null
    const mime = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase()
    const ext = COVER_EXT_BY_MIME[mime] || '.jpg'
    const filename = `${createHash('sha1').update(trackId).digest('hex')}${ext}`
    await fs.writeFile(path.join(coversDir, filename), buf)
    return filename
  } catch {
    return null
  }
}

/** Streams a remote audio URL to destPath, reporting 0..100 progress. */
export async function downloadAudioFile(
  url: string,
  destPath: string,
  onProgress: (percent: number) => void,
  signal?: AbortSignal
): Promise<void> {
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT },
    redirect: 'follow',
    signal
  })
  if (!res.ok || !res.body) {
    throw new Error(`Download failed (${res.status})`)
  }

  const total = Number(res.headers.get('content-length') || 0)
  let received = 0
  let lastPercent = -1

  const reader = res.body.getReader()
  const out = createWriteStream(destPath)

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (value) {
        received += value.byteLength
        if (!out.write(value)) {
          await new Promise<void>((resolve) => out.once('drain', resolve))
        }
        if (total > 0) {
          const pct = Math.min(99, Math.floor((received / total) * 100))
          if (pct !== lastPercent) {
            lastPercent = pct
            onProgress(pct)
          }
        }
      }
    }
    await new Promise<void>((resolve, reject) => {
      out.end(() => resolve())
      out.on('error', reject)
    })
    onProgress(100)
  } catch (err) {
    out.destroy()
    await fs.unlink(destPath).catch(() => {})
    throw err
  }
}
