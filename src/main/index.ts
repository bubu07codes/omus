import {
  app,
  BrowserWindow,
  ipcMain,
  dialog,
  protocol,
  shell,
  screen,
  Tray,
  Menu,
  globalShortcut,
  nativeImage
} from 'electron'
import path from 'path'
import fs from 'fs/promises'
import { createReadStream, readFileSync, writeFileSync, renameSync, unlinkSync } from 'fs'
import { createHash } from 'crypto'
import { Readable } from 'stream'
import Database from 'better-sqlite3'
import {
  updateDiscordPresence,
  clearDiscordPresence,
  destroyDiscordRPC,
  type DiscordActivity
} from './discordRPC'
import { checkForUpdates } from './updater'
import { trackEvent, flushAnalytics, setAnalyticsEnabled } from './analytics'
import { initDatabaseSchema } from './db'
import { initLogger, logError, logInfo } from './logger'
import { encodeOcfg, decodeOcfg } from './ocfg'
import { encodeOmth, decodeOmth, type OmthTheme } from './omth'
import {
  type DiscoverItem,
  cleanTrackMetadata,
  fetchAudiusTrending,
  searchAudius,
  searchArchive,
  searchYouTube,
  searchYouTubePlaylists,
  fetchYouTubePlaylistTracks,
  downloadYouTubeAudio,
  getYtDlpPath,
  installYtDlp,
  getFfmpegPath,
  convertVideoToAudio,
  resolveDownloadUrl,
  resolvePreviewUrl,
  downloadAudioFile,
  downloadCoverToDir,
  fetchLrclibLyrics,
  sanitizeFilename
} from './discover'

app.name = 'omus'

// Register privileged custom audio streaming protocol before app ready
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'omus-media',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
      bypassCSP: true
    }
  },
  {
    scheme: 'omus-cover',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
      bypassCSP: true
    }
  }
])

// Overridable in tests so the smoke suite never touches the real library.
const USER_DATA_PATH = process.env.OMUS_USER_DATA_PATH || app.getPath('userData')
const MUSIC_STORE_PATH = path.join(USER_DATA_PATH, 'OmusLibrary')
const COVERS_DIR = path.join(MUSIC_STORE_PATH, 'covers')
const BIN_DIR = path.join(USER_DATA_PATH, 'bin')
const DB_PATH = path.join(USER_DATA_PATH, 'omus.db')
const SETTINGS_PATH = path.join(USER_DATA_PATH, 'settings.json')
const WINDOW_STATE_PATH = path.join(USER_DATA_PATH, 'window-state.json')

initLogger(USER_DATA_PATH)

// Capture unexpected errors to the log file — the app must never die silently.
process.on('uncaughtException', (err) => {
  logError('Uncaught exception', err)
})
process.on('unhandledRejection', (err) => {
  logError('Unhandled promise rejection', err)
})

let db: Database.Database
let mainWindow: BrowserWindow | null = null

// ---- Single instance lock -------------------------------------------------
// Two omus processes would fight over the same SQLite database and
// settings.json (SQLITE_BUSY errors, clobbered writes, double-playing audio).
// The visible symptom is a broken or plain-black window a few seconds after a
// second launch — so the second launch must simply quit and focus the first.
function extractArgByExt(argv: string[], ext: string): string | null {
  for (const arg of argv) {
    if (!arg || arg.startsWith('-')) continue
    if (arg.toLowerCase().endsWith(ext)) return arg
  }
  return null
}

let pendingOmthPath: string | null = extractArgByExt(process.argv, '.omth')
let pendingOcfgPath: string | null = extractArgByExt(process.argv, '.ocfg')

async function deliverOmthFile(filePath: string): Promise<void> {
  try {
    const buf = await fs.readFile(filePath)
    const decoded = decodeOmth(buf)
    if (!decoded) return
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('theme:open-omth', decoded)
    } else {
      pendingOmthPath = filePath
    }
  } catch (err) {
    logError(`Failed to read .omth file: ${filePath}`, err)
  }
}

async function writeSettingsAtomic(serialized: string): Promise<void> {
  const tmpPath = `${SETTINGS_PATH}.tmp`
  try {
    await fs.writeFile(tmpPath, serialized, 'utf-8')
    await fs.rename(tmpPath, SETTINGS_PATH)
  } catch {
    await fs.unlink(tmpPath).catch(() => {})
    await fs.writeFile(SETTINGS_PATH, serialized, 'utf-8')
  }
}

function writeSettingsAtomicSync(serialized: string): void {
  const tmpPath = `${SETTINGS_PATH}.tmp`
  try {
    writeFileSync(tmpPath, serialized, 'utf-8')
    renameSync(tmpPath, SETTINGS_PATH)
  } catch {
    try {
      unlinkSync(tmpPath)
    } catch {
      /* ignore */
    }
    writeFileSync(SETTINGS_PATH, serialized, 'utf-8')
  }
}

async function applyOcfgFile(filePath: string): Promise<boolean | 'invalid'> {
  try {
    const buf = await fs.readFile(filePath)
    const settings = decodeOcfg(buf)
    if (!settings) return 'invalid'
    await writeSettingsAtomic(JSON.stringify(settings, null, 2))
    logInfo(`Settings imported from ${filePath}`)
    return true
  } catch (err) {
    logError(`Failed to read .ocfg file: ${filePath}`, err)
    return 'invalid'
  }
}

async function deliverOcfgFile(filePath: string): Promise<void> {
  if (mainWindow && !mainWindow.isDestroyed()) {
    const result = await applyOcfgFile(filePath)
    mainWindow.webContents.send('settings:open-ocfg', result)
  } else {
    pendingOcfgPath = filePath
  }
}

const gotSingleInstanceLock = app.requestSingleInstanceLock()
if (!gotSingleInstanceLock) {
  logInfo('Another omus instance already holds the app lock — quitting this launch.')
  app.quit()
}
app.on('second-instance', (_event, argv) => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.show()
    mainWindow.focus()
  }
  const omth = extractArgByExt(argv, '.omth')
  if (omth) void deliverOmthFile(omth)
  const ocfg = extractArgByExt(argv, '.ocfg')
  if (ocfg) void deliverOcfgFile(ocfg)
})
app.on('open-file', (event, filePath) => {
  const lower = filePath.toLowerCase()
  if (lower.endsWith('.omth')) {
    event.preventDefault()
    void deliverOmthFile(filePath)
  } else if (lower.endsWith('.ocfg')) {
    event.preventDefault()
    void deliverOcfgFile(filePath)
  }
})

const NORMAL_MIN_W = 860
const NORMAL_MIN_H = 600
const MINI_DEFAULT_W = 368
const MINI_DEFAULT_H = 128
let miniModeActive = false
let normalBounds: Electron.Rectangle | null = null
let wasMaximizedBeforeMini = false

interface WindowState {
  x?: number
  y?: number
  width: number
  height: number
  isMaximized?: boolean
}

function loadWindowState(): WindowState {
  const primaryWorkArea = screen.getPrimaryDisplay().workArea
  const defaultWidth = Math.min(1440, Math.max(NORMAL_MIN_W, primaryWorkArea.width - 80))
  const defaultHeight = Math.min(920, Math.max(NORMAL_MIN_H, primaryWorkArea.height - 80))

  try {
    const raw = readFileSync(WINDOW_STATE_PATH, 'utf-8')
    const parsed = JSON.parse(raw) as Partial<WindowState>
    const reqWidth =
      typeof parsed.width === 'number' && Number.isFinite(parsed.width)
        ? Math.max(NORMAL_MIN_W, Math.round(parsed.width))
        : defaultWidth
    const reqHeight =
      typeof parsed.height === 'number' && Number.isFinite(parsed.height)
        ? Math.max(NORMAL_MIN_H, Math.round(parsed.height))
        : defaultHeight

    const hasPos =
      typeof parsed.x === 'number' &&
      Number.isFinite(parsed.x) &&
      typeof parsed.y === 'number' &&
      Number.isFinite(parsed.y)

    const targetDisplay = hasPos
      ? screen.getDisplayMatching({
          x: Math.round(parsed.x!),
          y: Math.round(parsed.y!),
          width: reqWidth,
          height: reqHeight
        })
      : screen.getPrimaryDisplay()
    const wa = targetDisplay.workArea

    const width = Math.min(reqWidth, Math.max(NORMAL_MIN_W, wa.width))
    const height = Math.min(reqHeight, Math.max(NORMAL_MIN_H, wa.height))
    const state: WindowState = {
      width,
      height,
      isMaximized: Boolean(parsed.isMaximized)
    }

    if (hasPos) {
      const clampedX = Math.max(wa.x, Math.min(Math.round(parsed.x!), wa.x + wa.width - width))
      const clampedY = Math.max(wa.y, Math.min(Math.round(parsed.y!), wa.y + wa.height - height))
      state.x = clampedX
      state.y = clampedY
    }

    return state
  } catch {
    return { width: defaultWidth, height: defaultHeight }
  }
}

function saveWindowState(win: BrowserWindow, sync = false): void {
  if (miniModeActive || win.isDestroyed() || win.isMinimized()) return
  try {
    const isMaximized = win.isMaximized()
    const bounds = isMaximized ? win.getNormalBounds() : win.getBounds()
    const payload: WindowState = {
      x: bounds.x,
      y: bounds.y,
      width: Math.max(NORMAL_MIN_W, bounds.width),
      height: Math.max(NORMAL_MIN_H, bounds.height),
      isMaximized
    }
    const serialized = JSON.stringify(payload)
    if (sync) {
      writeFileSync(WINDOW_STATE_PATH, serialized, 'utf-8')
    } else {
      void fs.writeFile(WINDOW_STATE_PATH, serialized, 'utf-8').catch(() => {})
    }
  } catch {
    /* non-fatal */
  }
}

// Open the library database with retries. A locked/corrupt DB file must never
// prevent the window from loading (that reads as "app shows a black screen").
// Worst case we run on an in-memory database for this session.
function openDatabaseWithRetry(attempts = 3): Database.Database {
  let lastErr: unknown
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const database = new Database(DB_PATH)
      database.pragma('journal_mode = WAL')
      database.pragma('synchronous = NORMAL')
      database.pragma('temp_store = MEMORY')
      database.pragma('cache_size = -16000')
      initDatabaseSchema(database)
      return database
    } catch (err) {
      lastErr = err
      logError(`Database open failed (attempt ${attempt}/${attempts})`, err as Error)
    }
  }
  logError('Falling back to an in-memory database for this session', lastErr as Error)
  const memoryDb = new Database(':memory:')
  initDatabaseSchema(memoryDb)
  return memoryDb
}

async function initStorage(): Promise<void> {
  await fs.mkdir(MUSIC_STORE_PATH, { recursive: true })
  await fs.mkdir(COVERS_DIR, { recursive: true })
  db = openDatabaseWithRetry()
}

function getAppIconPath(): string {
  if (process.platform === 'win32') {
    return app.isPackaged
      ? path.join(process.resourcesPath, 'build/icon.ico')
      : path.join(__dirname, '../../build/icon.ico')
  }
  return app.isPackaged
    ? path.join(__dirname, '../renderer/logo.svg')
    : path.join(__dirname, '../renderer/public/logo.svg')
}

let tray: Tray | null = null
let minimizeToTray = false
let isQuitting = false
let trayState: { title: string; artist: string; isPlaying: boolean } = {
  title: 'Nothing playing',
  artist: '',
  isPlaying: false
}

function showAndFocusMainWindow(): void {
  if (!mainWindow || mainWindow.isDestroyed()) return
  if (mainWindow.isMinimized()) mainWindow.restore()
  if (!mainWindow.isVisible()) mainWindow.show()
  mainWindow.focus()
}

function sendMediaControl(action: 'play-pause' | 'next' | 'prev' | 'stop'): void {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('media:control', action)
  }
}

function createOrUpdateTray(): void {
  try {
    if (!tray) {
      const img = nativeImage.createFromPath(getAppIconPath())
      if (img.isEmpty()) return
      tray = new Tray(img)
      tray.on('click', () => {
        if (!mainWindow || mainWindow.isDestroyed()) return
        if (mainWindow.isVisible() && !mainWindow.isMinimized() && mainWindow.isFocused()) {
          if (minimizeToTray) mainWindow.hide()
          else mainWindow.minimize()
        } else {
          showAndFocusMainWindow()
        }
      })
      tray.on('double-click', () => showAndFocusMainWindow())
    }
    const trackLabel = trayState.artist
      ? `${trayState.title} — ${trayState.artist}`
      : trayState.title || 'Nothing playing'
    tray.setToolTip(
      trayState.title && trayState.title !== 'Nothing playing' ? `omus · ${trackLabel}` : 'omus'
    )
    const contextMenu = Menu.buildFromTemplate([
      { label: trackLabel.slice(0, 64), enabled: false },
      { type: 'separator' },
      {
        label: trayState.isPlaying ? 'Pause' : 'Play',
        click: () => sendMediaControl('play-pause')
      },
      { label: 'Next Track', click: () => sendMediaControl('next') },
      { label: 'Previous Track', click: () => sendMediaControl('prev') },
      { type: 'separator' },
      { label: 'Show omus', click: () => showAndFocusMainWindow() },
      {
        label: 'Quit omus',
        click: () => {
          isQuitting = true
          app.quit()
        }
      }
    ])
    tray.setContextMenu(contextMenu)
  } catch {
    /* tray not supported or icon missing */
  }
}

function registerGlobalMediaShortcuts(): void {
  const bindings: Array<[string, 'play-pause' | 'next' | 'prev' | 'stop']> = [
    ['MediaPlayPause', 'play-pause'],
    ['MediaNextTrack', 'next'],
    ['MediaPreviousTrack', 'prev'],
    ['MediaStop', 'stop']
  ]
  for (const [accel, action] of bindings) {
    try {
      globalShortcut.register(accel, () => sendMediaControl(action))
    } catch {
      /* ignore if already registered by another app */
    }
  }
}

function createWindow(): void {
  const iconPath = getAppIconPath()

  const isWindows = process.platform === 'win32'
  const winState = loadWindowState()

  mainWindow = new BrowserWindow({
    width: winState.width,
    height: winState.height,
    ...(typeof winState.x === 'number' && typeof winState.y === 'number'
      ? { x: winState.x, y: winState.y }
      : {}),
    minWidth: NORMAL_MIN_W,
    minHeight: NORMAL_MIN_H,
    backgroundColor: '#080808',
    show: false,
    autoHideMenuBar: true,
    title: 'omus',
    icon: iconPath,
    ...(isWindows ? { frame: false } : {}),
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.setTitle('omus')

  const win = mainWindow
  let saveBoundsTimer: ReturnType<typeof setTimeout> | null = null
  const scheduleSaveWindowState = (): void => {
    if (saveBoundsTimer) clearTimeout(saveBoundsTimer)
    saveBoundsTimer = setTimeout(() => {
      saveBoundsTimer = null
      saveWindowState(win, false)
    }, 300)
  }

  win.once('ready-to-show', () => {
    if (win.isDestroyed()) return
    if (winState.isMaximized) win.maximize()
    win.show()
  })
  const sendMaxState = (): void => {
    if (!win.isDestroyed()) win.webContents.send('window:maximized', win.isMaximized())
    scheduleSaveWindowState()
  }
  win.on('resize', scheduleSaveWindowState)
  win.on('move', scheduleSaveWindowState)
  win.on('maximize', sendMaxState)
  win.on('unmaximize', sendMaxState)
  win.on('close', (event) => {
    if (saveBoundsTimer) {
      clearTimeout(saveBoundsTimer)
      saveBoundsTimer = null
    }
    saveWindowState(win, true)
    if (minimizeToTray && !isQuitting) {
      event.preventDefault()
      win.hide()
      createOrUpdateTray()
    }
  })
  win.on('closed', () => {
    if (mainWindow === win) mainWindow = null
  })

  // ---- Self-healing renderer ----
  // A crashed renderer normally leaves a dead black window on screen. Instead
  // of forcing the user to relaunch, reload the page automatically (bounded —
  // if the crash loops we stop after 3 attempts instead of flickering forever).
  let rendererReloads = 0
  win.webContents.on('did-finish-load', () => {
    if (!win.isDestroyed()) win.webContents.send('window:mini-mode', miniModeActive)
    rendererReloads = 0
  })

  win.webContents.on('render-process-gone', (_event, details) => {
    logError(
      `Renderer gone: reason=${details.reason} exitCode=${details.exitCode}`,
      new Error(details.reason)
    )
    if (details.reason === 'clean-exit') return
    if (rendererReloads >= 3) return
    rendererReloads++
    setTimeout(() => {
      if (!win.isDestroyed()) {
        logInfo(`Reloading renderer after crash (attempt ${rendererReloads}/3)`)
        win.webContents.reload()
      }
    }, 400)
  })
  win.webContents.on('unresponsive', () => {
    logError('Renderer became unresponsive', new Error('webContents unresponsive'))
  })
  // Main-frame load failures (bad disk state, AV locks on first paint, …) get
  // the same bounded retry so the window never sticks on a blank frame.
  win.webContents.on(
    'did-fail-load',
    (_event, errorCode, errorDescription, validatedURL, isMainFrame) => {
      if (!isMainFrame || errorCode === -3 /* ABORTED: intentional nav */) return
      if (rendererReloads >= 3) return
      rendererReloads++
      logError(
        `Main frame load failed (${errorCode} ${errorDescription}) for ${validatedURL}`,
        new Error(errorDescription)
      )
      setTimeout(() => {
        if (!win.isDestroyed()) win.webContents.reload()
      }, 400)
    }
  )

  if (process.env.ELECTRON_RENDERER_URL) {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'))
  }
}

async function walkDir(dir: string, visited: Set<string> = new Set()): Promise<string[]> {
  let results: string[] = []
  try {
    // Resolve symlinks/junctions and share one `visited` set across the whole
    // traversal so a directory loop can never cause unbounded recursion.
    const real = await fs.realpath(dir)
    if (visited.has(real)) return []
    visited.add(real)

    const list = await fs.readdir(dir, { withFileTypes: true })
    for (const file of list) {
      const fullPath = path.resolve(dir, file.name)
      if (file.isDirectory()) {
        results = results.concat(await walkDir(fullPath, visited))
      } else {
        results.push(fullPath)
      }
    }
  } catch {
    // Ignore inaccessible directories
  }
  return results
}

const AUDIO_EXTS = new Set([
  '.mp3',
  '.flac',
  '.wav',
  '.m4a',
  '.ogg',
  '.opus',
  '.aac',
  '.wma',
  '.alac',
  '.aiff'
])

const MIME_BY_EXT: Record<string, string> = {
  '.mp3': 'audio/mpeg',
  '.flac': 'audio/flac',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4',
  '.ogg': 'audio/ogg',
  '.oga': 'audio/ogg',
  '.opus': 'audio/opus',
  '.aac': 'audio/aac',
  '.wma': 'audio/x-ms-wma',
  '.aiff': 'audio/aiff',
  '.alac': 'audio/mp4',
  '.mp4': 'video/mp4',
  '.m4v': 'video/mp4',
  '.webm': 'video/webm',
  '.mkv': 'video/x-matroska',
  '.mov': 'video/quicktime',
  '.avi': 'video/x-msvideo',
  '.flv': 'video/x-flv',
  '.wmv': 'video/x-ms-wmv',
  '.ogv': 'video/ogg',
  '.mpg': 'video/mpeg',
  '.mpeg': 'video/mpeg',
  '.3gp': 'video/3gpp',
  '.ts': 'video/mp2t',
  '.m2ts': 'video/mp2t'
}

const VIDEO_EXTS = new Set([
  '.mp4',
  '.m4v',
  '.webm',
  '.mkv',
  '.mov',
  '.avi',
  '.flv',
  '.wmv',
  '.ogv',
  '.mpg',
  '.mpeg',
  '.3gp',
  '.ts',
  '.m2ts'
])

const MEDIA_EXTS = new Set([...AUDIO_EXTS, ...VIDEO_EXTS])

interface ParsedTrack {
  sourcePath: string
  filename: string
  title: string
  artist: string
  album: string
  duration: number
  cover: string
  lyrics: string
  lyrics_offset?: number
}

interface SavedTrack {
  id: string
  filename: string
  filepath: string
  title: string
  artist: string
  album: string
  duration: number
  cover: string
  lyrics: string
  lyrics_offset: number
  added_at: number
}

async function parseAudioFile(
  sourcePath: string,
  options: { skipCovers?: boolean } = {}
): Promise<ParsedTrack | null> {
  const ext = path.extname(sourcePath).toLowerCase()
  const fallback: ParsedTrack = {
    sourcePath,
    filename: path.basename(sourcePath),
    title: path.parse(sourcePath).name,
    artist: '',
    album: '',
    duration: 0,
    cover: '',
    lyrics: ''
  }

  try {
    const skipCovers = options.skipCovers === true
    const { parseFile } = await import('music-metadata')
    const metadata = await parseFile(sourcePath, { duration: true, skipCovers })
    let coverBase64 = ''
    if (!skipCovers && metadata.common.picture && metadata.common.picture.length > 0) {
      const pic = metadata.common.picture[0]
      coverBase64 = `data:${pic.format};base64,${pic.data.toString('base64')}`
    }
    return {
      ...fallback,
      title: metadata.common.title || fallback.title,
      artist: metadata.common.artist || '',
      album: metadata.common.album || '',
      duration: metadata.format.duration || 0,
      cover: coverBase64
    }
  } catch {
    return VIDEO_EXTS.has(ext) ? fallback : null
  }
}

const COVER_EXT_BY_MIME: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/bmp': '.bmp',
  'image/tiff': '.tif',
  'image/avif': '.avif'
}

/** Cover art is stored on disk and served through the `omus-cover://` protocol. */
function coverUrl(coverName: string): string {
  return `omus-cover://cover?path=${encodeURIComponent(coverName)}`
}

/**
 * Maps a DB row to the shape the renderer expects: disk-backed covers become
 * tiny `omus-cover://` URLs so <img> can stream them lazily. This keeps cover
 * bytes out of IPC payloads (which used to exhaust memory on large libraries).
 */
function toTrackView(row: unknown): Record<string, unknown> {
  if (!row || typeof row !== 'object') return {}
  const r = row as { cover?: string; cover_path?: string | null }
  if (r.cover_path) {
    return { ...r, cover_path: undefined, cover: coverUrl(r.cover_path) }
  }
  return r
}

/**
 * Extracts only the embedded cover art of a file as raw bytes + mime type.
 * Kept separate from `parseAudioFile` so folder scans can defer the
 * (memory heavy) artwork to save-time, one file at a time.
 */
async function extractCoverPicture(
  sourcePath: string
): Promise<{ mime: string; data: Buffer } | null> {
  try {
    const { parseFile } = await import('music-metadata')
    const metadata = await parseFile(sourcePath, { duration: false, skipCovers: false })
    const pic = metadata.common.picture?.[0]
    if (!pic || !pic.data?.length) return null
    const mime = pic.format?.startsWith('image/') ? pic.format : 'image/jpeg'
    return { mime, data: Buffer.from(pic.data) }
  } catch {
    return null
  }
}

/**
 * Writes the embedded cover of a file to the covers directory and returns the
 * short file name to store in the DB (or null when the file has no artwork).
 */
async function persistCover(trackId: string, sourcePath: string): Promise<string | null> {
  try {
    const pic = await extractCoverPicture(sourcePath)
    if (!pic) return null
    const ext = COVER_EXT_BY_MIME[pic.mime] || '.jpg'
    const name = `${createHash('sha1').update(trackId).digest('hex')}${ext}`
    await fs.writeFile(path.join(COVERS_DIR, name), pic.data)
    return name
  } catch {
    return null
  }
}

async function persistCoverDataUrl(trackId: string, dataUrl: string): Promise<string | null> {
  try {
    const parsed = /^data:(image\/[^;]+);base64,(.+)$/s.exec(dataUrl)
    if (!parsed) return null
    const buf = Buffer.from(parsed[2], 'base64')
    if (!buf.length) return null
    const ext = COVER_EXT_BY_MIME[parsed[1].toLowerCase()] || '.jpg'
    const name = `${createHash('sha1').update(trackId).digest('hex')}-${Date.now()}${ext}`
    await fs.writeFile(path.join(COVERS_DIR, name), buf)
    return name
  } catch {
    return null
  }
}

/**
 * One-time background migration: moves covers that older builds stored inline
 * (base64 in the `cover` column) to the covers directory. Runs lazily after
 * startup so big libraries are never loaded into memory at once, and so list
 * operations can't trigger the same out-of-memory crash for upgraded users.
 */
async function migrateLegacyCoversToDisk(): Promise<void> {
  try {
    const cols = db.prepare(`PRAGMA table_info(tracks)`).all() as { name: string }[]
    if (!cols.some((c) => c.name === 'cover_path')) return

    const rows = db.prepare(`SELECT id, cover FROM tracks WHERE cover != '' AND cover_path IS NULL`)
    const update = db.prepare(`UPDATE tracks SET cover = '', cover_path = ? WHERE id = ?`)

    let migrated = 0
    for (const row of rows.iterate() as IterableIterator<{ id: string; cover: string }>) {
      const parsed = /^data:([^;]+);base64,(.+)$/s.exec(row.cover)
      if (!parsed) continue
      const buf = Buffer.from(parsed[2], 'base64')
      if (!buf.length) continue
      const ext = COVER_EXT_BY_MIME[parsed[1]] || '.jpg'
      const name = `${createHash('sha1').update(row.id).digest('hex')}${ext}`
      try {
        await fs.writeFile(path.join(COVERS_DIR, name), buf)
        update.run(name, row.id)
        migrated++
      } catch {
        // Keep the inline cover on failure; migration is best-effort.
      }
    }
    if (migrated > 0) logInfo(`Migrated ${migrated} inline covers to disk`)
  } catch {
    /* best-effort */
  }
}

async function saveSingleTrack(
  t: ParsedTrack,
  coverPath: string | null = null
): Promise<SavedTrack | null> {
  try {
    const targetPath = t.sourcePath
    const trackRecord = {
      id: targetPath,
      filename: t.filename,
      filepath: targetPath,
      title: t.title,
      artist: t.artist,
      album: t.album,
      duration: t.duration,
      cover: t.cover,
      lyrics: t.lyrics,
      lyrics_offset: t.lyrics_offset ?? 0,
      added_at: Date.now(),
      cover_path: coverPath
    }

    db.prepare(
      `
      INSERT OR REPLACE INTO tracks (id, filename, filepath, title, artist, album, duration, cover, lyrics, lyrics_offset, added_at, cover_path)
      VALUES (@id, @filename, @filepath, @title, @artist, @album, @duration, @cover, @lyrics, @lyrics_offset, @added_at, @cover_path)
    `
    ).run(trackRecord)

    return trackRecord
  } catch {
    return null
  }
}

// ----------------------------------------------------
// IPC HANDLERS
// ----------------------------------------------------

async function showOpenDialog(
  event: Electron.IpcMainInvokeEvent,
  options: Electron.OpenDialogOptions
): Promise<Electron.OpenDialogReturnValue> {
  const win = BrowserWindow.fromWebContents(event.sender) ?? mainWindow
  return win ? dialog.showOpenDialog(win, options) : dialog.showOpenDialog(options)
}

async function showSaveDialog(
  event: Electron.IpcMainInvokeEvent,
  options: Electron.SaveDialogOptions
): Promise<Electron.SaveDialogReturnValue> {
  const win = BrowserWindow.fromWebContents(event.sender) ?? mainWindow
  return win ? dialog.showSaveDialog(win, options) : dialog.showSaveDialog(options)
}

ipcMain.handle('library:get', () => {
  return db.prepare('SELECT * FROM tracks ORDER BY added_at DESC').all().map(toTrackView)
})

ipcMain.handle('library:parse-uploads', async (event) => {
  try {
    const { canceled, filePaths } = await showOpenDialog(event, {
      title: 'Select Media Files',
      properties: ['openFile', 'multiSelections'],
      filters: [
        {
          name: 'Media Files',
          extensions: [
            'mp3',
            'flac',
            'wav',
            'm4a',
            'ogg',
            'aac',
            'alac',
            'aiff',
            'mp4',
            'm4v',
            'webm',
            'mkv',
            'mov',
            'avi',
            'flv',
            'wmv',
            'ogv',
            'mpg',
            'mpeg',
            '3gp'
          ]
        }
      ]
    })

    if (canceled || filePaths.length === 0) return []

    const parsedTracks: ParsedTrack[] = []
    for (const sourcePath of filePaths) {
      const parsed = await parseAudioFile(sourcePath)
      if (parsed) parsedTracks.push(parsed)
    }
    return parsedTracks
  } catch (err) {
    console.error('Failed to open file dialog:', err)
    return []
  }
})

ipcMain.handle('library:parse-folder', async (event) => {
  try {
    const { canceled, filePaths } = await showOpenDialog(event, {
      title: 'Select Music Folder',
      properties: ['openDirectory', 'multiSelections']
    })

    if (canceled || filePaths.length === 0) return []

    const parsedTracks: ParsedTrack[] = []
    for (const folderPath of filePaths) {
      const allFiles = await walkDir(folderPath)
      const mediaFiles = allFiles.filter((f) => MEDIA_EXTS.has(path.extname(f).toLowerCase()))

      for (const sourcePath of mediaFiles) {
        // Covers are skipped here (and backfilled when the user saves) so that
        // scanning a big library can never exhaust memory holding every cover.
        const parsed = await parseAudioFile(sourcePath, { skipCovers: true })
        if (parsed) parsedTracks.push(parsed)
      }
    }
    return parsedTracks
  } catch (err) {
    logError('Failed to scan folder', err)
    console.error('Failed to scan folder:', err)
    return []
  }
})

ipcMain.handle('library:parse-paths', async (_, paths: string[]) => {
  if (!Array.isArray(paths) || paths.length === 0) return []

  let scannedDir = false
  const files: string[] = []
  for (const p of paths) {
    const st = await fs.stat(p).catch(() => null)
    if (!st) continue
    if (st.isDirectory()) {
      scannedDir = true
      files.push(...(await walkDir(p)))
    } else {
      files.push(p)
    }
  }

  const parsedTracks: ParsedTrack[] = []
  // Defer covers for folder scans and large batches (bounded memory); small
  // drags of individual files keep instant cover previews.
  const skipCovers = scannedDir || files.length > 50
  for (const sourcePath of files) {
    if (!MEDIA_EXTS.has(path.extname(sourcePath).toLowerCase())) continue
    const parsed = await parseAudioFile(sourcePath, { skipCovers })
    if (parsed) parsedTracks.push(parsed)
  }
  return parsedTracks
})

ipcMain.handle('library:select-cover', async (event) => {
  try {
    const { canceled, filePaths } = await showOpenDialog(event, {
      title: 'Select Cover Image',
      properties: ['openFile'],
      filters: [{ name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'webp', 'avif'] }]
    })

    if (canceled || filePaths.length === 0) return null

    const imagePath = filePaths[0]
    const imageBuffer = await fs.readFile(imagePath)
    const ext = path.extname(imagePath).replace('.', '').toLowerCase()
    const mimeType = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : `image/${ext}`
    return `data:${mimeType};base64,${imageBuffer.toString('base64')}`
  } catch {
    return null
  }
})

ipcMain.handle('library:save-tracks', async (_, tracks: ParsedTrack[]) => {
  const saved: SavedTrack[] = []
  for (const t of tracks) {
    // Persist imported or embedded covers to disk so large base64 strings
    // never sit in SQLite or travel back over IPC.
    let coverPath: string | null = null
    let trackToSave = t
    if (t.cover && /^data:image\//i.test(t.cover)) {
      coverPath = await persistCoverDataUrl(t.sourcePath, t.cover)
      if (coverPath) trackToSave = { ...t, cover: '' }
    } else if (!t.cover) {
      coverPath = await persistCover(t.sourcePath, t.sourcePath)
    }
    const rec = await saveSingleTrack(trackToSave, coverPath)
    if (rec) saved.push(toTrackView(rec) as unknown as SavedTrack)
  }
  return saved
})

ipcMain.handle('library:delete-track', async (_, trackId: string) => {
  try {
    const existing = db.prepare('SELECT cover_path FROM tracks WHERE id = ?').get(trackId) as
      { cover_path?: string | null } | undefined
    db.prepare('DELETE FROM playlist_tracks WHERE track_id = ?').run(trackId)
    db.prepare('DELETE FROM tracks WHERE id = ?').run(trackId)
    if (existing?.cover_path) {
      try {
        await fs.unlink(path.join(COVERS_DIR, existing.cover_path))
      } catch {
        // Orphaned cover files are harmless.
      }
    }
    return true
  } catch {
    return false
  }
})

ipcMain.handle('library:prune-missing', async () => {
  try {
    const rows = db.prepare('SELECT id, filepath, cover_path FROM tracks').all() as Array<{
      id: string
      filepath: string
      cover_path?: string | null
    }>
    const missing: typeof rows = []
    for (const row of rows) {
      try {
        await fs.access(row.filepath)
      } catch {
        missing.push(row)
      }
    }
    if (missing.length > 0) {
      const delPl = db.prepare('DELETE FROM playlist_tracks WHERE track_id = ?')
      const delTr = db.prepare('DELETE FROM tracks WHERE id = ?')
      const pruneTx = db.transaction((items: typeof rows) => {
        for (const item of items) {
          delPl.run(item.id)
          delTr.run(item.id)
        }
      })
      pruneTx(missing)
      for (const item of missing) {
        if (item.cover_path) {
          try {
            await fs.unlink(path.join(COVERS_DIR, item.cover_path))
          } catch {
            // Orphaned cover files are harmless.
          }
        }
      }
    }
    return { removedIds: missing.map((m) => m.id), checked: rows.length }
  } catch {
    return { removedIds: [], checked: 0 }
  }
})

ipcMain.handle('library:pick-folder', async (event) => {
  try {
    const { canceled, filePaths } = await showOpenDialog(event, {
      title: 'Select Watched Music Folder',
      properties: ['openDirectory']
    })
    if (canceled || filePaths.length === 0) return null
    return filePaths[0]
  } catch {
    return null
  }
})

ipcMain.handle('library:sync-folders', async (_, folders: string[]) => {
  if (!Array.isArray(folders) || folders.length === 0) {
    return { added: [], scannedFolders: 0 }
  }
  try {
    const existingRows = db.prepare('SELECT id FROM tracks').all() as Array<{ id: string }>
    const existingIds = new Set(existingRows.map((r) => r.id))
    const seen = new Set<string>()
    const added: SavedTrack[] = []
    let scannedFolders = 0

    for (const folder of folders) {
      if (typeof folder !== 'string' || !folder) continue
      const st = await fs.stat(folder).catch(() => null)
      if (!st || !st.isDirectory()) continue
      scannedFolders++
      const allFiles = await walkDir(folder)
      for (const sourcePath of allFiles) {
        if (!MEDIA_EXTS.has(path.extname(sourcePath).toLowerCase())) continue
        if (existingIds.has(sourcePath) || seen.has(sourcePath)) continue
        seen.add(sourcePath)
        const parsed = await parseAudioFile(sourcePath, { skipCovers: true })
        if (!parsed) continue
        const coverPath = await persistCover(parsed.sourcePath, parsed.sourcePath)
        const rec = await saveSingleTrack(parsed, coverPath)
        if (rec) added.push(toTrackView(rec) as unknown as SavedTrack)
      }
    }

    return { added, scannedFolders }
  } catch (err) {
    logError('Failed to sync watched folders', err)
    return { added: [], scannedFolders: 0 }
  }
})

ipcMain.handle('discover:ytdlp-status', async () => {
  const bin = await getYtDlpPath(BIN_DIR)
  return { installed: Boolean(bin) }
})

ipcMain.handle('discover:install-ytdlp', async () => {
  try {
    await installYtDlp(BIN_DIR)
    return { installed: true }
  } catch (err) {
    logError('Failed to install yt-dlp', err)
    return { installed: false, error: err instanceof Error ? err.message : String(err) }
  }
})

ipcMain.handle('discover:trending', async () => {
  try {
    return await fetchAudiusTrending(24)
  } catch (err) {
    logError('Discover trending failed', err)
    return []
  }
})

ipcMain.handle(
  'discover:search',
  async (
    _,
    {
      query,
      source,
      kind
    }: { query: string; source?: 'youtube' | 'audius' | 'archive'; kind?: 'songs' | 'playlists' }
  ) => {
    try {
      trackEvent('discover_search', { source: source || 'audius', kind: kind || 'songs' })
      if (source === 'youtube') {
        const ytDlp = await getYtDlpPath(BIN_DIR)
        if (!ytDlp) return []
        if (kind === 'playlists') {
          return await searchYouTubePlaylists(query, ytDlp, 16)
        }
        return await searchYouTube(query, ytDlp, 18)
      }
      if (source === 'archive') {
        return await searchArchive(query, 20)
      }
      return await searchAudius(query, 28)
    } catch (err) {
      logError('Discover search failed', err)
      return []
    }
  }
)

ipcMain.handle('artwork:search', async (_, query: string, limit = 12) => {
  const clean = typeof query === 'string' ? query.trim() : ''
  if (!clean) return []
  try {
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(clean)}&entity=song&limit=${Math.min(25, Math.max(1, Number(limit) || 12))}`
    const res = await fetch(url, {
      headers: { 'User-Agent': `omus/${app.getVersion()} (Desktop Music Player)` },
      signal: AbortSignal.timeout(10_000)
    })
    if (!res.ok) return []
    const data = (await res.json()) as {
      results?: Array<{
        trackId?: number
        collectionId?: number
        trackName?: string
        artistName?: string
        collectionName?: string
        artworkUrl100?: string
      }>
    }
    if (!Array.isArray(data?.results)) return []
    const seen = new Set<string>()
    const out: Array<{
      id: string
      title: string
      artist: string
      album: string
      artworkUrl: string
    }> = []
    for (const item of data.results) {
      const rawArt = item.artworkUrl100 || ''
      if (!rawArt) continue
      const hiRes = rawArt.replace(/\/\d+x\d+bb\./i, '/600x600bb.')
      if (seen.has(hiRes)) continue
      seen.add(hiRes)
      out.push({
        id: String(item.trackId || item.collectionId || hiRes),
        title: item.trackName || '',
        artist: item.artistName || '',
        album: item.collectionName || '',
        artworkUrl: hiRes
      })
    }
    return out
  } catch (err) {
    logError('Artwork search failed', err)
    return []
  }
})

ipcMain.handle('artwork:fetch-data-url', async (_, imageUrl: string) => {
  if (!imageUrl || typeof imageUrl !== 'string' || !/^https?:\/\//i.test(imageUrl)) {
    return ''
  }
  try {
    const res = await fetch(imageUrl, {
      headers: { 'User-Agent': `omus/${app.getVersion()} (Desktop Music Player)` },
      signal: AbortSignal.timeout(10_000)
    })
    if (!res.ok) return imageUrl
    const mime = (res.headers.get('content-type') || 'image/jpeg').split(';')[0].trim()
    if (!mime.startsWith('image/')) return imageUrl
    const len = Number(res.headers.get('content-length') || 0)
    if (len > 10 * 1024 * 1024) return imageUrl
    const buf = Buffer.from(await res.arrayBuffer())
    if (buf.length === 0 || buf.length > 10 * 1024 * 1024) return imageUrl
    return `data:${mime};base64,${buf.toString('base64')}`
  } catch (err) {
    logError('Artwork fetch failed', err)
    return imageUrl
  }
})

ipcMain.handle('discover:preview-url', async (_, item: DiscoverItem) => {
  try {
    const ytDlp = item.source === 'youtube' ? await getYtDlpPath(BIN_DIR) : null
    return await resolvePreviewUrl(item, ytDlp)
  } catch (err) {
    logError('Discover preview-url failed', err)
    return null
  }
})

ipcMain.handle('discover:playlist-items', async (_, playlistId: string) => {
  try {
    const ytDlp = await getYtDlpPath(BIN_DIR)
    if (!ytDlp) return []
    return await fetchYouTubePlaylistTracks(playlistId, ytDlp, 60)
  } catch (err) {
    logError('Discover playlist-items failed', err)
    return []
  }
})

const activeDownloadCancels = new Map<string, () => void>()

ipcMain.handle('discover:cancel', (_, id: string) => {
  const cancel = activeDownloadCancels.get(id)
  if (!cancel) return false
  cancel()
  activeDownloadCancels.delete(id)
  return true
})

ipcMain.handle('discover:convertToAudio', async (_event, inputPath: string) => {
  if (!inputPath || typeof inputPath !== 'string') {
    return { ok: false, error: 'Invalid file path.' }
  }
  const ffmpeg = await getFfmpegPath(BIN_DIR)
  if (!ffmpeg) {
    return {
      ok: false,
      error: 'ffmpeg was not found on your system. You can still play the downloaded file directly.'
    }
  }
  try {
    const newPath = await convertVideoToAudio(inputPath, ffmpeg)
    trackEvent('feature_used', { feature: 'video_to_audio', status: 'ok' })
    return { ok: true, filepath: newPath }
  } catch (err) {
    trackEvent('app_error', { area: 'video_to_audio' })
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to convert video to audio.'
    }
  }
})

ipcMain.handle('discover:download', async (event, item: DiscoverItem) => {
  const sendProgress = (
    stage: 'resolving' | 'downloading' | 'importing',
    percent: number
  ): void => {
    if (!event.sender.isDestroyed()) {
      event.sender.send('discover:progress', { id: item.id, stage, percent })
    }
  }

  const controller = new AbortController()
  activeDownloadCancels.set(item.id, () => controller.abort())

  try {
    sendProgress('resolving', 0)
    await fs.mkdir(MUSIC_STORE_PATH, { recursive: true })
    await fs.mkdir(COVERS_DIR, { recursive: true })

    const cleaned = cleanTrackMetadata(item.title, item.artist)
    const cleanTitle = cleaned.title || item.title
    const cleanArtist = cleaned.artist || item.artist
    const stem = sanitizeFilename(`${cleanArtist} - ${cleanTitle}`)
    let destPath = ''

    if (item.source === 'youtube') {
      const ytDlp = await getYtDlpPath(BIN_DIR)
      if (!ytDlp) {
        throw new Error('yt-dlp is not installed')
      }
      const uniqueSuffix = createHash('sha1')
        .update(`${item.source}:${item.id}`)
        .digest('hex')
        .slice(0, 6)
      const ytStem = (await fs.stat(path.join(MUSIC_STORE_PATH, `${stem}.m4a`)).catch(() => null))
        ? `${stem} (${uniqueSuffix})`
        : stem
      try {
        destPath = await downloadYouTubeAudio(
          item,
          ytDlp,
          MUSIC_STORE_PATH,
          ytStem,
          (pct) => {
            sendProgress('downloading', pct)
          },
          (killChild) => {
            activeDownloadCancels.set(item.id, () => {
              controller.abort()
              killChild()
            })
          }
        )
      } catch (ytErr) {
        if (controller.signal.aborted) throw ytErr
        // Fallback: if yt-dlp direct download failed (e.g. 403/SABR), download the exact stream URL used by Preview.
        const previewStreamUrl = await resolvePreviewUrl(item, ytDlp)
        if (!previewStreamUrl) throw ytErr
        const mimeParam = (() => {
          try {
            return new URL(previewStreamUrl).searchParams.get('mime') || ''
          } catch {
            return ''
          }
        })().toLowerCase()
        const ext = mimeParam.includes('webm')
          ? '.webm'
          : mimeParam.includes('video/mp4')
            ? '.mp4'
            : '.m4a'
        destPath = path.join(MUSIC_STORE_PATH, `${ytStem}${ext}`)
        await downloadAudioFile(
          previewStreamUrl,
          destPath,
          (pct) => {
            sendProgress('downloading', pct)
          },
          controller.signal
        )
      }
    } else {
      const resolved = await resolveDownloadUrl(item)
      if (!resolved) {
        throw new Error('No playable audio stream found for this item')
      }

      destPath = path.join(MUSIC_STORE_PATH, `${stem}${resolved.ext}`)
      const existingOnDisk = await fs.stat(destPath).catch(() => null)
      if (existingOnDisk) {
        const suffix = createHash('sha1')
          .update(`${item.source}:${item.id}`)
          .digest('hex')
          .slice(0, 6)
        destPath = path.join(MUSIC_STORE_PATH, `${stem} (${suffix})${resolved.ext}`)
      }

      await downloadAudioFile(
        resolved.url,
        destPath,
        (pct) => {
          sendProgress('downloading', pct)
        },
        controller.signal
      )
    }

    if (controller.signal.aborted) {
      if (destPath) await fs.unlink(destPath).catch(() => {})
      return null
    }

    sendProgress('importing', 100)
    const parsed = await parseAudioFile(destPath, { skipCovers: true })
    const duration = parsed?.duration || item.duration || 0
    const title = cleanTitle || parsed?.title || stem
    const artist = cleanArtist || parsed?.artist || ''
    const album = item.album || parsed?.album || ''

    const [coverPathFromUrl, lyrics] = await Promise.all([
      downloadCoverToDir(item.artworkUrl, destPath, COVERS_DIR),
      fetchLrclibLyrics(artist, title, duration)
    ])
    const coverPath = coverPathFromUrl ?? (await persistCover(destPath, destPath))

    const rec = await saveSingleTrack(
      {
        sourcePath: destPath,
        filename: path.basename(destPath),
        title,
        artist,
        album,
        duration,
        cover: '',
        lyrics
      },
      coverPath
    )
    if (!rec) {
      trackEvent('discover_download', { source: item.source, status: 'failed' })
      return null
    }
    trackEvent('discover_download', { source: item.source, status: 'ok' })
    return toTrackView(rec) as unknown as SavedTrack
  } catch (err) {
    if (controller.signal.aborted) {
      return null
    }
    trackEvent('discover_download', { source: item.source, status: 'failed' })
    trackEvent('app_error', { area: 'discover_download' })
    logError('Discover download failed', err)
    throw err
  } finally {
    activeDownloadCancels.delete(item.id)
    if (!event.sender.isDestroyed()) {
      const win = BrowserWindow.fromWebContents(event.sender)
      if (win && !win.isDestroyed() && win.isFocused()) {
        event.sender.focus()
      }
    }
  }
})

ipcMain.handle(
  'library:update-track-lyrics',
  async (_, { trackId, lyrics }: { trackId: string; lyrics: string }) => {
    try {
      db.prepare('UPDATE tracks SET lyrics = ? WHERE id = ?').run(lyrics, trackId)
      return true
    } catch {
      return false
    }
  }
)

ipcMain.handle(
  'track:update-lyric-offset',
  async (_, { trackId, offsetMs }: { trackId: string; offsetMs: number }) => {
    try {
      db.prepare('UPDATE tracks SET lyrics_offset = ? WHERE id = ?').run(
        Math.round(offsetMs) || 0,
        trackId
      )
      return true
    } catch {
      return false
    }
  }
)

ipcMain.handle(
  'library:update-track-metadata',
  async (
    _,
    trackData: {
      id: string
      title?: string
      artist?: string
      album?: string
      lyrics?: string
      cover?: string
    }
  ) => {
    try {
      const existing = db
        .prepare('SELECT cover_path FROM tracks WHERE id = ?')
        .get(trackData.id) as { cover_path?: string | null } | undefined
      const sets: string[] = []
      const vals: unknown[] = []
      const textFields = ['title', 'artist', 'album', 'lyrics'] as const
      for (const f of textFields) {
        if (trackData[f] !== undefined) {
          sets.push(`${f} = ?`)
          vals.push(trackData[f])
        }
      }
      let oldCoverToDelete: string | null = null
      if (trackData.cover !== undefined) {
        if (/^data:image\//i.test(trackData.cover)) {
          const newName = await persistCoverDataUrl(trackData.id, trackData.cover)
          if (newName) {
            sets.push('cover = ?')
            vals.push('')
            sets.push('cover_path = ?')
            vals.push(newName)
            if (existing?.cover_path && existing.cover_path !== newName) {
              oldCoverToDelete = existing.cover_path
            }
          } else {
            sets.push('cover = ?')
            vals.push(trackData.cover)
            sets.push('cover_path = ?')
            vals.push(null)
            oldCoverToDelete = existing?.cover_path || null
          }
        } else if (trackData.cover === '') {
          sets.push('cover = ?')
          vals.push('')
          sets.push('cover_path = ?')
          vals.push(null)
          oldCoverToDelete = existing?.cover_path || null
        } else if (!/^omus-cover:\/\//i.test(trackData.cover)) {
          sets.push('cover = ?')
          vals.push(trackData.cover)
          sets.push('cover_path = ?')
          vals.push(null)
          oldCoverToDelete = existing?.cover_path || null
        }
      }
      if (sets.length === 0) return false
      db.prepare(`UPDATE tracks SET ${sets.join(', ')} WHERE id = ?`).run(...vals, trackData.id)
      if (oldCoverToDelete) {
        await fs.unlink(path.join(COVERS_DIR, oldCoverToDelete)).catch(() => {})
      }
      return true
    } catch {
      return false
    }
  }
)

ipcMain.handle('library:reveal-in-explorer', async (_, filepath: string) => {
  try {
    if (filepath) {
      shell.showItemInFolder(filepath)
      return true
    }
    return false
  } catch {
    return false
  }
})

ipcMain.handle('app:open-external', async (_, url: string) => {
  try {
    if (typeof url === 'string' && /^https?:\/\//.test(url)) {
      await shell.openExternal(url)
      return true
    }
    return false
  } catch {
    return false
  }
})

// App version for the settings footer (the renderer must never import 'electron').
ipcMain.handle('app:get-version', () => app.getVersion())

ipcMain.handle('playlists:get', () => {
  return db.prepare('SELECT * FROM playlists ORDER BY created_at DESC').all()
})

ipcMain.handle('playlists:create', (_, name: string) => {
  const playlist = {
    id: `pl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name,
    created_at: Date.now(),
    cover_type: 'auto'
  }
  db.prepare(
    'INSERT INTO playlists (id, name, created_at, cover_type) VALUES (@id, @name, @created_at, @cover_type)'
  ).run(playlist)
  return playlist
})

ipcMain.handle('playlists:delete', (_, playlistId: string) => {
  try {
    db.prepare('DELETE FROM playlist_tracks WHERE playlist_id = ?').run(playlistId)
    db.prepare('DELETE FROM playlists WHERE id = ?').run(playlistId)
    return true
  } catch {
    return false
  }
})

ipcMain.handle(
  'playlists:add-track',
  (_, { playlistId, trackId }: { playlistId: string; trackId: string }) => {
    db.prepare(
      'INSERT OR IGNORE INTO playlist_tracks (playlist_id, track_id, added_at) VALUES (?, ?, ?)'
    ).run(playlistId, trackId, Date.now())
  }
)

ipcMain.handle(
  'playlists:remove-track',
  (_, { playlistId, trackId }: { playlistId: string; trackId: string }) => {
    db.prepare('DELETE FROM playlist_tracks WHERE playlist_id = ? AND track_id = ?').run(
      playlistId,
      trackId
    )
  }
)

ipcMain.handle('playlists:get-tracks', (_, playlistId: string) => {
  return db
    .prepare(
      `
    SELECT t.* FROM tracks t
    JOIN playlist_tracks pt ON t.id = pt.track_id
    WHERE pt.playlist_id = ?
    ORDER BY pt.added_at ASC
  `
    )
    .all(playlistId)
    .map(toTrackView)
})

ipcMain.handle(
  'playlists:reorder-tracks',
  async (_, { playlistId, trackIds }: { playlistId: string; trackIds: string[] }) => {
    try {
      db.transaction(() => {
        db.prepare('DELETE FROM playlist_tracks WHERE playlist_id = ?').run(playlistId)
        const insert = db.prepare(
          'INSERT INTO playlist_tracks (playlist_id, track_id, added_at) VALUES (?, ?, ?)'
        )
        let time = Date.now()
        for (const trackId of trackIds) {
          insert.run(playlistId, trackId, time++)
        }
      })()
      return true
    } catch {
      return false
    }
  }
)

ipcMain.handle('playlists:update', (_, id: string, data: Record<string, unknown>) => {
  try {
    const allowed = ['name', 'cover_type', 'cover_image', 'cover_gradient'] as const
    const sets: string[] = []
    const vals: unknown[] = []
    for (const k of allowed) {
      if (data && data[k] !== undefined) {
        sets.push(`${k} = ?`)
        vals.push(data[k])
      }
    }
    if (sets.length === 0) return false
    const stmt = db.prepare(`UPDATE playlists SET ${sets.join(', ')} WHERE id = ?`)
    stmt.run(...vals, id)
    return true
  } catch {
    return false
  }
})

ipcMain.handle('playlists:covers', () => {
  const pls = db.prepare('SELECT id FROM playlists').all() as { id: string }[]
  const map: Record<string, string[]> = {}
  for (const pl of pls) {
    const rows = db
      .prepare(
        `
      SELECT t.cover, t.cover_path FROM tracks t
      JOIN playlist_tracks pt ON t.id = pt.track_id
      WHERE pt.playlist_id = ? AND (
        (t.cover IS NOT NULL AND t.cover != '') OR
        (t.cover_path IS NOT NULL AND t.cover_path != '')
      )
      LIMIT 4
    `
      )
      .all(pl.id) as { cover: string; cover_path?: string | null }[]
    map[pl.id] = rows.map((r) => toTrackView(r).cover as string)
  }
  return map
})

ipcMain.handle('playlists:counts', () => {
  const pls = db.prepare('SELECT id FROM playlists').all() as { id: string }[]
  const rows = db
    .prepare('SELECT playlist_id, COUNT(*) AS cnt FROM playlist_tracks GROUP BY playlist_id')
    .all() as { playlist_id: string; cnt: number }[]
  const map: Record<string, number> = {}
  for (const pl of pls) map[pl.id] = 0
  for (const r of rows) map[r.playlist_id] = r.cnt
  return map
})

ipcMain.handle('playlists:export', async (event, playlistId: string) => {
  try {
    const pl = db.prepare('SELECT * FROM playlists WHERE id = ?').get(playlistId) as
      { name: string } | undefined
    if (!pl) return false
    const rows = db
      .prepare(
        `
      SELECT t.filepath FROM tracks t
      JOIN playlist_tracks pt ON t.id = pt.track_id
      WHERE pt.playlist_id = ?
      ORDER BY pt.added_at ASC
    `
      )
      .all(playlistId) as { filepath: string }[]
    const safeName = pl.name.replace(/[\\/:*?"<>|]/g, '_') || 'Playlist'
    const { canceled, filePath } = await showSaveDialog(event, {
      title: 'Export Playlist',
      defaultPath: `${safeName}.m3u`,
      filters: [{ name: 'M3U Playlist', extensions: ['m3u', 'm3u8'] }]
    })
    if (canceled || !filePath) return false
    const lines = ['#EXTM3U']
    for (const t of rows) {
      lines.push(`#EXTINF:-1,${path.basename(t.filepath)}`)
      lines.push(t.filepath)
    }
    await fs.writeFile(filePath, lines.join('\n'), 'utf-8')
    return true
  } catch {
    return false
  }
})

ipcMain.handle('playlists:import-m3u', async (event) => {
  try {
    const { canceled, filePaths } = await showOpenDialog(event, {
      title: 'Import M3U Playlist',
      properties: ['openFile'],
      filters: [{ name: 'M3U Playlist', extensions: ['m3u', 'm3u8'] }]
    })

    if (canceled || filePaths.length === 0) return null

    const m3uPath = filePaths[0]
    const playlistName = path.parse(m3uPath).name || 'Imported Playlist'
    const content = await fs.readFile(m3uPath, 'utf-8')
    const lines = content.split(/\r?\n/)
    const audioPaths: string[] = []

    for (let line of lines) {
      line = line.trim()
      if (!line || line.startsWith('#')) continue
      const resolved = path.isAbsolute(line) ? line : path.resolve(path.dirname(m3uPath), line)
      if (MEDIA_EXTS.has(path.extname(resolved).toLowerCase())) {
        audioPaths.push(resolved)
      }
    }

    const playlist = {
      id: `pl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: playlistName,
      created_at: Date.now(),
      cover_type: 'auto'
    }
    db.prepare(
      'INSERT INTO playlists (id, name, created_at, cover_type) VALUES (@id, @name, @created_at, @cover_type)'
    ).run(playlist)

    for (const p of audioPaths) {
      let track = db.prepare('SELECT id FROM tracks WHERE filepath = ?').get(p) as
        { id: string } | undefined
      if (!track) {
        const parsed = await parseAudioFile(p, { skipCovers: true })
        if (parsed) {
          const coverPath = await persistCover(parsed.sourcePath, parsed.sourcePath)
          const saved = await saveSingleTrack(parsed, coverPath)
          if (saved) track = { id: saved.id }
        }
      }
      if (track) {
        db.prepare(
          'INSERT OR IGNORE INTO playlist_tracks (playlist_id, track_id, added_at) VALUES (?, ?, ?)'
        ).run(playlist.id, track.id, Date.now())
      }
    }

    return playlist
  } catch {
    return null
  }
})

ipcMain.handle('settings:get', async () => {
  try {
    const raw = await fs.readFile(SETTINGS_PATH, 'utf-8')
    return JSON.parse(raw)
  } catch {
    return null
  }
})

ipcMain.handle('settings:set', async (_, settings: unknown) => {
  try {
    await writeSettingsAtomic(JSON.stringify(settings, null, 2))
    return true
  } catch {
    return false
  }
})

ipcMain.on('settings:set-sync', (_event, settings: unknown) => {
  try {
    writeSettingsAtomicSync(JSON.stringify(settings, null, 2))
  } catch {
    /* non-fatal */
  }
})

// ---- Settings config export/import (.ocfg) ---------------------------------
// A .ocfg file is the compressed settings.json: every persisted knob (theme,
// EQ, lyrics styling, play counts, …) packed into one tiny shareable file.
// Library media and playlists intentionally stay out — they live in the DB.
ipcMain.handle('settings:export-config', async (event) => {
  try {
    const raw = await fs.readFile(SETTINGS_PATH, 'utf-8')
    const settings = JSON.parse(raw) as unknown
    if (!settings || typeof settings !== 'object' || Array.isArray(settings)) return false
    const { canceled, filePath } = await showSaveDialog(event, {
      title: 'Export omus Settings',
      defaultPath: 'omus-settings.ocfg',
      filters: [{ name: 'omus Config', extensions: ['ocfg'] }]
    })
    if (canceled || !filePath) return 'canceled'
    await fs.writeFile(filePath, encodeOcfg(settings as Record<string, unknown>))
    logInfo(`Settings exported to ${filePath}`)
    return true
  } catch (err) {
    logError('settings:export-config failed', err)
    return false
  }
})

ipcMain.handle('settings:import-config', async (event) => {
  try {
    const { canceled, filePaths } = await showOpenDialog(event, {
      title: 'Import omus Settings',
      properties: ['openFile'],
      filters: [{ name: 'omus Config', extensions: ['ocfg'] }]
    })
    if (canceled || filePaths.length === 0) return null
    const buf = await fs.readFile(filePaths[0])
    const settings = decodeOcfg(buf)
    if (!settings) return 'invalid'
    await writeSettingsAtomic(JSON.stringify(settings, null, 2))
    logInfo(`Settings imported from ${filePaths[0]}`)
    return settings
  } catch (err) {
    logError('settings:import-config failed', err)
    return 'invalid'
  }
})

ipcMain.handle('theme:export-omth', async (event, theme: OmthTheme) => {
  try {
    const slug =
      String(theme?.name || 'theme')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'theme'
    const { canceled, filePath } = await showSaveDialog(event, {
      title: 'Export omus Theme',
      defaultPath: `${slug}.omth`,
      filters: [{ name: 'omus Theme', extensions: ['omth'] }]
    })
    if (canceled || !filePath) return 'canceled'
    await fs.writeFile(filePath, encodeOmth(theme))
    logInfo(`Theme exported to ${filePath}`)
    return true
  } catch (err) {
    logError('theme:export-omth failed', err)
    return false
  }
})

ipcMain.handle('theme:import-omth', async (event) => {
  try {
    const { canceled, filePaths } = await showOpenDialog(event, {
      title: 'Import omus Theme',
      properties: ['openFile'],
      filters: [{ name: 'omus Theme', extensions: ['omth', 'json'] }]
    })
    if (canceled || filePaths.length === 0) return null
    const buf = await fs.readFile(filePaths[0])
    const decoded = decodeOmth(buf)
    if (!decoded) return 'invalid'
    logInfo(`Theme imported from ${filePaths[0]}`)
    return decoded
  } catch (err) {
    logError('theme:import-omth failed', err)
    return 'invalid'
  }
})

ipcMain.handle('theme:consume-pending-omth', async () => {
  const filePath = pendingOmthPath
  pendingOmthPath = null
  if (!filePath) return null
  try {
    const buf = await fs.readFile(filePath)
    return decodeOmth(buf)
  } catch (err) {
    logError('theme:consume-pending-omth failed', err)
    return null
  }
})

ipcMain.handle('settings:consume-pending-ocfg', async () => {
  const filePath = pendingOcfgPath
  pendingOcfgPath = null
  if (!filePath) return null
  return applyOcfgFile(filePath)
})

ipcMain.on('updates:check', () => {
  void checkForUpdates(mainWindow, true)
})

// ----------------------------------------------------
// WINDOW CONTROLS
// ----------------------------------------------------
ipcMain.on('window:minimize', (event) => {
  BrowserWindow.fromWebContents(event.sender)?.minimize()
})

ipcMain.on('window:close', (event) => {
  BrowserWindow.fromWebContents(event.sender)?.close()
})

ipcMain.handle('window:toggle-maximize', (event) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  if (!win) return false
  if (win.isMaximized()) win.unmaximize()
  else win.maximize()
  return win.isMaximized()
})

ipcMain.handle('window:is-maximized', (event) => {
  return BrowserWindow.fromWebContents(event.sender)?.isMaximized() ?? false
})

// ----------------------------------------------------
// MINI PLAYER MODE
// ----------------------------------------------------
function enterMiniMode(win: BrowserWindow): void {
  if (miniModeActive || win.isDestroyed()) return

  wasMaximizedBeforeMini = win.isMaximized()
  if (wasMaximizedBeforeMini) win.unmaximize()
  normalBounds = win.getBounds()

  const workArea = screen.getDisplayMatching(normalBounds).workArea
  const x = workArea.x + workArea.width - MINI_DEFAULT_W - 12
  const y = workArea.y + workArea.height - MINI_DEFAULT_H - 12

  miniModeActive = true
  win.setMinimumSize(260, 76)
  win.setAlwaysOnTop(true, 'floating')
  win.setMaximizable(false)
  win.setFullScreenable(false)
  win.setBounds({ x, y, width: MINI_DEFAULT_W, height: MINI_DEFAULT_H }, false)
  win.setResizable(false)
  win.webContents.send('window:mini-mode', true)
}

function exitMiniMode(win: BrowserWindow): void {
  if (!miniModeActive || win.isDestroyed()) return
  miniModeActive = false

  win.setOpacity(1)
  win.setMinimumSize(NORMAL_MIN_W, NORMAL_MIN_H)
  win.setAlwaysOnTop(false)
  win.setResizable(true)
  win.setMaximizable(true)
  win.setFullScreenable(true)
  if (normalBounds) win.setBounds(normalBounds, false)
  normalBounds = null
  if (wasMaximizedBeforeMini) win.maximize()
  wasMaximizedBeforeMini = false
  win.webContents.send('window:mini-mode', false)
}

ipcMain.handle('window:enter-mini', (event) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  if (win) enterMiniMode(win)
})

ipcMain.handle('window:exit-mini', (event) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  if (win) exitMiniMode(win)
})

ipcMain.handle('window:set-mini-size', (event, width: number, height: number) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  if (!miniModeActive || !win || win.isDestroyed()) return
  const w = Math.max(260, Math.min(480, Math.round(width)))
  const h = Math.max(76, Math.min(320, Math.round(height)))
  const bounds = win.getBounds()
  const workArea = screen.getDisplayMatching(bounds).workArea
  const rawX = bounds.x + bounds.width - w
  const rawY = bounds.y + bounds.height - h
  const x = Math.max(workArea.x, Math.min(workArea.x + workArea.width - w, rawX))
  const y = Math.max(workArea.y, Math.min(workArea.y + workArea.height - h, rawY))
  win.setResizable(true)
  win.setBounds({ x, y, width: w, height: h }, false)
  win.setResizable(false)
})

ipcMain.handle('window:set-mini-opacity', (event, opacity: number) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  if (!miniModeActive || !win || win.isDestroyed()) return
  const clamped = Math.max(0.25, Math.min(1, Number(opacity) || 1))
  win.setOpacity(clamped)
})

ipcMain.on('window:move-mini', (event, x: number, y: number) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  if (!miniModeActive || !win || win.isDestroyed()) return
  win.setPosition(Math.round(x), Math.round(y), false)
})

// ----------------------------------------------------
// DISCORD RICH PRESENCE
// ----------------------------------------------------
ipcMain.on('discord:update', (_event, activity: DiscordActivity) => {
  updateDiscordPresence(activity)
})

ipcMain.on('discord:clear', () => {
  clearDiscordPresence()
})

ipcMain.on('tray:set-minimize', (_event, enabled: boolean) => {
  minimizeToTray = Boolean(enabled)
})

ipcMain.on(
  'tray:update-state',
  (_event, state: { title?: string; artist?: string; isPlaying?: boolean }) => {
    trayState = {
      title: typeof state?.title === 'string' && state.title ? state.title : 'Nothing playing',
      artist: typeof state?.artist === 'string' ? state.artist : '',
      isPlaying: Boolean(state?.isPlaying)
    }
    createOrUpdateTray()
  }
)

// ----------------------------------------------------
// APP LIFECYCLE
// ----------------------------------------------------

// Cap Chromium's HTTP/media disk cache in AppData so previews & covers don't bloat it.
app.commandLine.appendSwitch('disk-cache-size', String(50 * 1024 * 1024))
app.commandLine.appendSwitch('media-cache-size', String(25 * 1024 * 1024))

app.whenReady().then(async () => {
  // A second launch lost the single-instance lock — never open a window.
  if (!gotSingleInstanceLock) return

  protocol.handle('omus-cover', async (request) => {
    try {
      const url = new URL(request.url)
      const rawName = url.searchParams.get('path')
      if (!rawName) {
        return new Response('Not found', { status: 404 })
      }
      const name = path.basename(decodeURIComponent(rawName))
      if (!name || name === '.' || name === '..') {
        return new Response('Forbidden', { status: 403 })
      }
      const coverFile = path.join(COVERS_DIR, name)
      if (path.resolve(coverFile) !== path.resolve(COVERS_DIR, name)) {
        return new Response('Forbidden', { status: 403 })
      }
      const stat = await fs.stat(coverFile)
      if (!stat.isFile()) {
        return new Response('Not found', { status: 404 })
      }
      const ext = path.extname(name).toLowerCase()
      const contentType =
        {
          '.jpg': 'image/jpeg',
          '.jpeg': 'image/jpeg',
          '.png': 'image/png',
          '.webp': 'image/webp',
          '.gif': 'image/gif',
          '.bmp': 'image/bmp',
          '.tif': 'image/tiff',
          '.avif': 'image/avif'
        }[ext] || 'application/octet-stream'
      const stream = createReadStream(coverFile)
      stream.on('error', () => stream.destroy())
      if ('signal' in request && request.signal) {
        request.signal.addEventListener('abort', () => stream.destroy(), { once: true })
      }
      const body = Readable.toWeb(stream) as unknown as BodyInit
      return new Response(body, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Content-Length': String(stat.size),
          'Cache-Control': 'public, max-age=31536000, immutable'
        }
      })
    } catch {
      return new Response('Cover error', { status: 500 })
    }
  })

  protocol.handle('omus-media', async (request) => {
    try {
      const url = new URL(request.url)
      const filePath = url.searchParams.get('path')
      if (!filePath) {
        return new Response('Not found', { status: 404 })
      }
      if (!path.isAbsolute(filePath) || !MEDIA_EXTS.has(path.extname(filePath).toLowerCase())) {
        return new Response('Forbidden', { status: 403 })
      }

      const stat = await fs.stat(filePath)
      if (!stat.isFile()) {
        return new Response('Not a file', { status: 404 })
      }
      const size = stat.size
      const contentType =
        MIME_BY_EXT[path.extname(filePath).toLowerCase()] || 'application/octet-stream'
      const baseHeaders: Record<string, string> = {
        'Accept-Ranges': 'bytes',
        'Content-Type': contentType
      }

      const rangeHeader = request.headers.get('range')
      if (rangeHeader) {
        const match = /bytes=(\d*)-(\d*)/.exec(rangeHeader)
        let start = match?.[1] && match[1] !== '' ? parseInt(match[1], 10) : 0
        let end = match?.[2] && match[2] !== '' ? parseInt(match[2], 10) : NaN
        if (isNaN(start) || start < 0) start = 0
        if (isNaN(end) || end < start || end >= size) end = size - 1
        if (start >= size) {
          return new Response(null, {
            status: 416,
            headers: { 'Content-Range': `bytes */${size}` }
          })
        }
        const chunkSize = end - start + 1
        const stream = createReadStream(filePath, { start, end })
        stream.on('error', () => stream.destroy())
        if ('signal' in request && request.signal) {
          request.signal.addEventListener('abort', () => stream.destroy(), { once: true })
        }
        const body = Readable.toWeb(stream) as unknown as BodyInit
        return new Response(body, {
          status: 206,
          headers: {
            ...baseHeaders,
            'Content-Length': String(chunkSize),
            'Content-Range': `bytes ${start}-${end}/${size}`
          }
        })
      }

      const stream = createReadStream(filePath)
      stream.on('error', () => stream.destroy())
      if ('signal' in request && request.signal) {
        request.signal.addEventListener('abort', () => stream.destroy(), { once: true })
      }
      const body = Readable.toWeb(stream) as unknown as BodyInit
      return new Response(body, {
        status: 200,
        headers: { ...baseHeaders, 'Content-Length': String(size) }
      })
    } catch {
      return new Response('Audio stream error', { status: 500 })
    }
  })

  try {
    await initStorage()
  } catch (err) {
    // Even a total storage failure (permissions, disk errors) must not leave
    // the user with a dead window — run the session on an in-memory DB.
    logError('initStorage failed — continuing with in-memory database', err as Error)
    db = db ?? new Database(':memory:')
    initDatabaseSchema(db)
  }
  createWindow()
  // Defer non-critical OS integration until after window creation starts loading
  setImmediate(() => {
    createOrUpdateTray()
    registerGlobalMediaShortcuts()
    logInfo(`App started (v${app.getVersion()}, ${process.platform}, userData=${USER_DATA_PATH})`)
  })

  // Move any legacy inline (base64) covers to disk in the background so large
  // upgraded libraries never ship megabyte-sized covers over IPC.
  setTimeout(() => {
    void migrateLegacyCoversToDisk()
  }, 500)

  ipcMain.on(
    'analytics:track',
    (_event, eventName: string, props?: Record<string, string | number | boolean>) => {
      if (typeof eventName === 'string' && eventName.trim()) {
        trackEvent(eventName.trim(), props)
      }
    }
  )

  ipcMain.on('analytics:set-enabled', (_event, enabled: boolean) => {
    setAnalyticsEnabled(Boolean(enabled))
  })

  trackEvent('app_started')

  setTimeout(() => {
    void checkForUpdates(mainWindow)
  }, 4000)
})

app.on('window-all-closed', () => {
  logInfo('All windows closed')
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

let analyticsFlushedOnQuit = false
app.on('will-quit', () => {
  try {
    globalShortcut.unregisterAll()
  } catch {
    /* non-fatal */
  }
  if (tray) {
    try {
      tray.destroy()
    } catch {
      /* non-fatal */
    }
    tray = null
  }
  try {
    db?.close()
  } catch {
    /* non-fatal */
  }
})

app.on('before-quit', (event) => {
  isQuitting = true
  logInfo('Quitting')
  destroyDiscordRPC()
  if (!analyticsFlushedOnQuit) {
    analyticsFlushedOnQuit = true
    event.preventDefault()
    trackEvent('app_ended')
    void flushAnalytics(1500).finally(() => {
      app.quit()
    })
  }
})
