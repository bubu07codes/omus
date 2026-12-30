import type {
  Track,
  PendingTrack,
  Playlist,
  Theme,
  DiscoverItem,
  DiscoverProgress
} from '../renderer/src/types'

export interface CustomAPI {
  getMediaUrl: (filepath: string) => string
  getLibrary: () => Promise<Track[]>
  parseUploads: () => Promise<PendingTrack[]>
  parseFolder: () => Promise<PendingTrack[]>
  parsePaths: (paths: string[]) => Promise<PendingTrack[]>
  getPathForFile: (file: File) => string
  selectCover: () => Promise<string | null>
  saveTracks: (tracks: PendingTrack[]) => Promise<Track[]>
  deleteTrack: (trackId: string) => Promise<boolean>
  pruneMissingTracks: () => Promise<{ removedIds: string[]; checked: number }>
  pickFolder: () => Promise<string | null>
  syncWatchedFolders: (folders: string[]) => Promise<{ added: Track[]; scannedFolders: number }>
  discoverTrending: () => Promise<DiscoverItem[]>
  discoverSearch: (
    query: string,
    source?: 'youtube' | 'audius' | 'archive',
    kind?: 'songs' | 'playlists'
  ) => Promise<DiscoverItem[]>
  discoverPlaylistItems: (playlistId: string) => Promise<DiscoverItem[]>
  discoverPreviewUrl: (item: DiscoverItem) => Promise<string | null>
  discoverDownload: (item: DiscoverItem) => Promise<Track | null>
  discoverConvertToAudio: (
    filepath: string
  ) => Promise<{ ok: boolean; filepath?: string; error?: string }>
  discoverCancel: (id: string) => Promise<boolean>
  discoverYtDlpStatus: () => Promise<{ installed: boolean }>
  discoverInstallYtDlp: () => Promise<{ installed: boolean; error?: string }>
  searchOnlineArtwork: (
    query: string,
    limit?: number
  ) => Promise<
    Array<{
      id: string
      title: string
      artist: string
      album: string
      artworkUrl: string
    }>
  >
  fetchArtworkDataUrl: (imageUrl: string) => Promise<string>
  onDiscoverProgress: (callback: (progress: DiscoverProgress) => void) => () => void
  updateTrackLyrics: (trackId: string, lyrics: string) => Promise<boolean>
  updateTrackLyricOffset: (trackId: string, offsetMs: number) => Promise<boolean>
  updateTrackMetadata: (data: {
    id: string
    title?: string
    artist?: string
    album?: string
    lyrics?: string
    cover?: string
  }) => Promise<boolean>
  revealInExplorer: (filepath: string) => Promise<boolean>
  openExternal: (url: string) => Promise<boolean>
  getAppVersion: () => Promise<string>
  getPlaylists: () => Promise<Playlist[]>
  createPlaylist: (name: string) => Promise<Playlist>
  deletePlaylist: (playlistId: string) => Promise<boolean>
  addTrackToPlaylist: (playlistId: string, trackId: string) => Promise<void>
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => Promise<void>
  getPlaylistTracks: (playlistId: string) => Promise<Track[]>
  reorderPlaylistTracks: (playlistId: string, trackIds: string[]) => Promise<boolean>
  updatePlaylist: (playlistId: string, data: Record<string, unknown>) => Promise<boolean>
  getPlaylistCovers: () => Promise<Record<string, string[]>>
  getPlaylistCounts?: () => Promise<Record<string, number>>
  exportPlaylist: (playlistId: string) => Promise<boolean>
  importPlaylist: () => Promise<Playlist | null>
  getSettings: () => Promise<unknown>
  saveSettings: (settings: unknown) => Promise<boolean>
  // Best-effort synchronous flush used right before the window closes.
  flushSettings: (settings: unknown) => void
  // Settings config export/import (.ocfg) — a compressed settings.json.
  // Export: true = file written, 'canceled' = dialog dismissed, false = error.
  exportSettingsConfig: () => Promise<boolean | 'canceled'>
  // Import: returns the imported settings object (already written to
  // settings.json), null when the dialog was dismissed, or 'invalid' for an
  // unreadable / non-omus file.
  importSettingsConfig: () => Promise<Record<string, unknown> | null | 'invalid'>
  consumePendingOcfg: () => Promise<boolean | 'invalid' | null>
  onSettingsOpenOcfg: (callback: (result: boolean | 'invalid') => void) => () => void
  exportThemeOmth: (theme: unknown) => Promise<boolean | 'canceled'>
  importThemeOmth: () => Promise<Theme | null | 'invalid'>
  consumePendingOmth: () => Promise<Theme | null>
  onThemeOpenOmth: (callback: (theme: Theme) => void) => () => void
  // GitHub release checker ("Check for updates").
  checkForUpdates: () => void
  trackEvent: (eventName: string, props?: Record<string, string | number | boolean>) => void
  setAnalyticsEnabled: (enabled: boolean) => void
  // Live auto-update progress pushed from the main process (download % etc.),
  // returns an unsubscribe function.
  onUpdateStatus: (
    callback: (status: {
      stage: string
      message: string
      percent?: number
      version?: string
    }) => void
  ) => () => void
  // Discord Rich Presence
  updateDiscordPresence: (activity: {
    title: string
    artist: string
    album: string
    isPlaying: boolean
    startTimestamp?: number
    endTimestamp?: number
    duration?: number
  }) => void
  clearDiscordPresence: () => void
  // System Tray & Global Media Keys
  setMinimizeToTray?: (enabled: boolean) => void
  updateTrayState?: (state: { title: string; artist: string; isPlaying: boolean }) => void
  onMediaControl?: (
    callback: (action: 'play-pause' | 'next' | 'prev' | 'stop') => void
  ) => () => void
  // Custom frameless window controls
  windowMinimize: () => void
  windowClose: () => void
  windowToggleMaximize: () => Promise<boolean>
  isWindowMaximized: () => Promise<boolean>
  onWindowMaximizeChange: (callback: (maximized: boolean) => void) => () => void
  // Mini player mode — the whole window collapses into an always-on-top,
  // draggable cover widget docked to a corner of the screen.
  enterMiniMode: () => Promise<void>
  exitMiniMode: () => Promise<void>
  setMiniSize: (width: number, height: number) => Promise<void>
  setMiniOpacity: (opacity: number) => Promise<void>
  moveMiniWindow: (x: number, y: number) => void
  onMiniModeChange: (callback: (mini: boolean) => void) => () => void
  setZoomFactor?: (factor: number) => void
  getZoomFactor?: () => number
  platform: NodeJS.Platform
}

declare global {
  interface Window {
    api: CustomAPI
  }
}
