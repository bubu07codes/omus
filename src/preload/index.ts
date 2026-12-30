import { contextBridge, ipcRenderer, webUtils, webFrame } from 'electron'
import type { PendingTrack, DiscoverItem, DiscoverProgress } from '../renderer/src/types'
import os from 'os'

contextBridge.exposeInMainWorld('api', {
  getMediaUrl: (filepath: string) => `omus-media://audio?path=${encodeURIComponent(filepath)}`,
  getLibrary: () => ipcRenderer.invoke('library:get'),
  parseUploads: () => ipcRenderer.invoke('library:parse-uploads'),
  parseFolder: () => ipcRenderer.invoke('library:parse-folder'),
  parsePaths: (paths: string[]) => ipcRenderer.invoke('library:parse-paths', paths),
  getPathForFile: (file: File) => {
    try {
      return webUtils.getPathForFile(file) || ''
    } catch {
      return ''
    }
  },
  selectCover: () => ipcRenderer.invoke('library:select-cover'),
  saveTracks: (tracks: PendingTrack[]) => ipcRenderer.invoke('library:save-tracks', tracks),
  deleteTrack: (trackId: string) => ipcRenderer.invoke('library:delete-track', trackId),
  pruneMissingTracks: () => ipcRenderer.invoke('library:prune-missing'),
  pickFolder: () => ipcRenderer.invoke('library:pick-folder'),
  syncWatchedFolders: (folders: string[]) => ipcRenderer.invoke('library:sync-folders', folders),
  discoverTrending: () => ipcRenderer.invoke('discover:trending'),
  discoverSearch: (
    query: string,
    source: 'youtube' | 'audius' | 'archive' = 'audius',
    kind: 'songs' | 'playlists' = 'songs'
  ) => ipcRenderer.invoke('discover:search', { query, source, kind }),
  discoverPlaylistItems: (playlistId: string) =>
    ipcRenderer.invoke('discover:playlist-items', playlistId),
  discoverPreviewUrl: (item: DiscoverItem) => ipcRenderer.invoke('discover:preview-url', item),
  discoverDownload: (item: DiscoverItem) => ipcRenderer.invoke('discover:download', item),
  discoverConvertToAudio: (filepath: string) =>
    ipcRenderer.invoke('discover:convertToAudio', filepath),
  discoverCancel: (id: string) => ipcRenderer.invoke('discover:cancel', id),
  discoverYtDlpStatus: () => ipcRenderer.invoke('discover:ytdlp-status'),
  discoverInstallYtDlp: () => ipcRenderer.invoke('discover:install-ytdlp'),
  searchOnlineArtwork: (query: string, limit = 12) =>
    ipcRenderer.invoke('artwork:search', query, limit),
  fetchArtworkDataUrl: (imageUrl: string) => ipcRenderer.invoke('artwork:fetch-data-url', imageUrl),
  onDiscoverProgress: (callback: (progress: DiscoverProgress) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, progress: DiscoverProgress) =>
      callback(progress)
    ipcRenderer.on('discover:progress', listener)
    return () => {
      ipcRenderer.removeListener('discover:progress', listener)
    }
  },
  updateTrackLyrics: (trackId: string, lyrics: string) =>
    ipcRenderer.invoke('library:update-track-lyrics', { trackId, lyrics }),
  updateTrackLyricOffset: (trackId: string, offsetMs: number) =>
    ipcRenderer.invoke('track:update-lyric-offset', { trackId, offsetMs }),
  updateTrackMetadata: (data: {
    id: string
    title?: string
    artist?: string
    album?: string
    lyrics?: string
    cover?: string
  }) => ipcRenderer.invoke('library:update-track-metadata', data),
  revealInExplorer: (filepath: string) =>
    ipcRenderer.invoke('library:reveal-in-explorer', filepath),
  openExternal: (url: string) => ipcRenderer.invoke('app:open-external', url),
  getAppVersion: () => ipcRenderer.invoke('app:get-version'),
  getPlaylists: () => ipcRenderer.invoke('playlists:get'),
  createPlaylist: (name: string) => ipcRenderer.invoke('playlists:create', name),
  deletePlaylist: (playlistId: string) => ipcRenderer.invoke('playlists:delete', playlistId),
  addTrackToPlaylist: (playlistId: string, trackId: string) =>
    ipcRenderer.invoke('playlists:add-track', { playlistId, trackId }),
  removeTrackFromPlaylist: (playlistId: string, trackId: string) =>
    ipcRenderer.invoke('playlists:remove-track', { playlistId, trackId }),
  getPlaylistTracks: (playlistId: string) => ipcRenderer.invoke('playlists:get-tracks', playlistId),
  reorderPlaylistTracks: (playlistId: string, trackIds: string[]) =>
    ipcRenderer.invoke('playlists:reorder-tracks', { playlistId, trackIds }),
  updatePlaylist: (playlistId: string, data: Record<string, unknown>) =>
    ipcRenderer.invoke('playlists:update', playlistId, data),
  getPlaylistCovers: () => ipcRenderer.invoke('playlists:covers'),
  getPlaylistCounts: () => ipcRenderer.invoke('playlists:counts'),
  exportPlaylist: (playlistId: string) => ipcRenderer.invoke('playlists:export', playlistId),
  importPlaylist: () => ipcRenderer.invoke('playlists:import-m3u'),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (settings: unknown) => ipcRenderer.invoke('settings:set', settings),
  // Best-effort synchronous flush used right before the window closes.
  flushSettings: (settings: unknown) => ipcRenderer.send('settings:set-sync', settings),
  // Settings config export/import (.ocfg) — see src/main/ocfg.ts
  exportSettingsConfig: () => ipcRenderer.invoke('settings:export-config'),
  importSettingsConfig: () => ipcRenderer.invoke('settings:import-config'),
  consumePendingOcfg: () => ipcRenderer.invoke('settings:consume-pending-ocfg'),
  onSettingsOpenOcfg: (callback: (result: boolean | 'invalid') => void) => {
    const listener = (_event: Electron.IpcRendererEvent, result: boolean | 'invalid') =>
      callback(result)
    ipcRenderer.on('settings:open-ocfg', listener)
    return () => {
      ipcRenderer.removeListener('settings:open-ocfg', listener)
    }
  },
  // Theme export/import (.omth) — see src/main/omth.ts
  exportThemeOmth: (theme: unknown) => ipcRenderer.invoke('theme:export-omth', theme),
  importThemeOmth: () => ipcRenderer.invoke('theme:import-omth'),
  consumePendingOmth: () => ipcRenderer.invoke('theme:consume-pending-omth'),
  onThemeOpenOmth: (callback: (theme: Record<string, unknown>) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, theme: Record<string, unknown>) =>
      callback(theme)
    ipcRenderer.on('theme:open-omth', listener)
    return () => {
      ipcRenderer.removeListener('theme:open-omth', listener)
    }
  },
  // GitHub release checker ("Check for updates").
  checkForUpdates: () => ipcRenderer.send('updates:check'),
  trackEvent: (eventName: string, props?: Record<string, string | number | boolean>) =>
    ipcRenderer.send('analytics:track', eventName, props),
  setAnalyticsEnabled: (enabled: boolean) => ipcRenderer.send('analytics:set-enabled', enabled),
  // Live auto-update progress pushed back while a new version is downloaded
  // and installed (see src/main/updater.ts).
  onUpdateStatus: (
    callback: (status: {
      stage: string
      message: string
      percent?: number
      version?: string
    }) => void
  ) => {
    const listener = (
      _event: Electron.IpcRendererEvent,
      status: { stage: string; message: string; percent?: number; version?: string }
    ) => callback(status)
    ipcRenderer.on('update-status', listener)
    return () => {
      ipcRenderer.removeListener('update-status', listener)
    }
  },
  // Discord Rich Presence
  updateDiscordPresence: (activity: {
    title: string
    artist: string
    album: string
    isPlaying: boolean
    startTimestamp?: number
    endTimestamp?: number
    duration?: number
  }) => ipcRenderer.send('discord:update', activity),
  clearDiscordPresence: () => ipcRenderer.send('discord:clear'),
  // System Tray & Global Media Keys
  setMinimizeToTray: (enabled: boolean) => ipcRenderer.send('tray:set-minimize', enabled),
  updateTrayState: (state: { title: string; artist: string; isPlaying: boolean }) =>
    ipcRenderer.send('tray:update-state', state),
  onMediaControl: (callback: (action: 'play-pause' | 'next' | 'prev' | 'stop') => void) => {
    const listener = (
      _event: Electron.IpcRendererEvent,
      action: 'play-pause' | 'next' | 'prev' | 'stop'
    ) => callback(action)
    ipcRenderer.on('media:control', listener)
    return () => {
      ipcRenderer.removeListener('media:control', listener)
    }
  },
  // Custom frameless window controls
  windowMinimize: () => ipcRenderer.send('window:minimize'),
  windowClose: () => ipcRenderer.send('window:close'),
  windowToggleMaximize: () => ipcRenderer.invoke('window:toggle-maximize'),
  isWindowMaximized: () => ipcRenderer.invoke('window:is-maximized'),
  onWindowMaximizeChange: (callback: (maximized: boolean) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, maximized: boolean) => callback(maximized)
    ipcRenderer.on('window:maximized', listener)
    return () => {
      ipcRenderer.removeListener('window:maximized', listener)
    }
  },
  // Mini player mode — the whole window collapses into an always-on-top,
  // draggable cover widget docked to a corner of the screen.
  enterMiniMode: () => ipcRenderer.invoke('window:enter-mini'),
  exitMiniMode: () => ipcRenderer.invoke('window:exit-mini'),
  setMiniSize: (width: number, height: number) =>
    ipcRenderer.invoke('window:set-mini-size', width, height),
  setMiniOpacity: (opacity: number) => ipcRenderer.invoke('window:set-mini-opacity', opacity),
  moveMiniWindow: (x: number, y: number) => ipcRenderer.send('window:move-mini', x, y),
  onMiniModeChange: (callback: (mini: boolean) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, mini: boolean) => callback(mini)
    ipcRenderer.on('window:mini-mode', listener)
    return () => {
      ipcRenderer.removeListener('window:mini-mode', listener)
    }
  },
  setZoomFactor: (factor: number) => {
    try {
      webFrame.setZoomFactor(factor)
    } catch {
      /* empty */
    }
  },
  getZoomFactor: () => {
    try {
      return webFrame.getZoomFactor()
    } catch {
      return 1
    }
  },
  platform: process.platform,

  getSystemInfo: () => ({
    platform: `${os.type()} ${os.arch()} (${os.release()})`,
    cpu: os.cpus()[0]?.model ?? 'Unknown CPU',
    cpusCount: os.cpus().length,
    totalMemory: `${(os.totalmem() / 1024 / 1024 / 1024).toFixed(2)} GB`,
    freeMemory: `${(os.freemem() / 1024 / 1024 / 1024).toFixed(2)} GB`,
    userLanguage: navigator.language
  })
})
