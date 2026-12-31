import React, {
  Suspense,
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  useMemo,
  useCallback,
  useDeferredValue
} from 'react'
import { installSlidingIndicators } from './utils/slidingIndicators'
import { installCustomTooltips } from './utils/customTooltips'
import { installNiceTyping, type NiceTypingIntensity } from './utils/niceTyping'
import { installCascadeOpenings } from './utils/cascadeOpenings'
import { installMorphButtons } from './utils/morphButtons'
import { LaunchSplash } from './components/LaunchSplash'
import { LAUNCH_ANIM_OPTIONS, type LaunchAnimMode } from './constants/launchAnims'
import { TAB_ANIM_OPTIONS, type TabAnimMode } from './constants/tabAnims'
import {
  Mic2,
  Plus,
  FolderPlus,
  Search,
  LayoutList,
  LayoutGrid,
  Trash2,
  X,
  Check,
  Play,
  SkipBack,
  SkipForward,
  Music,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Shuffle,
  Repeat,
  Repeat1,
  RotateCcw,
  Rows3,
  Rows2,
  Clock3,
  Sparkles,
  Heart,
  ListFilter,
  Maximize2,
  Minimize2,
  MonitorPlay,
  RefreshCw,
  ChevronRight,
  ArrowLeft,
  Pencil,
  EllipsisVertical,
  Download,
  ImagePlus,
  ArrowDownAZ,
  ArrowUp,
  ArrowDown,
  Sliders,
  Moon,
  Upload,
  Video,
  Flame,
  TrendingUp,
  ListMusic,
  ListOrdered,
  ListPlus,
  Settings2,
  Library,
  Palette,
  Plug,
  Keyboard,
  Code2,
  PictureInPicture2,
  ChevronUp,
  ChevronDown,
  Compass,
  Disc3,
  Settings,
  Share2,
  Infinity as InfinityIcon
} from 'lucide-react'
import {
  Track,
  PendingTrack,
  Playlist,
  Theme,
  VisualizerMode,
  SortConfig,
  LibrarySortField,
  LyricAnimationType,
  LyricWordSyncMode,
  DiscoverItem,
  DiscoverProgress
} from './types'
import { useAudioEngine, EQ_PRESETS } from './hooks/useAudioEngine'
import { useLyrics, getLineWordTokens } from './hooks/useLyrics'
import { useToast } from './hooks/useToast'
import { AudioVisualizer } from './components/Visualizer/AudioVisualizer'
import { EqualizerModal } from './components/Equalizer/EqualizerModal'
import { ToastContainer } from './components/Toast/ToastContainer'
import { SleepTimerModal } from './components/Modals/SleepTimerModal'
const TagEditorModal = React.lazy(() =>
  import('./components/Modals/TagEditorModal').then((m) => ({ default: m.TagEditorModal }))
)
const ManualLyricsModal = React.lazy(() =>
  import('./components/Modals/ManualLyricsModal').then((m) => ({ default: m.ManualLyricsModal }))
)
const LyricsSyncModal = React.lazy(() =>
  import('./components/Modals/LyricsSyncModal').then((m) => ({ default: m.LyricsSyncModal }))
)
const LibraryRefreshModal = React.lazy(() =>
  import('./components/Modals/LibraryRefreshModal').then((m) => ({
    default: m.LibraryRefreshModal
  }))
)
const PlaylistMigrateModal = React.lazy(() =>
  import('./components/Modals/PlaylistMigrateModal').then((m) => ({
    default: m.PlaylistMigrateModal
  }))
)
const AboutModal = React.lazy(() =>
  import('./components/Modals/AboutModal').then((m) => ({ default: m.AboutModal }))
)
const ThemeCreatorModal = React.lazy(() =>
  import('./components/Modals/ThemeCreatorModal').then((m) => ({ default: m.ThemeCreatorModal }))
)
const LyricsShareModal = React.lazy(() =>
  import('./components/LyricsShareModal').then((m) => ({ default: m.LyricsShareModal }))
)
import {
  buildSmartPlaylists,
  pickSimilarTracks,
  type PlayHistoryEntry,
  type SmartPlaylistId
} from './utils/smartPlaylists'

import {
  PRESET_FONTS,
  PRESET_THEMES,
  PRESET_ANIMATIONS,
  NAV_ITEMS,
  PL_PALETTES,
  playlistGradient,
  parseGradient
} from './constants/presets'
import { isVideoFile } from './constants/media'
import { PlaylistCoverArt } from './components/Shared/PlaylistCoverArt'
import { TrackContextMenu, TrackMenuHandlers } from './components/Shared/TrackContextMenu'
import { ContextMenu } from './components/Shared/ContextMenu'
import { GlassSelect } from './components/Shared/GlassSelect'
import { LibraryTableRow, LibraryCardRow } from './components/TrackRows'
import { QueueList } from './components/Shared/QueueList'
import { LyricLine, type LyricAppearanceSettings } from './components/LyricLine'
import { TitleBar } from './components/TitleBar'
import { MiniPlayer } from './components/MiniPlayer'
import { GlobalSearch } from './components/GlobalSearch'
import { LoadingScreen } from './components/LoadingScreen'
const Onboarding = React.lazy(() =>
  import('./components/Onboarding/Onboarding').then((m) => ({ default: m.Onboarding }))
)
import { NiceSlider } from './components/NiceSlider'
import { ArtistView } from './components/ArtistView'
import {
  MorphHeart,
  MorphPanelLeft,
  MorphPlayPause,
  MorphRepeat,
  MorphShuffle,
  MorphVolume
} from './components/MorphIcons'
const DiscoverView = React.lazy(() =>
  import('./components/Discover/DiscoverView').then((m) => ({ default: m.DiscoverView }))
)
import {
  WorkspaceTabs,
  type AppView,
  type DockPanelType,
  type WorkspaceTab
} from './components/Workspace/WorkspaceTabs'
import { DockPanel } from './components/Workspace/DockPanel'
import { volumeToSliderPos, sliderPosToVolume } from './utils/volume'
import { useCoverAccentColor } from './utils/coverColor'

// The custom frameless title bar is only shown on Windows (where the native
// frame is removed); TITLEBAR_H is the reserved strip height in pixels.
const IS_WINDOWS = window.api?.platform === 'win32'
const TITLEBAR_H = IS_WINDOWS ? 40 : 0

// GPU-safe override for the fluid ambient background. The original rule applies
// a full-viewport `blur()` to a container of continuously-morphing image orbs —
// on Windows/Electron that overloads the compositor when a track with cover art
// plays and can crash the renderer (whole window → pure-black `#000` body).
// This override (applied in a later <style>, so it wins at equal specificity):
//  - taps the orb sizes avoids giant off-screen raster targets,
//  - promotes the blurred container to its own compositor layer so the heavy
//    blur+saturate is baked once andorb transforms juste re-composite the cached
//    layer — no per-frame full-viewport re-rasterisation.

interface SavedSettings {
  themeId?: string
  customThemes?: Theme[]
  accentMode?: 'auto' | 'theme' | 'custom'
  customAccentColor?: string
  customCss?: string
  fontName?: string
  animId?: string
  libraryLayout?: 'grid' | 'table' | 'group'
  libraryDensity?: 'comfortable' | 'compact'
  librarySortKey?: LibrarySortField
  librarySortDir?: 'asc' | 'desc'
  showRemaining?: boolean
  volume?: number
  shuffleOn?: boolean
  repeatMode?: 'off' | 'all' | 'one'
  confirmBeforeDelete?: boolean
  analyticsEnabled?: boolean
  resumePlayback?: boolean
  autoFetchLyrics?: boolean
  showLyricsPreview?: boolean
  libraryOrder?: string[]
  songTransitionEnabled?: boolean
  songTransitionDuration?: number
  gaplessEnabled?: boolean
  autoContinue?: boolean
  minimizeToTray?: boolean
  fluidBgEnabled?: boolean
  fluidBgBlur?: number
  fluidBgOpacity?: number
  fluidBgSpeed?: 'calm' | 'smooth' | 'dynamic'
  fluidBgSaturation?: number
  fluidBgMode?: 'aurora' | 'waves' | 'prism' | 'nebula'
  fullscreenMode?: 'normal' | 'blended' | 'cover'
  fullscreenBlendedMetaPos?: 'top' | 'bottom' | 'off'
  fullscreenAmbience?: boolean
  likedTrackIds?: string[]
  lyricFontSize?: number
  lyricAlignment?: 'left' | 'center' | 'right'
  lyricLineGap?: number
  lyricInactiveBlur?: number
  lyricDimLevel?: number
  lyricActiveScale?: number
  lyricUppercase?: boolean
  lyricBracketsSmall?: boolean
  lyricAnimation?: 'scale' | 'slide' | 'glow' | 'fade' | 'wave'
  lyricWordSync?: LyricWordSyncMode
  visualizerMode?: VisualizerMode
  eqPreset?: string
  eqPreamp?: number
  eqBands?: number[]
  eqBalance?: number
  discordEnabled?: boolean
  lastTrackId?: string
  lastPositionSecs?: number
  playCounts?: Record<string, number>
  recentlyPlayed?: string[]
  playHistory?: Record<string, PlayHistoryEntry>
  railCollapsed?: boolean
  railWidth?: number
  globalSearchEnabled?: boolean
  uiScale?: number
  frameGap?: number
  experimental3dButtons?: boolean
  launchAnim?: LaunchAnimMode
  tabAnim?: TabAnimMode
  showTooltipShortcuts?: boolean
  niceTyping?: boolean
  niceTypingIntensity?: NiceTypingIntensity
  cascadeOpenings?: boolean
  onboardingDone?: boolean
  watchedFolders?: string[]
  dockOpen?: boolean
  dockPanel?: DockPanelType
  dockWidth?: number
  plainLyricScrollSpeed?: number
}
// Auto-update progress pushed from the main process (see src/main/updater.ts).
interface UpdateStatusEvent {
  stage: string
  message: string
  percent?: number
  version?: string
}

// Categories shown in the Settings sidebar. Order matches the on-page flow.
const SETTINGS_CATS: {
  id: string
  label: string
  Icon: React.ComponentType<{ size?: number | string }>
}[] = [
  { id: 'lyrics', label: 'Lyrics', Icon: Mic2 },
  { id: 'audio', label: 'Audio', Icon: Sliders },
  { id: 'nowplaying', label: 'Fullscreen', Icon: MonitorPlay },
  { id: 'integrations', label: 'Integrations', Icon: Plug },
  { id: 'appearance', label: 'Appearance', Icon: Palette },
  { id: 'playback', label: 'Playback', Icon: Play },
  { id: 'library', label: 'Library', Icon: Library },
  { id: 'shortcuts', label: 'Shortcuts', Icon: Keyboard },
  { id: 'advanced', label: 'Advanced', Icon: Code2 }
]

const CrossfadeArt = React.memo(function CrossfadeArt({
  trackKey,
  cover,
  slideDir
}: {
  trackKey: string
  cover?: string | null
  slideDir: 'next' | 'prev' | 'none'
}) {
  const [prev, setPrev] = useState<{
    key: string
    cover?: string | null
    dir: 'next' | 'prev' | 'none'
  } | null>(null)
  const latestRef = useRef<{ key: string; cover?: string | null }>({ key: trackKey, cover })

  useEffect(() => {
    if (latestRef.current.key === trackKey) {
      if (latestRef.current.cover !== cover) {
        latestRef.current = { key: trackKey, cover }
      }
      return
    }
    const outgoing = latestRef.current
    latestRef.current = { key: trackKey, cover }
    setPrev({ key: outgoing.key, cover: outgoing.cover, dir: slideDir })
    const timer = window.setTimeout(() => setPrev(null), 460)
    return () => window.clearTimeout(timer)
  }, [trackKey, cover, slideDir])

  const renderMedia = (src?: string | null) =>
    src ? (
      <img src={src} alt="" />
    ) : (
      <div className="fs-cover-placeholder">
        <Music size={100} opacity={0.3} />
      </div>
    )

  return (
    <>
      {prev && (
        <div
          key={`out-${prev.key}`}
          className="fs-cover-layer fs-cover-out"
          data-slide={prev.dir}
          aria-hidden="true"
        >
          {renderMedia(prev.cover)}
        </div>
      )}
      <div
        key={`in-${trackKey}`}
        className={`fs-cover-layer${prev ? ' fs-cover-in' : ''}`}
        data-slide={prev ? slideDir : 'none'}
      >
        {renderMedia(cover)}
      </div>
    </>
  )
})

const FluidBackgroundLayer = React.memo(function FluidBackgroundLayer({
  cover,
  opacity,
  blur,
  saturation,
  duration,
  softScrim,
  mode = 'aurora',
  paused = false
}: {
  cover?: string | null
  opacity: number
  blur: number
  saturation: number
  duration: string
  softScrim?: boolean
  mode?: 'aurora' | 'waves' | 'prism' | 'nebula'
  paused?: boolean
}) {
  const blurPx = Math.min(blur, 40)
  const satPct = Math.min(saturation, 200)
  const filter = `blur(${blurPx}px) saturate(${satPct}%)`
  // The aurora orbs are huge and come with cover art, so they get a gentler
  // container opacity. The pure-theme modes (waves/prism/nebula) look too
  // faint at that level, so give them a visible bump.
  const fillOpacity = mode === 'aurora' ? opacity : Math.min(1, opacity * 1.4)
  // Motion speed (seconds per full animation cycle) parsed from the speed setting.
  const speedSecs = parseFloat(duration) || 22

  // Crossfade between covers so track changes smoothly blend ambient colors
  // instead of snapping in a single frame.
  const [prevCover, setPrevCover] = useState<string | null | undefined>(undefined)
  const [coverKey, setCoverKey] = useState(0)
  const lastCoverRef = useRef<string | null | undefined>(cover)
  useEffect(() => {
    if (lastCoverRef.current === cover) return
    const outgoing = lastCoverRef.current
    lastCoverRef.current = cover
    setPrevCover(outgoing)
    setCoverKey((k) => k + 1)
    const timer = window.setTimeout(() => setPrevCover(undefined), 900)
    return () => window.clearTimeout(timer)
  }, [cover])

  // Album-art based pieces: each mode renders deformed, heavily-blurred crops
  // of the cover art. When there's no cover we fall back to the class-level
  // gradient backgrounds defined in CSS.
  const makeArtBg = (src?: string | null) =>
    src
      ? {
          backgroundImage: `url(${src})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }
      : undefined

  // Same cover, different crop focus per piece so the layers don't stack
  // identically — keeps the backdrop organic once blurred.
  const artAt = (pos: string, src?: string | null) =>
    src ? { ...makeArtBg(src), backgroundPosition: pos } : undefined

  const baseLayer = (bgSrc?: string | null) => (
    <div
      className="fluid-bg-base"
      style={bgSrc ? { backgroundImage: `url(${bgSrc})` } : undefined}
    />
  )

  const renderLayers = (src?: string | null) => {
    if (mode === 'waves') {
      return (
        <>
          {baseLayer(src)}
          <div className="fb-waves">
            <div
              className="fb-wave fb-wave-1"
              style={{
                ...artAt('center 40%', src),
                animationDuration: `${Math.round(speedSecs * 0.9 * 10) / 10}s`
              }}
            />
            <div
              className="fb-wave fb-wave-2"
              style={{
                ...artAt('20% 55%', src),
                animationDuration: `${Math.round(speedSecs * 1.2 * 10) / 10}s`
              }}
            />
            <div
              className="fb-wave fb-wave-3"
              style={{
                ...artAt('75% 45%', src),
                animationDuration: `${Math.round(speedSecs * 1.5 * 10) / 10}s`
              }}
            />
            <div
              className="fb-wave fb-wave-4"
              style={{
                ...artAt('50% 70%', src),
                animationDuration: `${Math.round(speedSecs * 1.8 * 10) / 10}s`
              }}
            />
          </div>
        </>
      )
    }
    if (mode === 'prism') {
      return (
        <>
          {baseLayer(src)}
          <div className="fb-prism">
            <div
              className="fb-prism-piece fb-prism-1"
              style={{
                ...artAt('30% 45%', src),
                animationDuration: `${Math.round(speedSecs * 0.9 * 10) / 10}s`
              }}
            />
            <div
              className="fb-prism-piece fb-prism-2"
              style={{
                ...artAt('65% 60%', src),
                animationDuration: `${Math.round(speedSecs * 1.2 * 10) / 10}s`
              }}
            />
            <div
              className="fb-prism-piece fb-prism-3"
              style={{
                ...artAt('45% 35%', src),
                animationDuration: `${Math.round(speedSecs * 1.5 * 10) / 10}s`
              }}
            />
          </div>
        </>
      )
    }
    if (mode === 'nebula') {
      return (
        <>
          {baseLayer(src)}
          <div className="fb-nebula">
            <div
              className="fb-blob fb-blob-1"
              style={{
                ...artAt('30% 45%', src),
                animationDuration: `${Math.round(speedSecs * 0.9 * 10) / 10}s`
              }}
            />
            <div
              className="fb-blob fb-blob-2"
              style={{
                ...artAt('65% 60%', src),
                animationDuration: `${Math.round(speedSecs * 1.2 * 10) / 10}s`
              }}
            />
            <div
              className="fb-blob fb-blob-3"
              style={{
                ...artAt('45% 35%', src),
                animationDuration: `${Math.round(speedSecs * 1.5 * 10) / 10}s`
              }}
            />
          </div>
        </>
      )
    }
    // Aurora — the classic morphing cover-art orbs (default).
    if (src) {
      return (
        <>
          {baseLayer(src)}
          <div
            className="fluid-orb orb-1"
            style={{
              backgroundImage: `url(${src})`,
              animation: `fluidMorph1 ${duration} ease-in-out infinite`
            }}
          />
          <div
            className="fluid-orb orb-2"
            style={{
              background: `radial-gradient(circle, var(--accent) 0%, var(--card-bg) 70%, transparent 100%)`,
              animation: `fluidMorph2 ${parseFloat(duration) * 1.2}s ease-in-out infinite reverse`
            }}
          />
          <div
            className="fluid-orb orb-3"
            style={{
              background: `radial-gradient(circle, var(--sidebar-bg) 0%, var(--accent) 60%, transparent 100%)`,
              animation: `fluidMorph3 ${parseFloat(duration) * 0.8}s ease-in-out infinite`
            }}
          />
        </>
      )
    }
    return (
      <>
        {baseLayer(src)}
        <div
          className="fluid-orb orb-1"
          style={{
            background: `radial-gradient(circle, var(--accent) 0%, var(--card-bg) 70%, transparent 100%)`,
            animation: `fluidMorph1 ${duration} ease-in-out infinite`
          }}
        />
        <div
          className="fluid-orb orb-2"
          style={{
            background: `radial-gradient(circle, var(--sidebar-bg) 0%, var(--accent) 60%, transparent 100%)`,
            animation: `fluidMorph2 ${parseFloat(duration) * 1.2}s ease-in-out infinite reverse`
          }}
        />
      </>
    )
  }

  return (
    <>
      <div
        className={`fluid-bg-container${paused ? ' is-paused' : ''}`}
        style={{
          opacity: fillOpacity,
          filter,
          willChange: 'transform'
        }}
      >
        {prevCover !== undefined && (
          <div key={`prev-${coverKey - 1}`} className="fluid-bg-xfade is-out">
            {renderLayers(prevCover)}
          </div>
        )}
        <div
          key={`cur-${coverKey}`}
          className={`fluid-bg-xfade${prevCover !== undefined ? ' is-in' : ''}`}
        >
          {renderLayers(cover)}
        </div>
      </div>
      <div
        className="fluid-scrim"
        style={{
          background: `radial-gradient(circle at 50% 40%, rgba(0,0,0,0) 0%, rgba(0,0,0,0.55) 100%)`,
          opacity: softScrim ? 0.4 : 0.6
        }}
      />
    </>
  )
})
export default function App() {
  // ---- Library & playlists state ----
  const [library, setLibrary] = useState<Track[]>([])
  const [playlists, setPlaylists] = useState<Playlist[]>([])
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null)
  const [playlistTracks, setPlaylistTracks] = useState<Track[]>([])
  const [playlistCovers, setPlaylistCovers] = useState<Record<string, string[]>>({})
  const [playlistCounts, setPlaylistCounts] = useState<Record<string, number>>({})
  const [isAddTracksOpen, setIsAddTracksOpen] = useState(false)
  const [addSearch, setAddSearch] = useState('')
  const [addSelection, setAddSelection] = useState<Set<string>>(new Set())
  const [detailSearch, setDetailSearch] = useState('')

  // ---- Queue state ----
  const [queue, setQueue] = useState<Track[]>([])
  const [currentIndex, setCurrentIndex] = useState<number | null>(null)
  const queueRef = useRef(queue)
  const currentIndexRef = useRef(currentIndex)
  useEffect(() => {
    queueRef.current = queue
    currentIndexRef.current = currentIndex
  })

  // ---- Views & Navigation ----
  const [view, setView] = useState<
    'home' | 'library' | 'playlists' | 'discover' | 'queue' | 'lyrics' | 'settings'
  >(() => {
    if (localStorage.getItem('omus-restore-tabs') !== 'false') {
      try {
        const raw = localStorage.getItem('omus-saved-tabs')
        if (raw) {
          const parsed = JSON.parse(raw)
          if (Array.isArray(parsed?.tabs) && typeof parsed?.activeTabId === 'string') {
            const active = parsed.tabs.find((t: WorkspaceTab) => t.id === parsed.activeTabId)
            if (active?.view) return active.view
          }
        }
      } catch {
        /* ignore */
      }
    }
    return 'home'
  })
  const [previousView, setPreviousView] = useState<
    'home' | 'library' | 'playlists' | 'discover' | 'queue' | 'settings'
  >('home')
  const [searchQuery, setSearchQuery] = useState('')
  const [libraryLayout, setLibraryLayout] = useState<'grid' | 'table' | 'group'>('table')
  const [libraryDensity, setLibraryDensity] = useState<'comfortable' | 'compact'>('comfortable')
  // QoL: library sorting (persisted), liked-only filter, compact stats strip
  const [librarySort, setLibrarySort] = useState<{ key: LibrarySortField; dir: 'asc' | 'desc' }>({
    key: 'added_at',
    dir: 'desc'
  })
  const [likedOnly, setLikedOnly] = useState(false)
  const [showRemaining, setShowRemaining] = useState(false)
  // Albums view: selected album key for Album Detail view (null = Albums Grid)
  const [selectedLibraryAlbumKey, setSelectedLibraryAlbumKey] = useState<string | null>(null)

  // ---- Sidebar (left rail) state: collapsible + resizable + customizable ----
  const [railCollapsed, setRailCollapsed] = useState(false)
  const [railWidth, setRailWidth] = useState(70)
  const [railResizing, setRailResizing] = useState(false)
  const DEFAULT_SIDEBAR_ORDER = [
    'home',
    'library',
    'playlists',
    'lyrics',
    'liked',
    'albums',
    'discover',
    'queue',
    'settings'
  ]
  const DEFAULT_SIDEBAR_HIDDEN = ['albums', 'discover', 'queue', 'settings']
  const [sidebarOrder, setSidebarOrder] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('omus-sidebar-order')
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) {
          const valid = parsed.filter((id): id is string => DEFAULT_SIDEBAR_ORDER.includes(id))
          const missing = DEFAULT_SIDEBAR_ORDER.filter((id) => !valid.includes(id))
          return [...valid, ...missing]
        }
      }
    } catch {
      /* ignore */
    }
    return [...DEFAULT_SIDEBAR_ORDER]
  })
  const [sidebarHidden, setSidebarHidden] = useState<string[]>(() => {
    try {
      const migrated = localStorage.getItem('omus-sidebar-v2') === '1'
      const raw = localStorage.getItem('omus-sidebar-hidden')
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) {
          const clean = parsed.filter((id): id is string => typeof id === 'string')
          if (!migrated) {
            localStorage.setItem('omus-sidebar-v2', '1')
            return Array.from(new Set([...clean, ...DEFAULT_SIDEBAR_HIDDEN]))
          }
          return clean
        }
      }
      localStorage.setItem('omus-sidebar-v2', '1')
    } catch {
      /* ignore */
    }
    return [...DEFAULT_SIDEBAR_HIDDEN]
  })
  const [showSidebarPlaylists, setShowSidebarPlaylists] = useState<boolean>(() => {
    return localStorage.getItem('omus-show-sidebar-playlists') !== 'false'
  })
  const [compactTrackRows, setCompactTrackRows] = useState<boolean>(() => {
    return localStorage.getItem('omus-compact-rows') === 'true'
  })

  // ---- Workspace tabs + Right snappable dock ----
  const [restoreTabs, setRestoreTabs] = useState<boolean>(() => {
    return localStorage.getItem('omus-restore-tabs') !== 'false'
  })
  const [tabs, setTabs] = useState<WorkspaceTab[]>(() => {
    if (localStorage.getItem('omus-restore-tabs') !== 'false') {
      try {
        const raw = localStorage.getItem('omus-saved-tabs')
        if (raw) {
          const parsed = JSON.parse(raw)
          if (Array.isArray(parsed?.tabs) && parsed.tabs.length > 0) return parsed.tabs
        }
      } catch {
        /* ignore */
      }
    }
    return [{ id: 'tab_home', view: 'home', label: 'Home' }]
  })
  const [activeTabId, setActiveTabId] = useState<string>(() => {
    if (localStorage.getItem('omus-restore-tabs') !== 'false') {
      try {
        const raw = localStorage.getItem('omus-saved-tabs')
        if (raw) {
          const parsed = JSON.parse(raw)
          if (typeof parsed?.activeTabId === 'string' && parsed.activeTabId)
            return parsed.activeTabId
        }
      } catch {
        /* ignore */
      }
    }
    return 'tab_home'
  })
  const [dockOpen, setDockOpen] = useState(true)
  const [dockPanel, setDockPanel] = useState<DockPanelType>('queue')
  const [dockWidth, setDockWidth] = useState(320)
  const [dockResizing, setDockResizing] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem('omus-sidebar-order', JSON.stringify(sidebarOrder))
    } catch {
      /* ignore */
    }
  }, [sidebarOrder])

  useEffect(() => {
    try {
      localStorage.setItem('omus-sidebar-hidden', JSON.stringify(sidebarHidden))
    } catch {
      /* ignore */
    }
  }, [sidebarHidden])

  useEffect(() => {
    localStorage.setItem('omus-show-sidebar-playlists', String(showSidebarPlaylists))
  }, [showSidebarPlaylists])

  useEffect(() => {
    localStorage.setItem('omus-compact-rows', String(compactTrackRows))
    document.documentElement.setAttribute('data-compact-rows', String(compactTrackRows))
  }, [compactTrackRows])

  useEffect(() => {
    localStorage.setItem('omus-restore-tabs', String(restoreTabs))
    if (!restoreTabs) return
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem('omus-saved-tabs', JSON.stringify({ tabs, activeTabId }))
      } catch {
        /* ignore */
      }
    }, 300)
    return () => window.clearTimeout(timer)
  }, [restoreTabs, tabs, activeTabId])

  // ---- Global Download Queue (visible from any view) ----
  const [activeDownloads, setActiveDownloads] = useState<
    Record<string, { item: DiscoverItem; progress: DiscoverProgress }>
  >({})
  const [dlQueueOpen, setDlQueueOpen] = useState(true)
  const [playlistImportJob, setPlaylistImportJob] = useState<{
    playlistName: string
    done: number
    total: number
    running: boolean
  } | null>(null)
  const playlistImportCancelRef = useRef<(() => void) | null>(null)
  const activeDownloadCount = Object.keys(activeDownloads).length
  const hasDownloadActivity = activeDownloadCount > 0 || Boolean(playlistImportJob?.running)

  // ---- Playback Controls ----
  const [shuffleOn, setShuffleOn] = useState(false)
  const [selectedArtist, setSelectedArtist] = useState<string | null>(null)
  const [trackSlideDir, setTrackSlideDir] = useState<'next' | 'prev' | 'none'>('none')
  const [repeatMode, setRepeatMode] = useState<'off' | 'all' | 'one'>('off')
  const shuffleHistoryRef = useRef<number[]>([])

  // ---- Liked tracks ----
  const [likedTrackIds, setLikedTrackIds] = useState<string[]>([])

  // ---- Settings ----
  const [confirmBeforeDelete, setConfirmBeforeDelete] = useState(true)
  const [analyticsEnabled, setAnalyticsEnabled] = useState(true)
  const [resumePlayback, setResumePlayback] = useState(true)
  const [autoFetchLyrics, setAutoFetchLyrics] = useState(true)
  const [showLyricsPreview, setShowLyricsPreview] = useState(true)
  const [customTrackOrder, setCustomTrackOrder] = useState<string[] | null>(null)
  const [isPruningLibrary, setIsPruningLibrary] = useState(false)
  const [watchedFolders, setWatchedFolders] = useState<string[]>([])
  const [isSyncingFolders, setIsSyncingFolders] = useState(false)

  // ---- Play history (lightweight, persisted via settings) ----
  // playCounts: how many times each track has been played → drives "Most played"
  // and "Top artists" on the Home screen. recentlyPlayed: a capped, most-recent-
  // first trail of track ids → the "Continue listening" hero and recently rail.
  const [playCounts, setPlayCounts] = useState<Record<string, number>>({})
  const [recentlyPlayed, setRecentlyPlayed] = useState<string[]>([])
  const [playHistory, setPlayHistory] = useState<Record<string, PlayHistoryEntry>>(() => {
    try {
      const raw = localStorage.getItem('omus.playHistory')
      if (raw) return JSON.parse(raw) as Record<string, PlayHistoryEntry>
    } catch {
      /* ignore */
    }
    return {}
  })
  const [selectedSmartPlaylistId, setSelectedSmartPlaylistId] = useState<SmartPlaylistId | null>(
    null
  )
  const [songTransitionEnabled, setSongTransitionEnabled] = useState(true)
  const [songTransitionDuration, setSongTransitionDuration] = useState(1.5)
  const [gaplessEnabled, setGaplessEnabled] = useState(true)
  const [autoContinue, setAutoContinue] = useState<boolean>(() => {
    try {
      return localStorage.getItem('omus.autoContinue') !== 'false'
    } catch {
      return true
    }
  })
  const [showTooltipShortcuts, setShowTooltipShortcuts] = useState<boolean>(() => {
    try {
      return localStorage.getItem('omus.showTooltipShortcuts') !== 'false'
    } catch {
      return true
    }
  })
  const [niceTyping, setNiceTyping] = useState<boolean>(() => {
    try {
      return localStorage.getItem('omus.niceTyping') !== 'false'
    } catch {
      return true
    }
  })
  const [niceTypingIntensity, setNiceTypingIntensity] = useState<NiceTypingIntensity>(() => {
    try {
      const saved = localStorage.getItem('omus.niceTypingIntensity')
      return saved === 'subtle' || saved === 'playful' ? saved : 'normal'
    } catch {
      return 'normal'
    }
  })
  const [cascadeOpenings, setCascadeOpenings] = useState<boolean>(() => {
    try {
      return localStorage.getItem('omus.cascadeOpenings') !== 'false'
    } catch {
      return true
    }
  })
  const [minimizeToTray, setMinimizeToTray] = useState<boolean>(() => {
    try {
      return localStorage.getItem('omus.minimizeToTray') === 'true'
    } catch {
      return false
    }
  })
  const [isLyricsShareOpen, setIsLyricsShareOpen] = useState(false)
  const [discordSyncNonce, setDiscordSyncNonce] = useState(0)
  const hydratedRef = useRef(false)
  // True until the library/playlists/settings are hydrated on first mount.
  const [isInitializing, setIsInitializing] = useState(true)

  // ---- Fluid Animated Background ----
  const [fluidBgEnabled, setFluidBgEnabled] = useState(true)
  const [fluidBgBlur, setFluidBgBlur] = useState(35)
  const [fluidBgOpacity, setFluidBgOpacity] = useState(0.45)
  const [fluidBgSpeed, setFluidBgSpeed] = useState<'calm' | 'smooth' | 'dynamic'>('smooth')
  const [fluidBgSaturation, setFluidBgSaturation] = useState(155)
  const [fluidBgMode, setFluidBgMode] = useState<'aurora' | 'waves' | 'prism' | 'nebula'>('waves')

  // ---- Fullscreen preferences ----
  const [fullscreenMode, setFullscreenMode] = useState<'normal' | 'blended' | 'cover'>('normal')
  const [fullscreenBlendedMetaPos, setFullscreenBlendedMetaPos] = useState<
    'top' | 'bottom' | 'off'
  >('top')
  const [fullscreenAmbience, setFullscreenAmbience] = useState(true)

  // ---- Modals / Overlays ----
  // First-run onboarding — shown once for brand-new users, then never again.
  const [showOnboarding, setShowOnboarding] = useState(false)
  const [onboardingDone, setOnboardingDone] = useState(false)
  const [isFullscreenCover, setIsFullscreenCover] = useState(false)
  const [isFullscreenClosing, setIsFullscreenClosing] = useState(false)
  const [fsLayoutMenuOpen, setFsLayoutMenuOpen] = useState(false)
  const fsCloseTimerRef = useRef<number | null>(null)
  useEffect(() => {
    if (!isFullscreenCover && fsCloseTimerRef.current) {
      window.clearTimeout(fsCloseTimerRef.current)
      fsCloseTimerRef.current = null
    }
    return () => {
      if (fsCloseTimerRef.current) {
        window.clearTimeout(fsCloseTimerRef.current)
        fsCloseTimerRef.current = null
      }
    }
  }, [isFullscreenCover])
  const openArtistPage = useCallback((name?: string | null) => {
    const clean = (name || '').trim()
    if (!clean) return
    setIsFullscreenClosing(false)
    setIsFullscreenCover(false)
    setSelectedArtist(clean)
  }, [])
  // Mini mode: the whole window collapses into the always-on-top corner widget.
  // The state mirrors the main process (see src/main/index.ts enter/exitMiniMode);
  // setting it here immediately swaps the UI, the IPC event keeps it authoritative.
  const [isMini, setIsMini] = useState(false)
  // Fullscreen "chrome" (top close bar, visualizer, bottom playback controls)
  // is hidden at rest — only the cover + info + lyrics idle on screen. Any
  // cursor movement wakes it, and it fades again after a few seconds of rest.
  const [fsUiVisible, setFsUiVisible] = useState(false)
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false)
  const [isEqOpen, setIsEqOpen] = useState(false)
  const [isSleepTimerOpen, setIsSleepTimerOpen] = useState(false)
  const [tagEditorTrack, setTagEditorTrack] = useState<Track | null>(null)
  const [isManualLyricsOpen, setIsManualLyricsOpen] = useState(false)
  const [isLyricsSyncOpen, setIsLyricsSyncOpen] = useState(false)
  const [isLibraryRefreshOpen, setIsLibraryRefreshOpen] = useState(false)
  const [isPlaylistMigrateOpen, setIsPlaylistMigrateOpen] = useState(false)
  const [videoDownloadPrompt, setVideoDownloadPrompt] = useState<{
    track: Track
    converting?: boolean
    error?: string
  } | null>(null)
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string
    message: string
    confirmLabel?: string
    onConfirm: () => void | Promise<void>
  } | null>(null)
  const [lyricsOptionsOpen, setLyricsOptionsOpen] = useState(false)
  const [isAboutOpen, setIsAboutOpen] = useState(false)
  const [activeSettingsCat, setActiveSettingsCat] = useState('lyrics')
  const [settingsCatDir, setSettingsCatDir] = useState<'down' | 'up' | 'none'>('none')
  const [settingsSearch, setSettingsSearch] = useState('')
  const [confirmResetSettings, setConfirmResetSettings] = useState(false)
  const [confirmDeleteThemeId, setConfirmDeleteThemeId] = useState<string | null>(null)
  const [discoverSearchRequest, setDiscoverSearchRequest] = useState<{
    id: number
    query: string
  } | null>(null)
  const settingsSearchRef = useRef<HTMLInputElement>(null)
  const settingsEmptyRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!confirmResetSettings) return
    const t = window.setTimeout(() => setConfirmResetSettings(false), 3000)
    return () => window.clearTimeout(t)
  }, [confirmResetSettings])

  useEffect(() => {
    if (!confirmDeleteThemeId) return
    const t = window.setTimeout(() => setConfirmDeleteThemeId(null), 3000)
    return () => window.clearTimeout(t)
  }, [confirmDeleteThemeId])

  // DOM-based settings search filtering:
  // - Matches only each row's title + description + category label (not button/option noise)
  // - Supports multi-word queries ("lyric size" matches "Text size / Size of the lyric text")
  // - Hides empty .settings-section cards and .settings-cat wrappers so no hollow boxes remain
  useEffect(() => {
    if (view !== 'settings') return
    const q = settingsSearch.trim().toLowerCase()
    const tokens = q ? q.split(/\s+/).filter(Boolean) : []

    const rows = document.querySelectorAll('.settings-row')
    const visiblePerSection = new Map<HTMLElement, number>()
    const visiblePerCat = new Map<HTMLElement, number>()

    rows.forEach((row) => {
      const el = row as HTMLElement
      const cat = el.closest('.settings-cat') as HTMLElement | null
      const section = el.closest('.settings-section') as HTMLElement | null

      if (tokens.length === 0) {
        el.dataset.searchHide = 'false'
        if (section) visiblePerSection.set(section, (visiblePerSection.get(section) || 0) + 1)
        if (cat) visiblePerCat.set(cat, (visiblePerCat.get(cat) || 0) + 1)
        return
      }

      const titleEl = el.querySelector('.settings-row-title')
      const descEl = el.querySelector('.settings-row-desc')
      const catHeading =
        cat?.querySelector('.settings-cat-title, .eyebrow, h2, h3')?.textContent || ''
      const haystack = (
        titleEl || descEl
          ? `${titleEl?.textContent || ''} ${descEl?.textContent || ''} ${catHeading}`
          : `${el.textContent || ''} ${catHeading}`
      ).toLowerCase()

      const show = tokens.every((tok) => haystack.includes(tok))
      el.dataset.searchHide = show ? 'false' : 'true'
      if (section) {
        visiblePerSection.set(section, (visiblePerSection.get(section) || 0) + (show ? 1 : 0))
      }
      if (cat) {
        visiblePerCat.set(cat, (visiblePerCat.get(cat) || 0) + (show ? 1 : 0))
      }
    })

    // Hide empty sections (unless the section has no .settings-row children at all)
    document.querySelectorAll('.settings-section').forEach((sec) => {
      const el = sec as HTMLElement
      const cat = el.closest('.settings-cat') as HTMLElement | null
      if (tokens.length === 0) {
        el.dataset.searchHide = 'false'
        return
      }
      const count = visiblePerSection.get(el)
      if (count !== undefined) {
        el.dataset.searchHide = count > 0 ? 'false' : 'true'
      } else {
        const catHeading =
          cat?.querySelector('.settings-cat-title, .eyebrow, h2, h3')?.textContent || ''
        const text = `${el.textContent || ''} ${catHeading}`.toLowerCase()
        const show = tokens.every((tok) => text.includes(tok))
        el.dataset.searchHide = show ? 'false' : 'true'
        if (cat && show) {
          visiblePerCat.set(cat, (visiblePerCat.get(cat) || 0) + 1)
        }
      }
    })

    let totalCatsVisible = 0
    document.querySelectorAll('.settings-cat').forEach((c) => {
      const el = c as HTMLElement
      if (tokens.length === 0) {
        el.dataset.searchHide = 'false'
        totalCatsVisible++
        return
      }
      const count = visiblePerCat.get(el) || 0
      const visible = count > 0
      el.dataset.searchHide = visible ? 'false' : 'true'
      if (visible) totalCatsVisible++
    })
    if (settingsEmptyRef.current) {
      settingsEmptyRef.current.style.display =
        tokens.length > 0 && totalCatsVisible === 0 ? 'flex' : 'none'
    }
  }, [settingsSearch, view])

  // ---- Upload Flow ----
  const [pendingUploads, setPendingUploads] = useState<PendingTrack[]>([])
  const [editingIndex, setEditingIndex] = useState<number>(0)
  const [isDragOver, setIsDragOver] = useState(false)
  const [isParsing, setIsParsing] = useState(false)
  const [isFetchingLyrics, setIsFetchingLyrics] = useState(false)
  const [lyricStatus, setLyricStatus] = useState('LRC Lyrics')

  // ---- Playlist editing ----
  const [newPlaylistName, setNewPlaylistName] = useState('')
  const [isRenaming, setIsRenaming] = useState(false)
  const cancelRenameRef = useRef(false)
  const [renameValue, setRenameValue] = useState('')
  const [optionsOpen, setOptionsOpen] = useState(false)
  const [playlistSort, setPlaylistSort] = useState<SortConfig>({ key: 'default', dir: 'asc' })
  const coverInputRef = useRef<HTMLInputElement>(null)

  // ---- Seek bar hover ----
  const [hoverSeekSecs, setHoverSeekSecs] = useState<number | null>(null)
  const [hoverSeekPercent, setHoverSeekPercent] = useState<number | null>(null)
  const progressBarRef = useRef<HTMLDivElement>(null)
  const fullscreenProgressRef = useRef<HTMLDivElement>(null)
  const lyricsContainerRef = useRef<HTMLDivElement>(null)
  const fullscreenLyricsRef = useRef<HTMLDivElement>(null)
  const lyricsTrackRef = useRef<HTMLDivElement>(null)
  const fullscreenLyricsTrackRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  // Latest active lyric line for effects that must read it without re-running
  // (e.g. the fullscreen ResizeObserver which re-centers on layout changes).
  const activeLyricIndexRef = useRef<number>(-1)
  // Timer that hides the fullscreen playback chrome after the cursor rests.
  const fsHideTimerRef = useRef<number | null>(null)

  // ---- Context menu ----
  // The shared track context menu (right-click on any track, in any view).
  // `onPlay` is captured per-view so "Play Now" always uses the correct source
  // list; everything else lives inside the reusable <TrackContextMenu />.
  const [contextMenu, setContextMenu] = useState<{
    x: number
    y: number
    track: Track
    fromPlaylist?: boolean
    onPlay: () => void
  } | null>(null)
  const [albumContextMenu, setAlbumContextMenu] = useState<{
    x: number
    y: number
    key: string
    album: string
    artist: string
    tracks: Track[]
  } | null>(null)
  const [albumEditTarget, setAlbumEditTarget] = useState<{
    album: string
    artist: string
    tracks: Track[]
  } | null>(null)
  const [albumEditName, setAlbumEditName] = useState('')
  const [albumEditArtist, setAlbumEditArtist] = useState('')
  const [albumEditCover, setAlbumEditCover] = useState('')
  const [albumEditSaving, setAlbumEditSaving] = useState(false)

  // ---- Library grouping drag state ----
  const [dragGroupKey, setDragGroupKey] = useState<string | null>(null)
  const [overGroupKey, setOverGroupKey] = useState<string | null>(null)

  // ---- Playback speed ----
  const [playbackRateDisplay, setPlaybackRateDisplay] = useState(1.0)

  // ---- Visualizer mode ----
  const [visualizerMode, setVisualizerMode] = useState<VisualizerMode>('off')

  // ---- Theme & Appearance ----
  const [currentTheme, setCurrentTheme] = useState<Theme>(PRESET_THEMES[0])
  const [customThemes, setCustomThemes] = useState<Theme[]>([])
  const [themeEditorOpen, setThemeEditorOpen] = useState(false)
  const [editingTheme, setEditingTheme] = useState<Theme | null>(null)
  const [accentMode, setAccentMode] = useState<'auto' | 'theme' | 'custom'>('auto')
  const [customAccentColor, setCustomAccentColor] = useState<string>('#ffffff')
  const [customCssInput, setCustomCssInput] = useState('')
  const [currentFont, setCurrentFont] = useState<string>('Original')
  const [animId, setAnimId] = useState<string>('playful')

  // Toggle for the global search bar shown in the window title bar.
  const [globalSearchEnabled, setGlobalSearchEnabled] = useState(true)

  // Overall UI scale (roughly 70% – 160%). Applied natively via Electron's
  // webFrame.setZoomFactor, so every unit scales together. Ranges are clamped.
  const [uiScale, setUiScale] = useState<number>(1.0)
  const [zoomHudVisible, setZoomHudVisible] = useState<boolean>(false)
  const zoomHudTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const zoomHudHoveredRef = useRef<boolean>(false)
  const [zoomDraft, setZoomDraft] = useState<number | null>(null)
  const zoomDraftRef = useRef<number | null>(null)
  const commitZoomDraft = (): void => {
    const draft = zoomDraftRef.current
    if (draft !== null) {
      zoomDraftRef.current = null
      setZoomDraft(null)
      setUiScale(clampUiScale(draft))
    }
  }
  const [frameGap, setFrameGap] = useState<number>(8)
  const [experimental3dButtons, setExperimental3dButtons] = useState<boolean>(false)
  const [launchAnim, setLaunchAnim] = useState<LaunchAnimMode>(() => {
    try {
      const v = window.localStorage.getItem('omus.launchAnim')
      if (v === 'cascade' || v === 'bloom' || v === 'wave' || v === 'minimal' || v === 'off') {
        return v
      }
    } catch {
      /* ignore */
    }
    return 'minimal'
  })
  const [showLaunchSplash, setShowLaunchSplash] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('omus.launchAnim') !== 'off'
    } catch {
      return true
    }
  })
  const [launchSplashKey, setLaunchSplashKey] = useState(0)
  const handleLaunchSplashDone = useCallback(() => setShowLaunchSplash(false), [])
  useEffect(() => {
    try {
      window.localStorage.setItem('omus.launchAnim', launchAnim)
    } catch {
      /* ignore */
    }
  }, [launchAnim])
  const [tabAnim, setTabAnim] = useState<TabAnimMode>(() => {
    try {
      const v = window.localStorage.getItem('omus.tabAnim')
      if (
        v === 'slide' ||
        v === 'rise' ||
        v === 'zoom' ||
        v === 'blur' ||
        v === 'fade' ||
        v === 'off'
      ) {
        return v
      }
    } catch {
      /* ignore */
    }
    return 'slide'
  })
  const [tabAnimKey, setTabAnimKey] = useState(0)
  const [tabSwitchDir, setTabSwitchDir] = useState<'left' | 'right' | 'none'>('none')
  useEffect(() => {
    try {
      window.localStorage.setItem('omus.tabAnim', tabAnim)
    } catch {
      /* ignore */
    }
  }, [tabAnim])
  useEffect(() => installSlidingIndicators(), [])
  useEffect(() => installCustomTooltips(), [])
  useEffect(() => installNiceTyping(), [])
  useEffect(() => installCascadeOpenings(), [])
  useEffect(() => installMorphButtons(), [])
  const clampFrameGap = (v: number): number => Math.min(20, Math.max(0, Math.round(v)))
  const clampUiScale = (v: number): number =>
    Math.min(1.6, Math.max(0.7, Math.round(v * 100) / 100))
  const clearZoomHudTimer = useCallback((): void => {
    if (zoomHudTimerRef.current !== null) {
      clearTimeout(zoomHudTimerRef.current)
      zoomHudTimerRef.current = null
    }
  }, [])
  const scheduleZoomHudHide = useCallback((): void => {
    clearZoomHudTimer()
    if (zoomHudHoveredRef.current) return
    zoomHudTimerRef.current = setTimeout(() => {
      zoomHudTimerRef.current = null
      setZoomHudVisible(false)
    }, 2600)
  }, [clearZoomHudTimer])
  const handleZoomHudHoverChange = useCallback(
    (hovered: boolean): void => {
      zoomHudHoveredRef.current = hovered
      if (hovered) {
        clearZoomHudTimer()
      } else if (zoomHudVisible) {
        scheduleZoomHudHide()
      }
    },
    [clearZoomHudTimer, scheduleZoomHudHide, zoomHudVisible]
  )
  useEffect(() => () => clearZoomHudTimer(), [clearZoomHudTimer])
  const changeUiScale = useCallback(
    (delta: number): void => {
      setUiScale((prev) => clampUiScale(prev + delta))
      setZoomHudVisible(true)
      scheduleZoomHudHide()
    },
    [scheduleZoomHudHide]
  )

  const effectiveFontName = currentTheme.fontName || currentFont
  const selectedFontPreset = PRESET_FONTS.find((f) => f.name === effectiveFontName)
  const activeFontFamily = selectedFontPreset
    ? `"${selectedFontPreset.family}", sans-serif`
    : `"${effectiveFontName}", sans-serif`
  const currentAnim = PRESET_ANIMATIONS.find((a) => a.id === animId) ?? PRESET_ANIMATIONS[1]
  const animOff = currentAnim.id === 'off'
  const uiTransition = currentAnim.uiTransition

  // ---- Lyrics display settings ----
  const [lyricFontSize, setLyricFontSize] = useState<number>(42)
  const [lyricAlignment, setLyricAlignment] = useState<'left' | 'center' | 'right'>('left')
  const [lyricLineGap, setLyricLineGap] = useState<number>(0.42)
  const [lyricInactiveBlur, setLyricInactiveBlur] = useState<number>(3)
  const [lyricDimLevel, setLyricDimLevel] = useState<number>(0.32)
  const [lyricActiveScale, setLyricActiveScale] = useState<number>(1.07)
  const [lyricUppercase, setLyricUppercase] = useState<boolean>(false)
  const [lyricBracketsSmall, setLyricBracketsSmall] = useState<boolean>(true)
  // Animation style for the active lyric line.
  const [lyricAnimation, setLyricAnimation] = useState<
    'scale' | 'slide' | 'glow' | 'fade' | 'wave'
  >('slide')
  // Word-by-word (karaoke) lyrics: 'auto' highlights words whenever the lyrics
  // carry word timings (enhanced/A2 LRC), 'interpolate' also spreads plain
  // line-synced lyrics word by word, 'off' keeps classic line-by-line sync.
  const [lyricWordSync, setLyricWordSync] = useState<LyricWordSyncMode>('off')

  // ---- Discord Rich Presence ----
  const [discordEnabled, setDiscordEnabled] = useState<boolean>(false)

  // Lyric animation styles available in Settings.
  const LYRIC_ANIM_OPTIONS: { id: LyricAnimationType; name: string }[] = [
    { id: 'scale', name: 'Scale' },
    { id: 'slide', name: 'Slide' },
    { id: 'glow', name: 'Glow' },
    { id: 'fade', name: 'Fade' },
    { id: 'wave', name: 'Wave' }
  ]

  // Word-by-word sync styles (lyrics options popup).
  const LYRIC_WORD_SYNC_OPTIONS: { id: LyricWordSyncMode; name: string; hint: string }[] = [
    { id: 'off', name: 'Off', hint: 'Line-by-line sync only.' },
    {
      id: 'auto',
      name: 'Karaoke words',
      hint: 'Highlight individual words as they are sung when word timings are available.'
    }
  ]

  /**
   * Preview tokens for the Settings → Lyrics card: renders the middle preview
   * line the way the current word-sync mode renders real lyrics (sung / active /
   * upcoming words), without touching the live lyric engine.
   */
  const previewWordTokens = (
    text: string
  ): { text: string; state: 'sung' | 'active' | 'upcoming' }[] | null => {
    if (lyricWordSync === 'off') return null
    const tokens = getLineWordTokens({ time: 0, text, endTime: 4 }, lyricWordSync === 'interpolate')
    if (!tokens) return null
    const wordCount = tokens.filter((t) => t.index >= 0).length
    if (wordCount === 0) return null
    const activeAt = Math.floor(wordCount / 2)
    return tokens.map((t) => ({
      text: t.text,
      state:
        t.index < 0 || t.index < activeAt ? 'sung' : t.index === activeAt ? 'active' : 'upcoming'
    }))
  }

  // ---- Toast ----
  const { toasts, addToast, removeToast } = useToast()

  // ---- Auto-update status (main → renderer progress events) ----
  const [updateStatus, setUpdateStatus] = useState<UpdateStatusEvent | null>(null)
  useEffect(() => {
    if (!window.api?.onUpdateStatus) return
    const unsubscribe = window.api.onUpdateStatus((status) => setUpdateStatus(status))
    return unsubscribe
  }, [])

  // ---- App version (shown at the bottom of Settings → Advanced) ----
  const [appVersion, setAppVersion] = useState('')
  useEffect(() => {
    window.api
      ?.getAppVersion?.()
      .then(setAppVersion)
      .catch(() => {
        /* empty */
      })
  }, [])
  // Deferred search keeps fast typing responsive while view switches commit immediately.
  const deferredSearchQuery = useDeferredValue(searchQuery)
  const viewLabelFor = useCallback((v: AppView): string => {
    switch (v) {
      case 'home':
        return 'Home'
      case 'library':
        return 'Library'
      case 'playlists':
        return 'Playlists'
      case 'discover':
        return 'Discover'
      case 'queue':
        return 'Up Next'
      case 'lyrics':
        return 'Lyrics'
      case 'settings':
        return 'Settings'
    }
  }, [])

  const contentRef = useRef<HTMLElement>(null)
  const tabStageRef = useRef<HTMLDivElement>(null)
  const tabAnimInstanceRef = useRef<Animation | null>(null)
  const tabScrollRef = useRef<Map<string, number>>(new Map())
  const tabAnimRef = useRef(tabAnim)
  const tabSwitchDirRef = useRef(tabSwitchDir)
  useEffect(() => {
    tabAnimRef.current = tabAnim
    tabSwitchDirRef.current = tabSwitchDir
  })

  const navigateView = useCallback(
    (v: AppView) => {
      if (contentRef.current) {
        tabScrollRef.current.set(`${activeTabId}:${view}`, contentRef.current.scrollTop)
      }
      setSelectedArtist(null)
      setView(v)
      setTabs((prev) =>
        prev.map((t) =>
          t.id === activeTabId
            ? {
                ...t,
                view: v,
                label: viewLabelFor(v),
                playlistId: v === 'playlists' ? t.playlistId : null,
                homeDetail: null
              }
            : t
        )
      )
    },
    [activeTabId, view, viewLabelFor]
  )

  const handleSelectTab = useCallback(
    (tabId: string) => {
      if (tabId === activeTabId) return
      const currentIdx = tabs.findIndex((t) => t.id === activeTabId)
      const targetIdx = tabs.findIndex((t) => t.id === tabId)
      const target = targetIdx >= 0 ? tabs[targetIdx] : undefined
      if (!target) return
      if (contentRef.current) {
        tabScrollRef.current.set(`${activeTabId}:${view}`, contentRef.current.scrollTop)
      }
      setSelectedArtist(null)
      setTabSwitchDir(targetIdx > currentIdx ? 'right' : 'left')
      setTabAnimKey((k) => k + 1)
      setActiveTabId(tabId)
      setView(target.view)
      if (target.view === 'playlists' && target.playlistId) {
        setSelectedPlaylistId(target.playlistId)
        void window.api.getPlaylistTracks(target.playlistId).then(setPlaylistTracks)
      } else if (target.view === 'playlists') {
        setSelectedPlaylistId(null)
        setPlaylistTracks([])
      }
    },
    [tabs, activeTabId, view]
  )

  useLayoutEffect(() => {
    const el = contentRef.current
    if (!el) return
    el.scrollTo(0, tabScrollRef.current.get(`${activeTabId}:${view}`) ?? 0)
  }, [activeTabId, view])

  useLayoutEffect(() => {
    const stage = tabStageRef.current
    const animMode = tabAnimRef.current
    const dir = tabSwitchDirRef.current
    if (!stage || tabAnimKey === 0 || animMode === 'off' || dir === 'none') return
    if (document.documentElement.classList.contains('is-window-resizing')) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    tabAnimInstanceRef.current?.cancel()
    const dirSign = dir === 'left' ? -1 : 1
    let keyframes: Keyframe[]
    let duration = 220
    let easing = 'cubic-bezier(0.16, 1, 0.3, 1)'

    switch (animMode) {
      case 'slide':
        keyframes = [
          { opacity: 0, transform: `translate3d(${22 * dirSign}px, 0, 0)` },
          { opacity: 1, transform: 'translate3d(0, 0, 0)' }
        ]
        break
      case 'rise':
        keyframes = [
          { opacity: 0, transform: 'translate3d(0, 14px, 0)' },
          { opacity: 1, transform: 'translate3d(0, 0, 0)' }
        ]
        break
      case 'zoom':
        keyframes = [
          { opacity: 0, transform: 'scale(0.978)' },
          { opacity: 1, transform: 'scale(1)' }
        ]
        duration = 200
        break
      case 'blur':
        keyframes = [
          { opacity: 0, filter: 'blur(4px)', transform: 'scale(0.99)' },
          { opacity: 1, filter: 'blur(0px)', transform: 'scale(1)' }
        ]
        duration = 230
        break
      case 'fade':
      default:
        keyframes = [{ opacity: 0 }, { opacity: 1 }]
        duration = 140
        easing = 'ease-out'
        break
    }

    tabAnimInstanceRef.current = stage.animate(keyframes, {
      duration,
      easing,
      fill: 'none'
    })
  }, [tabAnimKey])

  const handleCloseTab = useCallback(
    (tabId: string) => {
      if (tabs.length <= 1) return
      const prefix = `${tabId}:`
      for (const k of Array.from(tabScrollRef.current.keys())) {
        if (k.startsWith(prefix)) tabScrollRef.current.delete(k)
      }
      const idx = tabs.findIndex((t) => t.id === tabId)
      const nextTabs = tabs.filter((t) => t.id !== tabId)
      setTabs(nextTabs)
      if (tabId === activeTabId) {
        const fallback = nextTabs[Math.max(0, idx - 1)] || nextTabs[0]
        if (fallback) {
          setSelectedArtist(null)
          setTabSwitchDir('left')
          setTabAnimKey((k) => k + 1)
          setActiveTabId(fallback.id)
          setView(fallback.view)
          if (fallback.view === 'playlists' && fallback.playlistId) {
            setSelectedPlaylistId(fallback.playlistId)
            void window.api.getPlaylistTracks(fallback.playlistId).then(setPlaylistTracks)
          } else if (fallback.view === 'playlists') {
            setSelectedPlaylistId(null)
            setPlaylistTracks([])
          }
        }
      }
    },
    [tabs, activeTabId]
  )

  const handleNewTab = useCallback(
    (initialView: AppView = 'home') => {
      if (contentRef.current) {
        tabScrollRef.current.set(`${activeTabId}:${view}`, contentRef.current.scrollTop)
      }
      const id = `tab_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
      const newTab: WorkspaceTab = { id, view: initialView, label: viewLabelFor(initialView) }
      setSelectedArtist(null)
      setTabs((prev) => [...prev, newTab])
      setTabSwitchDir('right')
      setTabAnimKey((k) => k + 1)
      setActiveTabId(id)
      setView(initialView)
      if (initialView === 'playlists') {
        setSelectedPlaylistId(null)
        setPlaylistTracks([])
      }
    },
    [activeTabId, view, viewLabelFor]
  )

  const handleToggleDock = useCallback(
    (panel?: DockPanelType) => {
      if (!panel) {
        setDockOpen((v) => !v)
        return
      }
      if (dockOpen && dockPanel === panel) {
        setDockOpen(false)
      } else {
        setDockPanel(panel)
        setDockOpen(true)
      }
    },
    [dockOpen, dockPanel]
  )

  // ---- Audio engine callbacks ----
  const advanceToNextRef = useRef<() => void>(() => {})
  const handleNextRef = useRef<() => void>(() => {})
  const handlePrevRef = useRef<() => void>(() => {})

  const handleTrackEnded = useCallback(() => {
    advanceToNextRef.current()
  }, [])

  const handlePrevCb = useCallback(() => handlePrevRef.current(), [])
  const handleNextCb = useCallback(() => handleNextRef.current(), [])
  const handleSeamlessAdvanceRef = useRef<(trackId: string) => void>(() => {})
  const handleSeamlessAdvanceCb = useCallback(
    (trackId: string) => handleSeamlessAdvanceRef.current(trackId),
    []
  )

  const audioEngine = useAudioEngine(
    handleTrackEnded,
    handlePrevCb,
    handleNextCb,
    handleSeamlessAdvanceCb
  )
  const {
    isPlaying,
    currentTime,
    duration,
    volume: sliderVal,
    isMuted,
    isLoading,
    audioError,
    playTrack,
    togglePlay,
    cue,
    seek: rawSeek,
    seekRelative: rawSeekRelative,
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
  } = audioEngine

  const seek = useCallback(
    (secs: number) => {
      rawSeek(secs)
      setDiscordSyncNonce((n) => n + 1)
    },
    [rawSeek]
  )

  const seekRelative = useCallback(
    (delta: number) => {
      rawSeekRelative(delta)
      setDiscordSyncNonce((n) => n + 1)
    },
    [rawSeekRelative]
  )

  // Mirror currentTime in a ref so Discord RPC, settings persistence, and video sync
  // never re-run at 4Hz on every audio timeupdate tick.
  const currentTimeRef = useRef<number>(0)
  useEffect(() => {
    currentTimeRef.current = currentTime
  }, [currentTime])

  // Suppress CSS layout transitions & pause fluid orb keyframes while the user
  // actively drags a window edge so resizing/moving stays locked at 60-120fps
  // with zero flicker.
  useEffect(() => {
    let timer: number | null = null
    const onResize = (): void => {
      document.documentElement.classList.add('is-window-resizing')
      if (timer !== null) window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        timer = null
        document.documentElement.classList.remove('is-window-resizing')
      }, 140)
    }
    window.addEventListener('resize', onResize, { passive: true })
    return () => {
      window.removeEventListener('resize', onResize)
      if (timer !== null) window.clearTimeout(timer)
      document.documentElement.classList.remove('is-window-resizing')
    }
  }, [])

  // Keep the audio engine's transition & gapless config in sync with the settings.
  useEffect(() => {
    setSongTransition(songTransitionEnabled, songTransitionDuration)
  }, [songTransitionEnabled, songTransitionDuration, setSongTransition])

  useEffect(() => {
    setGapless(gaplessEnabled)
  }, [gaplessEnabled, setGapless])

  // Persist lightweight toggles & playHistory
  useEffect(() => {
    try {
      localStorage.setItem('omus.playHistory', JSON.stringify(playHistory))
    } catch {
      /* ignore */
    }
  }, [playHistory])

  useEffect(() => {
    try {
      localStorage.setItem('omus.autoContinue', String(autoContinue))
    } catch {
      /* ignore */
    }
  }, [autoContinue])

  useEffect(() => {
    document.documentElement.dataset.tooltipShortcuts = String(showTooltipShortcuts)
    try {
      localStorage.setItem('omus.showTooltipShortcuts', String(showTooltipShortcuts))
    } catch {
      /* ignore */
    }
  }, [showTooltipShortcuts])

  useEffect(() => {
    document.documentElement.dataset.niceTyping = String(niceTyping)
    document.documentElement.dataset.niceTypingIntensity = niceTypingIntensity
    try {
      localStorage.setItem('omus.niceTyping', String(niceTyping))
      localStorage.setItem('omus.niceTypingIntensity', niceTypingIntensity)
    } catch {
      /* ignore */
    }
  }, [niceTyping, niceTypingIntensity])

  useEffect(() => {
    document.documentElement.dataset.cascadeOpenings = String(cascadeOpenings)
    try {
      localStorage.setItem('omus.cascadeOpenings', String(cascadeOpenings))
    } catch {
      /* ignore */
    }
  }, [cascadeOpenings])

  useEffect(() => {
    try {
      localStorage.setItem('omus.minimizeToTray', String(minimizeToTray))
    } catch {
      /* ignore */
    }
    window.api?.setMinimizeToTray?.(minimizeToTray)
  }, [minimizeToTray])

  // Global media keys + system tray context actions
  useEffect(() => {
    if (!window.api?.onMediaControl) return
    return window.api.onMediaControl((action) => {
      if (action === 'play-pause') {
        void togglePlay()
      } else if (action === 'next') {
        handleNextRef.current()
      } else if (action === 'prev') {
        handlePrevRef.current()
      } else if (action === 'stop') {
        if (isPlaying) void togglePlay()
      }
    })
  }, [togglePlay, isPlaying])

  // ---- Lyrics engine ----
  const lyricsEngine = useLyrics(duration)
  const {
    setRawLyrics,
    parsedLyrics,
    isSyncedLyrics,
    hasWordTimings,
    offsetMs,
    setOffsetMs,
    plainScrollSpeed,
    setPlainScrollSpeed,
    getActiveLyricIndex,
    getWordState,
    fetchLyricsFromOnline,
    isFetchingLyrics: isFetchingCurrentLyrics
  } = lyricsEngine

  const activeLyricIndex = useMemo(
    () => getActiveLyricIndex(currentTime),
    [currentTime, getActiveLyricIndex]
  )

  // Word-by-word (karaoke) state — computed for the ACTIVE line only, so the
  // 4Hz re-render touches a single lyric line instead of the whole list (every
  // other line receives `null`, which keeps its memoized props stable).
  const activeWordState = useMemo(
    () =>
      lyricWordSync === 'off' || activeLyricIndex < 0
        ? null
        : getWordState(activeLyricIndex, currentTime, lyricWordSync === 'interpolate'),
    [lyricWordSync, activeLyricIndex, currentTime, getWordState]
  )

  // ----- Computed -----
  const currentTrack = currentIndex !== null && queue[currentIndex] ? queue[currentIndex] : null
  const isCurrentLiked = currentTrack ? likedTrackIds.includes(currentTrack.id) : false
  const progress = duration > 0 ? Math.min(1, Math.max(0, currentTime / duration)) : 0

  // Surface decode/file errors from the audio engine instead of failing silently
  const lastAudioErrShownRef = useRef<string | null>(null)
  useEffect(() => {
    if (!audioError) {
      lastAudioErrShownRef.current = null
      return
    }
    const key = `${currentTrack?.id || ''}:${audioError}`
    if (lastAudioErrShownRef.current === key) return
    lastAudioErrShownRef.current = key
    addToast(
      "Couldn't play track",
      currentTrack
        ? `"${currentTrack.title}" — file may be moved, deleted, or unsupported.`
        : audioError,
      'error'
    )
  }, [audioError, currentTrack, addToast])

  // Dynamic OS window title (Alt+Tab / taskbar preview shows the active song)
  const activeTrackTitle = currentTrack?.title
  const activeTrackArtist = currentTrack?.artist
  useEffect(() => {
    if (activeTrackTitle && isPlaying) {
      const artistSuffix = activeTrackArtist ? ` — ${activeTrackArtist}` : ''
      document.title = `${activeTrackTitle}${artistSuffix} · omus`
    } else {
      document.title = 'omus'
    }
  }, [activeTrackTitle, activeTrackArtist, isPlaying])

  // Butter-smooth lyric centering. Instead of snapping scrollTop (which "chops"),
  // we translate an inner .lyrics-track with a CSS transform — the compositor
  // glides it at 60fps with zero layout cost. The track gets dynamic top/bottom
  // padding (~42% of the viewport height) so the first and last lines can always
  // be centered and never get pinned under the fade mask or clipped. Works for
  // both the in-app and the fullscreen lyric panels. `instant` skips the glide
  // (used when opening fullscreen / switching tracks / resizing).
  const scrollLyricToCenter = useCallback(
    (
      viewport: HTMLDivElement | null,
      track: HTMLDivElement | null,
      index: number,
      instant = false
    ): void => {
      if (!viewport || !track) return
      const el = track.children[index] as HTMLElement | undefined
      if (!el) return

      const padY = Math.round(viewport.clientHeight * 0.42)
      track.style.paddingTop = `${padY}px`
      track.style.paddingBottom = `${padY}px`

      const target = el.offsetTop - (viewport.clientHeight - el.clientHeight) / 2
      const max = Math.max(0, track.scrollHeight - viewport.clientHeight)
      const clamped = Math.max(0, Math.min(max, target))

      if (instant) {
        track.style.transition = 'none'
        track.style.transform = `translateY(${-clamped}px)`
        void track.offsetHeight // force reflow so the next move animates again
        track.style.transition = ''
      } else {
        track.style.transform = `translateY(${-clamped}px)`
      }
    },
    []
  )

  // ----- Navigation & Lyrics auto-scroll -----
  useEffect(() => {
    // When before the first line (activeLyricIndex < 0), scroll line 0 into
    // view without marking it active so there's no blank space at the top.
    const targetIdx = activeLyricIndex >= 0 ? activeLyricIndex : 0
    if (view === 'lyrics') {
      scrollLyricToCenter(lyricsContainerRef.current, lyricsTrackRef.current, targetIdx)
    }
    if (isFullscreenCover) {
      scrollLyricToCenter(fullscreenLyricsRef.current, fullscreenLyricsTrackRef.current, targetIdx)
    }
  }, [activeLyricIndex, view, isFullscreenCover, scrollLyricToCenter])

  // Initial scroll when fullscreen opens — run ONLY on open/close, not on every
  // line change. (Including activeLyricIndex in deps here made this cancel the
  // smooth glide with an instant snap on each new line, which is why fullscreen
  // looked choppy while the normal view glided.) Read the live index via the ref
  // so the snap only happens once, when the panel mounts.
  useEffect(() => {
    if (isFullscreenCover) {
      const targetIdx = activeLyricIndexRef.current >= 0 ? activeLyricIndexRef.current : 0
      scrollLyricToCenter(
        fullscreenLyricsRef.current,
        fullscreenLyricsTrackRef.current,
        targetIdx,
        true
      )
    }
  }, [isFullscreenCover, fullscreenMode, scrollLyricToCenter])

  // Reset the lyric panels to the first line the instant a new track loads.
  // Without this the panel stays wherever the previous song left it (or sits
  // with a blank 42% top gap) while the first line hasn't become active yet.
  useEffect(() => {
    const pairs: [HTMLDivElement | null, HTMLDivElement | null][] = [
      [lyricsContainerRef.current, lyricsTrackRef.current],
      [fullscreenLyricsRef.current, fullscreenLyricsTrackRef.current]
    ]
    for (const [viewport, track] of pairs) {
      scrollLyricToCenter(viewport, track, 0, true)
    }
  }, [currentTrack?.id, scrollLyricToCenter])

  // Keep the ref in sync so resize-driven re-centering reads the live index.
  useEffect(() => {
    activeLyricIndexRef.current = activeLyricIndex
  }, [activeLyricIndex])

  // Never let a layout change (window/fullscreen resize, font load, lyric font
  // setting tweaks) leave the active line clipped under the fade masks or the
  // panel edges — re-center instantly whenever a mounted panel's box changes.
  useEffect(() => {
    const ro = new ResizeObserver(() => {
      const idx = activeLyricIndexRef.current >= 0 ? activeLyricIndexRef.current : 0
      if (view === 'lyrics') {
        scrollLyricToCenter(lyricsContainerRef.current, lyricsTrackRef.current, idx, true)
      }
      if (isFullscreenCover) {
        scrollLyricToCenter(
          fullscreenLyricsRef.current,
          fullscreenLyricsTrackRef.current,
          idx,
          true
        )
      }
    })
    if (lyricsContainerRef.current) ro.observe(lyricsContainerRef.current)
    if (fullscreenLyricsRef.current) ro.observe(fullscreenLyricsRef.current)
    return () => ro.disconnect()
  }, [view, isFullscreenCover, scrollLyricToCenter])

  // ---- Fullscreen auto-hiding playback chrome ----
  const armFsHideTimer = (): void => {
    if (fsHideTimerRef.current) window.clearTimeout(fsHideTimerRef.current)
    fsHideTimerRef.current = window.setTimeout(() => {
      setFsUiVisible(false)
      setFsLayoutMenuOpen(false)
    }, 3200)
  }

  // Wake the chrome on cursor movement: show it immediately and re-arm the hide
  // timer so it only disappears once the cursor stays still for a few seconds.
  const wakeFsControls = (): void => {
    setFsUiVisible(true)
    armFsHideTimer()
  }

  // Pause the hide-timer while the cursor hovers directly over the chrome bars.
  const holdFsControls = (): void => {
    if (fsHideTimerRef.current) {
      window.clearTimeout(fsHideTimerRef.current)
      fsHideTimerRef.current = null
    }
  }

  const releaseFsControls = (): void => {
    if (fsUiVisible) armFsHideTimer()
  }

  const clearFsHideTimer = (): void => {
    if (fsHideTimerRef.current) {
      window.clearTimeout(fsHideTimerRef.current)
      fsHideTimerRef.current = null
    }
  }

  // Opening / closing the fullscreen view resets its chrome so it always starts
  // hidden at rest and never leaks a pending hide-timer between sessions.
  const closeFullscreen = useCallback((): void => {
    clearFsHideTimer()
    setFsUiVisible(false)
    if (!isFullscreenCover) {
      setIsFullscreenClosing(false)
      return
    }
    setIsFullscreenClosing(true)
    if (fsCloseTimerRef.current) window.clearTimeout(fsCloseTimerRef.current)
    fsCloseTimerRef.current = window.setTimeout(() => {
      fsCloseTimerRef.current = null
      setIsFullscreenClosing(false)
      setIsFullscreenCover(false)
    }, 220)
  }, [isFullscreenCover])

  const toggleFullscreen = useCallback((): void => {
    clearFsHideTimer()
    setFsUiVisible(false)
    setTrackSlideDir('none')
    if (isFullscreenCover && !isFullscreenClosing) {
      closeFullscreen()
    } else {
      if (fsCloseTimerRef.current) {
        window.clearTimeout(fsCloseTimerRef.current)
        fsCloseTimerRef.current = null
      }
      setIsFullscreenClosing(false)
      setIsFullscreenCover(true)
    }
  }, [isFullscreenCover, isFullscreenClosing, closeFullscreen])

  // ---- Mini player mode ----
  // Dock/undock the window. The main process shrinks the window to an
  // always-on-top corner widget; this renderer then renders the MiniPlayer UI.
  const handleToggleMini = useCallback(() => {
    if (isMini) {
      setIsMini(false)
      void window.api.exitMiniMode()
      return
    }
    // Never leave the fullscreen now-playing view open inside the tiny window.
    clearFsHideTimer()
    if (fsCloseTimerRef.current) {
      window.clearTimeout(fsCloseTimerRef.current)
      fsCloseTimerRef.current = null
    }
    setIsFullscreenClosing(false)
    setFsUiVisible(false)
    setIsFullscreenCover(false)
    setIsMini(true)
    void window.api.enterMiniMode()
  }, [isMini])

  // MediaSession position state (throttled: OS interpolates from rate/timestamp;
  // only resync on track/play/rate/duration change or explicit >1.5s seek jump)
  const lastMediaPosSyncRef = useRef<{
    trackId: string | null
    isPlaying: boolean
    duration: number
    rate: number
    pos: number
    wall: number
  }>({ trackId: null, isPlaying: false, duration: 0, rate: 1, pos: 0, wall: 0 })
  useEffect(() => {
    if (!('mediaSession' in navigator) || duration <= 0) return
    const clamped = Math.min(currentTime, duration)
    const now = performance.now()
    const prev = lastMediaPosSyncRef.current
    const trackId = currentTrack?.id || null
    const stateChanged =
      prev.trackId !== trackId ||
      prev.isPlaying !== isPlaying ||
      Math.abs(prev.duration - duration) > 0.25 ||
      prev.rate !== playbackRateDisplay
    const elapsedSec = prev.isPlaying ? ((now - prev.wall) / 1000) * prev.rate : 0
    const jumped = Math.abs(clamped - (prev.pos + elapsedSec)) > 1.5
    if (!stateChanged && !jumped) return
    lastMediaPosSyncRef.current = {
      trackId,
      isPlaying,
      duration,
      rate: playbackRateDisplay,
      pos: clamped,
      wall: now
    }
    try {
      navigator.mediaSession.setPositionState({
        duration,
        playbackRate: playbackRateDisplay,
        position: clamped
      })
    } catch {
      /* non-fatal */
    }
  }, [currentTime, duration, playbackRateDisplay, isPlaying, currentTrack?.id])

  // ----- Persist lyrics (DB + all in-memory lists) -----
  const persistLyrics = useCallback(
    (track: Track, lyrics: string) => {
      const patch = (list: Track[]) => list.map((t) => (t.id === track.id ? { ...t, lyrics } : t))
      setLibrary(patch)
      setQueue(patch)
      setPlaylistTracks(patch)
      if (currentTrack?.id === track.id) setRawLyrics(lyrics)
      if (window.api?.updateTrackLyrics) window.api.updateTrackLyrics(track.id, lyrics)
    },
    [currentTrack, setRawLyrics]
  )

  // Fetch lyrics for the current track and persist them (used by the lyrics
  // settings popover in the header of the lyrics view).
  const handleFetchCurrentLyrics = useCallback(() => {
    if (!currentTrack) return
    fetchLyricsFromOnline(currentTrack).then((lrc) => {
      if (lrc) persistLyrics(currentTrack, lrc)
    })
  }, [currentTrack, fetchLyricsFromOnline, persistLyrics])

  const handleRemoveCurrentLyrics = useCallback(async () => {
    if (!currentTrack) return
    setRawLyrics('')
    setLyricsOptionsOpen(false)
    if (window.api?.updateTrackLyrics) {
      await window.api.updateTrackLyrics(currentTrack.id, '')
    }
    setLibrary((prev) => prev.map((t) => (t.id === currentTrack.id ? { ...t, lyrics: '' } : t)))
    setQueue((prev) => prev.map((t) => (t.id === currentTrack.id ? { ...t, lyrics: '' } : t)))
    setPlaylistTracks((prev) =>
      prev.map((t) => (t.id === currentTrack.id ? { ...t, lyrics: '' } : t))
    )
    addToast('Lyrics removed', currentTrack.title, 'info')
  }, [currentTrack, setRawLyrics, addToast])

  // ----- Per-track lyric offset persistence -----
  // The calibration offset is stored per track in the DB (tracks.lyrics_offset),
  // patched into the in-memory track lists, and restored when that track loads.
  const persistLyricOffset = useCallback((trackId: string, offsetMsValue: number) => {
    const safeOffset = Math.round(offsetMsValue) || 0
    const patch = (list: Track[]) =>
      list.map((t) => (t.id === trackId ? { ...t, lyrics_offset: safeOffset } : t))
    setLibrary(patch)
    setQueue(patch)
    setPlaylistTracks(patch)
    if (window.api?.updateTrackLyricOffset) window.api.updateTrackLyricOffset(trackId, safeOffset)
  }, [])

  // Adjust the live offset and immediately write the new value to the current
  // track's DB row + in-memory track objects. This runs in the click handler so
  // the value is saved before any subsequent track switch can happen, and it
  // closes over the fresh offsetMs/currentTrack from this render.
  const handleLyricOffsetSet = (nextMs: number): void => {
    const clamped = Math.max(-5000, Math.min(5000, Math.round(nextMs)))
    setOffsetMs(clamped)
    if (currentTrack) persistLyricOffset(currentTrack.id, clamped)
  }

  // ----- Auto-fetch lyrics when a track has none (toggleable in Settings) -----
  const maybeAutoFetchLyrics = useCallback(
    (track: Track, enabledOverride?: boolean) => {
      if ((enabledOverride ?? autoFetchLyrics) && track && !(track.lyrics || '').trim()) {
        fetchLyricsFromOnline(track).then((lrc) => {
          if (lrc) persistLyrics(track, lrc)
        })
      }
    },
    [autoFetchLyrics, fetchLyricsFromOnline, persistLyrics]
  )

  // Count every play and keep the recent trail. Called from the single choke
  // point that actually starts playback (loadAndPlayIndex), so manual plays,
  // skips, nexts and auto-advances all register — but startup resume does not.
  const recordPlay = useCallback((trackId: string): void => {
    setPlayCounts((prev) => ({ ...prev, [trackId]: (prev[trackId] || 0) + 1 }))
    setRecentlyPlayed((prev) => [trackId, ...prev.filter((id) => id !== trackId)].slice(0, 100))
    const now = Date.now()
    const hr = new Date(now).getHours()
    const isNight = hr >= 21 || hr < 5
    setPlayHistory((prev) => {
      const existing = prev[trackId]
      return {
        ...prev,
        [trackId]: {
          lastPlayed: now,
          nightPlays: (existing?.nightPlays || 0) + (isNight ? 1 : 0)
        }
      }
    })
  }, [])

  const smartPlaylists = useMemo(
    () => buildSmartPlaylists(library, playCounts, recentlyPlayed, playHistory),
    [library, playCounts, recentlyPlayed, playHistory]
  )

  // ----- Load track at index -----
  const loadAndPlayIndex = useCallback(
    async (index: number, customQueue?: Track[], keepSlideDir = false) => {
      const targetQueue = customQueue || queue
      if (index < 0 || index >= targetQueue.length) return
      if (!keepSlideDir) setTrackSlideDir('none')
      if (customQueue) setQueue(customQueue)

      const track = targetQueue[index]
      setCurrentIndex(index)
      setRawLyrics(track.lyrics || '')
      setOffsetMs(track.lyrics_offset || 0)
      maybeAutoFetchLyrics(track)
      recordPlay(track.id)

      await playTrack(track)
    },
    [queue, playTrack, setRawLyrics, setOffsetMs, maybeAutoFetchLyrics, recordPlay]
  )

  const advanceToNext = useCallback(() => {
    if (currentIndex === null || queue.length === 0) return
    if (repeatMode === 'one') {
      loadAndPlayIndex(currentIndex, undefined, true)
      return
    }
    setTrackSlideDir('next')
    if (shuffleOn && queue.length > 1) {
      shuffleHistoryRef.current.push(currentIndex)
      if (shuffleHistoryRef.current.length > 200) {
        shuffleHistoryRef.current.splice(0, shuffleHistoryRef.current.length - 200)
      }
      let nextIdx = Math.floor(Math.random() * queue.length)
      while (nextIdx === currentIndex) nextIdx = Math.floor(Math.random() * queue.length)
      loadAndPlayIndex(nextIdx, undefined, true)
      return
    }
    const nextIdx = currentIndex + 1
    if (nextIdx >= queue.length) {
      if (repeatMode === 'all') {
        loadAndPlayIndex(0, undefined, true)
        return
      }
      if (autoContinue && currentTrack && library.length > 1) {
        const excludeIds = new Set(queue.map((t) => t.id))
        const similar = pickSimilarTracks(currentTrack, library, excludeIds, playCounts, 8)
        if (similar.length > 0) {
          const nextQueue = [...queue, ...similar]
          loadAndPlayIndex(queue.length, nextQueue, true)
          addToast('Auto-Continue', `Queued ${similar.length} similar tracks`, 'info')
        }
      }
      return
    }
    loadAndPlayIndex(nextIdx, undefined, true)
  }, [
    currentIndex,
    queue,
    repeatMode,
    shuffleOn,
    loadAndPlayIndex,
    autoContinue,
    currentTrack,
    library,
    playCounts,
    addToast
  ])

  function handleNext() {
    setTrackSlideDir('next')
    if (currentIndex === null || queue.length === 0) return
    if (repeatMode === 'one') {
      loadAndPlayIndex(currentIndex, undefined, true)
      return
    }
    if (shuffleOn && queue.length > 1) {
      shuffleHistoryRef.current.push(currentIndex)
      if (shuffleHistoryRef.current.length > 200) {
        shuffleHistoryRef.current.splice(0, shuffleHistoryRef.current.length - 200)
      }
      let nextIdx = Math.floor(Math.random() * queue.length)
      while (nextIdx === currentIndex) nextIdx = Math.floor(Math.random() * queue.length)
      loadAndPlayIndex(nextIdx, undefined, true)
      return
    }
    const nextIdx = currentIndex + 1
    if (nextIdx >= queue.length) {
      if (repeatMode === 'all') {
        loadAndPlayIndex(0, undefined, true)
        return
      }
      if (autoContinue && currentTrack && library.length > 1) {
        const excludeIds = new Set(queue.map((t) => t.id))
        const similar = pickSimilarTracks(currentTrack, library, excludeIds, playCounts, 8)
        if (similar.length > 0) {
          const nextQueue = [...queue, ...similar]
          loadAndPlayIndex(queue.length, nextQueue, true)
          addToast('Auto-Continue', `Queued ${similar.length} similar tracks`, 'info')
        }
      }
      return
    }
    loadAndPlayIndex(nextIdx, undefined, true)
  }

  function handlePrev() {
    if (currentIndex === null || queue.length === 0) return
    if (currentTime > 3) {
      seek(0)
      return
    }
    setTrackSlideDir('prev')
    if (shuffleOn && shuffleHistoryRef.current.length > 0) {
      const prevIdx = shuffleHistoryRef.current.pop() as number
      loadAndPlayIndex(prevIdx, undefined, true)
      return
    }
    const prevIdx = currentIndex - 1
    if (prevIdx < 0) {
      if (repeatMode === 'all') loadAndPlayIndex(queue.length - 1, undefined, true)
      return
    }
    loadAndPlayIndex(prevIdx, undefined, true)
  }

  // Latest references for the stable audio-engine callbacks (avoids stale closures).
  useEffect(() => {
    advanceToNextRef.current = advanceToNext
    handleNextRef.current = handleNext
    handlePrevRef.current = handlePrev
    handleSeamlessAdvanceRef.current = (trackId: string) => {
      if (queue.length === 0) return
      let targetIdx =
        currentIndex !== null &&
        currentIndex + 1 < queue.length &&
        queue[currentIndex + 1].id === trackId
          ? currentIndex + 1
          : queue.findIndex((t) => t.id === trackId)
      if (repeatMode === 'one' && currentIndex !== null && queue[currentIndex]?.id === trackId) {
        targetIdx = currentIndex
      }
      if (targetIdx < 0) return
      const nextTrack = queue[targetIdx]
      setTrackSlideDir('next')
      setCurrentIndex(targetIdx)
      setRawLyrics(nextTrack.lyrics || '')
      setOffsetMs(nextTrack.lyrics_offset || 0)
      maybeAutoFetchLyrics(nextTrack)
      recordPlay(nextTrack.id)
    }
  })

  // Keep the next track preloaded on the standby audio deck for gapless & crossfade
  useEffect(() => {
    if (currentIndex === null || queue.length === 0 || shuffleOn) {
      preloadNextTrack(null)
      return
    }
    let nextTrack: Track | null = null
    if (repeatMode === 'one') {
      nextTrack = queue[currentIndex] || null
    } else if (currentIndex + 1 < queue.length) {
      nextTrack = queue[currentIndex + 1]
    } else if (repeatMode === 'all') {
      nextTrack = queue[0] || null
    }
    preloadNextTrack(nextTrack)
  }, [currentIndex, queue, repeatMode, shuffleOn, preloadNextTrack])

  const cueTrack = useCallback(
    async (index: number, offsetSecs = 0, sourceQueue?: Track[], autoFetchOverride?: boolean) => {
      const targetQueue = sourceQueue || queue
      if (index < 0 || index >= targetQueue.length) return
      if (sourceQueue) setQueue(sourceQueue)
      const track = targetQueue[index]
      setCurrentIndex(index)
      setRawLyrics(track.lyrics || '')
      setOffsetMs(track.lyrics_offset || 0)
      maybeAutoFetchLyrics(track, autoFetchOverride)

      // Load the source and seek into the live audio engine without
      // auto-playing (resumes later on user play gesture).
      await cue(track, offsetSecs)
    },
    [queue, setRawLyrics, setOffsetMs, cue, maybeAutoFetchLyrics]
  )

  const initActionsRef = useRef({
    applyEQPreset,
    setPreampGain,
    setEQBandGain,
    handleVolumeChange,
    setBalance,
    cueTrack,
    addToast,
    setPlainScrollSpeed
  })
  useEffect(() => {
    initActionsRef.current = {
      applyEQPreset,
      setPreampGain,
      setEQBandGain,
      handleVolumeChange,
      setBalance,
      cueTrack,
      addToast,
      setPlainScrollSpeed
    }
  })

  // ---- Initialization ----
  useEffect(() => {
    async function init() {
      const actions = initActionsRef.current
      try {
        if (window.api) {
          const [storedTracks, storedPlaylists, savedSettings] = await Promise.all([
            window.api.getLibrary(),
            window.api.getPlaylists(),
            window.api.getSettings ? window.api.getSettings() : null
          ])

          setLibrary(storedTracks)
          setPlaylists(storedPlaylists)
          if (storedTracks.length > 0) setQueue(storedTracks)

          const saved = savedSettings as SavedSettings
          if (saved) {
            const loadedCustomThemes = Array.isArray(saved.customThemes)
              ? saved.customThemes.filter(
                  (t): t is Theme =>
                    Boolean(t) && typeof t.id === 'string' && typeof t.name === 'string'
                )
              : []
            if (loadedCustomThemes.length > 0) setCustomThemes(loadedCustomThemes)
            const theme = [...PRESET_THEMES, ...loadedCustomThemes].find(
              (t) => t.id === saved.themeId
            )
            if (theme) setCurrentTheme({ ...theme, customCss: saved.customCss || '' })
            if (
              saved.accentMode === 'auto' ||
              saved.accentMode === 'theme' ||
              saved.accentMode === 'custom'
            )
              setAccentMode(saved.accentMode)
            if (
              typeof saved.customAccentColor === 'string' &&
              /^#[0-9a-f]{3,8}$/i.test(saved.customAccentColor)
            )
              setCustomAccentColor(saved.customAccentColor)
            if (saved.customCss) setCustomCssInput(saved.customCss)
            if (saved.fontName) setCurrentFont(saved.fontName)
            if (saved.animId) setAnimId(saved.animId)
            if (typeof saved.uiScale === 'number') setUiScale(saved.uiScale)
            if (typeof saved.frameGap === 'number') setFrameGap(clampFrameGap(saved.frameGap))
            if (typeof saved.experimental3dButtons === 'boolean')
              setExperimental3dButtons(saved.experimental3dButtons)
            if (
              saved.launchAnim === 'cascade' ||
              saved.launchAnim === 'bloom' ||
              saved.launchAnim === 'wave' ||
              saved.launchAnim === 'minimal' ||
              saved.launchAnim === 'off'
            )
              setLaunchAnim(saved.launchAnim)
            if (
              saved.tabAnim === 'slide' ||
              saved.tabAnim === 'rise' ||
              saved.tabAnim === 'zoom' ||
              saved.tabAnim === 'blur' ||
              saved.tabAnim === 'fade' ||
              saved.tabAnim === 'off'
            )
              setTabAnim(saved.tabAnim)
            if (typeof saved.showTooltipShortcuts === 'boolean') {
              setShowTooltipShortcuts(saved.showTooltipShortcuts)
            }
            if (typeof saved.niceTyping === 'boolean') {
              setNiceTyping(saved.niceTyping)
            }
            if (
              saved.niceTypingIntensity === 'subtle' ||
              saved.niceTypingIntensity === 'normal' ||
              saved.niceTypingIntensity === 'playful'
            ) {
              setNiceTypingIntensity(saved.niceTypingIntensity)
            }
            if (typeof saved.cascadeOpenings === 'boolean') {
              setCascadeOpenings(saved.cascadeOpenings)
            }
            if (saved.libraryLayout) setLibraryLayout(saved.libraryLayout)
            if (saved.libraryDensity) setLibraryDensity(saved.libraryDensity)
            if (saved.librarySortKey)
              setLibrarySort({
                key: saved.librarySortKey,
                dir: saved.librarySortDir === 'asc' ? 'asc' : 'desc'
              })
            if (typeof saved.showRemaining === 'boolean') setShowRemaining(saved.showRemaining)
            if (typeof saved.volume === 'number') actions.handleVolumeChange(saved.volume)
            if (typeof saved.shuffleOn === 'boolean') setShuffleOn(saved.shuffleOn)
            if (saved.repeatMode) setRepeatMode(saved.repeatMode)
            if (typeof saved.confirmBeforeDelete === 'boolean')
              setConfirmBeforeDelete(saved.confirmBeforeDelete)
            if (typeof saved.analyticsEnabled === 'boolean') {
              setAnalyticsEnabled(saved.analyticsEnabled)
              window.api?.setAnalyticsEnabled?.(saved.analyticsEnabled)
            }
            if (typeof saved.resumePlayback === 'boolean') setResumePlayback(saved.resumePlayback)
            if (typeof saved.autoFetchLyrics === 'boolean')
              setAutoFetchLyrics(saved.autoFetchLyrics)
            if (typeof saved.showLyricsPreview === 'boolean')
              setShowLyricsPreview(saved.showLyricsPreview)
            if (Array.isArray(saved.libraryOrder)) setCustomTrackOrder(saved.libraryOrder)
            if (typeof saved.songTransitionEnabled === 'boolean')
              setSongTransitionEnabled(saved.songTransitionEnabled)
            if (typeof saved.songTransitionDuration === 'number')
              setSongTransitionDuration(saved.songTransitionDuration)
            if (typeof saved.gaplessEnabled === 'boolean') setGaplessEnabled(saved.gaplessEnabled)
            if (typeof saved.autoContinue === 'boolean') setAutoContinue(saved.autoContinue)
            if (typeof saved.minimizeToTray === 'boolean') setMinimizeToTray(saved.minimizeToTray)
            if (typeof saved.fluidBgEnabled === 'boolean') setFluidBgEnabled(saved.fluidBgEnabled)
            if (typeof saved.fluidBgBlur === 'number') setFluidBgBlur(saved.fluidBgBlur)
            if (typeof saved.fluidBgOpacity === 'number') setFluidBgOpacity(saved.fluidBgOpacity)
            if (saved.fluidBgSpeed) setFluidBgSpeed(saved.fluidBgSpeed)
            if (typeof saved.fluidBgSaturation === 'number')
              setFluidBgSaturation(saved.fluidBgSaturation)
            if (saved.fluidBgMode) setFluidBgMode(saved.fluidBgMode)
            if (
              saved.fullscreenMode === 'normal' ||
              saved.fullscreenMode === 'blended' ||
              saved.fullscreenMode === 'cover'
            ) {
              setFullscreenMode(saved.fullscreenMode)
            }
            if (
              saved.fullscreenBlendedMetaPos === 'top' ||
              saved.fullscreenBlendedMetaPos === 'bottom' ||
              saved.fullscreenBlendedMetaPos === 'off'
            ) {
              setFullscreenBlendedMetaPos(saved.fullscreenBlendedMetaPos)
            }

            if (typeof saved.fullscreenAmbience === 'boolean')
              setFullscreenAmbience(saved.fullscreenAmbience)
            if (Array.isArray(saved.likedTrackIds)) setLikedTrackIds(saved.likedTrackIds)
            if (typeof saved.lyricFontSize === 'number') setLyricFontSize(saved.lyricFontSize)
            if (saved.lyricAlignment) setLyricAlignment(saved.lyricAlignment)
            if (typeof saved.lyricLineGap === 'number') setLyricLineGap(saved.lyricLineGap)
            if (typeof saved.lyricInactiveBlur === 'number')
              setLyricInactiveBlur(saved.lyricInactiveBlur)
            if (typeof saved.lyricDimLevel === 'number') setLyricDimLevel(saved.lyricDimLevel)
            if (typeof saved.lyricActiveScale === 'number')
              setLyricActiveScale(saved.lyricActiveScale)
            if (typeof saved.lyricUppercase === 'boolean') setLyricUppercase(saved.lyricUppercase)
            if (typeof saved.lyricBracketsSmall === 'boolean')
              setLyricBracketsSmall(saved.lyricBracketsSmall)
            if (saved.visualizerMode) setVisualizerMode(saved.visualizerMode)
            if (saved.eqPreset) actions.applyEQPreset(saved.eqPreset)
            if (typeof saved.eqPreamp === 'number') actions.setPreampGain(saved.eqPreamp, true)
            if (Array.isArray(saved.eqBands)) {
              saved.eqBands.forEach((g, idx) => actions.setEQBandGain(idx, g, true))
            }
            if (typeof saved.eqBalance === 'number') actions.setBalance(saved.eqBalance)
            if (saved.lyricAnimation) setLyricAnimation(saved.lyricAnimation)
            if (saved.lyricWordSync) setLyricWordSync(saved.lyricWordSync)
            if (typeof saved.discordEnabled === 'boolean') setDiscordEnabled(saved.discordEnabled)
            if (saved.playCounts && typeof saved.playCounts === 'object')
              setPlayCounts((prev) => ({ ...prev, ...saved.playCounts }))
            if (saved.playHistory && typeof saved.playHistory === 'object')
              setPlayHistory(saved.playHistory)
            if (Array.isArray(saved.recentlyPlayed))
              setRecentlyPlayed(
                saved.recentlyPlayed
                  .filter((id): id is string => typeof id === 'string')
                  .slice(0, 100)
              )
            if (typeof saved.railCollapsed === 'boolean') setRailCollapsed(saved.railCollapsed)
            if (typeof saved.railWidth === 'number') setRailWidth(saved.railWidth)
            if (typeof saved.dockOpen === 'boolean') setDockOpen(saved.dockOpen)
            if (
              saved.dockPanel === 'queue' ||
              saved.dockPanel === 'lyrics' ||
              saved.dockPanel === 'nowplaying' ||
              saved.dockPanel === 'liked'
            ) {
              setDockPanel(saved.dockPanel)
            }
            if (typeof saved.dockWidth === 'number') {
              setDockWidth(Math.min(480, Math.max(260, saved.dockWidth)))
            }
            if (typeof saved.plainLyricScrollSpeed === 'number') {
              actions.setPlainScrollSpeed(Math.max(0.4, Math.min(2.5, saved.plainLyricScrollSpeed)))
            }
            if (typeof saved.globalSearchEnabled === 'boolean')
              setGlobalSearchEnabled(saved.globalSearchEnabled)
            if (saved.onboardingDone === true) setOnboardingDone(true)
            if (Array.isArray(saved.watchedFolders)) {
              const folders = saved.watchedFolders.filter((f): f is string => typeof f === 'string')
              setWatchedFolders(folders)
              if (folders.length > 0 && window.api?.syncWatchedFolders) {
                void window.api
                  .syncWatchedFolders(folders)
                  .then(({ added }) => {
                    if (added.length > 0) {
                      setLibrary((prev) => {
                        const existing = new Set(prev.map((t) => t.id))
                        const fresh = added.filter((t) => !existing.has(t.id))
                        return fresh.length > 0 ? [...fresh, ...prev] : prev
                      })
                      actions.addToast(
                        `Synced ${added.length} new ${added.length === 1 ? 'track' : 'tracks'}`,
                        undefined,
                        'success'
                      )
                    }
                  })
                  .catch(() => {})
              }
            }

            if (saved.resumePlayback !== false && saved.lastTrackId && storedTracks.length > 0) {
              const idx = storedTracks.findIndex((t: Track) => t.id === saved.lastTrackId)
              if (idx >= 0) {
                actions.cueTrack(
                  idx,
                  saved.lastPositionSecs || 0,
                  storedTracks,
                  saved.autoFetchLyrics !== false
                )
              }
            }
          }

          // First run: no settings file exists yet (getSettings returns null) → the user has
          // never started omus. Show the onboarding tour; completed/skipped users skip it.
          if (saved === null || saved.onboardingDone === false) setShowOnboarding(true)
        }
      } catch (err) {
        console.error('[App] initialization failed', err)
        // Re-throw so the global error handler / error screen captures it and
        // shows the full stack for debugging and bug reports.
        throw err
      } finally {
        hydratedRef.current = true
        setIsInitializing(false)
      }
    }
    init()
    // Load Google Fonts with full weight axes so bold/extrabold UI & lyrics
    // use native font weights instead of DirectWrite faux-bolding.
    const fontFamilies = PRESET_FONTS.map((f) => {
      const encoded = encodeURIComponent(f.family).replace(/%20/g, '+')
      const weights = f.family === 'Space Grotesk' ? '400;500;600;700' : '400;500;600;700;800'
      return `family=${encoded}:wght@${weights}`
    }).join('&')
    const linkId = 'dynamic-google-fonts'
    if (!document.getElementById(linkId)) {
      const link = document.createElement('link')
      link.id = linkId
      link.rel = 'stylesheet'
      link.href = `https://fonts.googleapis.com/css2?${fontFamilies}&display=swap`
      document.head.appendChild(link)
    }
  }, [])

  // ---- Likes ----
  const toggleLikeTrack = (trackId: string) => {
    setLikedTrackIds((prev) =>
      prev.includes(trackId) ? prev.filter((id) => id !== trackId) : [...prev, trackId]
    )
  }

  // ---- Keyboard Shortcuts ----
  const toggleLyricsView = useCallback(() => {
    if (view === 'lyrics') {
      navigateView(previousView || 'library')
    } else {
      setPreviousView(view as 'home' | 'library' | 'playlists' | 'discover' | 'queue' | 'settings')
      navigateView('lyrics')
    }
  }, [view, previousView, navigateView])

  const shortcutActionsRef = useRef({
    togglePlay,
    toggleMute,
    seekRelative,
    toggleLikeTrack,
    toggleLyricsView,
    navigateView,
    closeFullscreen,
    toggleFullscreen
  })
  useEffect(() => {
    shortcutActionsRef.current = {
      togglePlay,
      toggleMute,
      seekRelative,
      toggleLikeTrack,
      toggleLyricsView,
      navigateView,
      closeFullscreen,
      toggleFullscreen
    }
  })

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const actions = shortcutActionsRef.current
      const activeEl = document.activeElement as HTMLElement | null
      const tag = activeEl?.tagName
      const isTextInput =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        Boolean(activeEl?.isContentEditable)

      // Universal popup QoL: Enter confirms primary action, Escape cancels/closes
      // even when focus is inside an input/select (or Ctrl/Cmd+Enter in a textarea).
      const overlays = document.querySelectorAll('.modal-overlay')
      const topOverlay = overlays.length > 0 ? overlays[overlays.length - 1] : null

      if (e.key === 'Enter' && topOverlay && !e.shiftKey && !e.altKey) {
        const isTextarea = tag === 'TEXTAREA'
        const isButtonOrLink = Boolean(activeEl?.closest('button, a[href]'))
        if (!isButtonOrLink && (!isTextarea || e.ctrlKey || e.metaKey)) {
          const primaryBtn = topOverlay.querySelector<HTMLButtonElement>(
            'button.btn-primary:not(:disabled), button[data-primary-action="true"]:not(:disabled)'
          )
          if (primaryBtn) {
            e.preventDefault()
            primaryBtn.click()
            return
          }
        }
      }

      if (isTextInput && e.key !== 'Escape') {
        return
      }
      // While the first-run onboarding is open, keep global shortcuts silent.
      if (showOnboarding) return

      if ((e.ctrlKey || e.metaKey) && e.key >= '1' && e.key <= '9') {
        const tabIdx = Number(e.key) - 1
        if (tabIdx < tabs.length) {
          e.preventDefault()
          handleSelectTab(tabs[tabIdx].id)
        }
        return
      }

      if ((e.ctrlKey || e.metaKey) && e.key === 'Tab') {
        if (tabs.length > 1) {
          e.preventDefault()
          const idx = tabs.findIndex((t) => t.id === activeTabId)
          const delta = e.shiftKey ? -1 : 1
          const nextIdx = (idx + delta + tabs.length) % tabs.length
          handleSelectTab(tabs[nextIdx].id)
        }
        return
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 't') {
        e.preventDefault()
        handleNewTab('home')
        return
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'w') {
        if (tabs.length > 1) {
          e.preventDefault()
          handleCloseTab(activeTabId)
        }
        return
      }

      const anyBlockingModal = Boolean(
        themeEditorOpen ||
        isLyricsSyncOpen ||
        isAboutOpen ||
        isUploadModalOpen ||
        isLibraryRefreshOpen ||
        isPlaylistMigrateOpen ||
        isSleepTimerOpen ||
        isAddTracksOpen ||
        tagEditorTrack ||
        isManualLyricsOpen ||
        isLyricsShareOpen ||
        videoDownloadPrompt ||
        confirmDialog ||
        albumEditTarget
      )

      if (e.key === 'Escape') {
        if (contextMenu) {
          setContextMenu(null)
          return
        }
        if (albumContextMenu) {
          setAlbumContextMenu(null)
          return
        }
        if (confirmDialog) {
          setConfirmDialog(null)
          return
        }
        if (isTextInput && !topOverlay) {
          activeEl?.blur()
          if (view === 'settings' && settingsSearch.trim()) setSettingsSearch('')
          return
        }
        if (isEqOpen) {
          setIsEqOpen(false)
          return
        }
        if (isSleepTimerOpen) {
          setIsSleepTimerOpen(false)
          return
        }
        if (isAboutOpen) {
          setIsAboutOpen(false)
          return
        }
        if (tagEditorTrack) {
          setTagEditorTrack(null)
          return
        }
        if (isManualLyricsOpen) {
          setIsManualLyricsOpen(false)
          return
        }
        if (isLyricsShareOpen) {
          setIsLyricsShareOpen(false)
          return
        }
        if (isLyricsSyncOpen) {
          setIsLyricsSyncOpen(false)
          return
        }
        if (isLibraryRefreshOpen) {
          setIsLibraryRefreshOpen(false)
          return
        }
        if (themeEditorOpen) {
          setThemeEditorOpen(false)
          return
        }
        if (isAddTracksOpen) {
          setIsAddTracksOpen(false)
          return
        }
        if (albumEditTarget) {
          setAlbumEditTarget(null)
          return
        }
        if (videoDownloadPrompt) {
          if (!videoDownloadPrompt.converting) setVideoDownloadPrompt(null)
          return
        }
        if (isUploadModalOpen) {
          if (!isParsing) setIsUploadModalOpen(false)
          return
        }
        if (lyricsOptionsOpen) {
          setLyricsOptionsOpen(false)
          return
        }
        if (isFullscreenCover) {
          actions.closeFullscreen()
          return
        }
        if (selectedArtist) {
          setSelectedArtist(null)
          return
        }
        return
      }

      // Never let Ctrl/Cmd/Alt combos (like Ctrl+K for Global Search) trigger single-key shortcuts.
      if (e.ctrlKey || e.metaKey || e.altKey) return
      // Keep single-key player/view shortcuts muted while a modal dialog or studio is open.
      if (anyBlockingModal || (isEqOpen && e.key !== 'e' && e.key !== 'E')) return

      // In mini mode only the transport-relevant shortcuts stay active; view
      // navigation / fullscreen / settings keys would otherwise act on the
      // hidden full UI while the tiny widget is on screen.
      if (isMini) {
        if (e.code === 'Space') {
          e.preventDefault()
          void actions.togglePlay()
        } else if (e.code === 'ArrowLeft') {
          e.preventDefault()
          if (e.shiftKey) handlePrevRef.current()
          else actions.seekRelative(-5)
        } else if (e.code === 'ArrowRight') {
          e.preventDefault()
          if (e.shiftKey) handleNextRef.current()
          else actions.seekRelative(5)
        } else if (e.key === 'm' || e.key === 'M') {
          e.preventDefault()
          actions.toggleMute()
        }
        return
      }

      if (e.code === 'Space') {
        e.preventDefault()
        void actions.togglePlay()
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault()
        if (e.shiftKey) handlePrevRef.current()
        else actions.seekRelative(-5)
      } else if (e.code === 'ArrowRight') {
        e.preventDefault()
        if (e.shiftKey) handleNextRef.current()
        else actions.seekRelative(5)
      } else if (e.key === 'l' || e.key === 'L') {
        e.preventDefault()
        actions.toggleLyricsView()
      } else if (e.key === 's' || e.key === 'S') {
        e.preventDefault()
        actions.navigateView(view === 'settings' ? previousView || 'library' : 'settings')
      } else if (e.key === 'q' || e.key === 'Q') {
        e.preventDefault()
        actions.navigateView(view === 'queue' ? 'library' : 'queue')
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault()
        actions.toggleMute()
      } else if (e.key === 'j' || e.key === 'J') {
        e.preventDefault()
        actions.seekRelative(-10)
      } else if (e.key === 'k' || e.key === 'K') {
        e.preventDefault()
        actions.seekRelative(10)
      } else if (e.key === 'h' || e.key === 'H') {
        e.preventDefault()
        if (currentTrack) actions.toggleLikeTrack(currentTrack.id)
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault()
        actions.toggleFullscreen()
      } else if (e.key === 'e' || e.key === 'E') {
        e.preventDefault()
        setIsEqOpen((v) => !v)
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault()
        setIsUploadModalOpen(true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    view,
    previousView,
    settingsSearch,
    isFullscreenCover,
    isEqOpen,
    isSleepTimerOpen,
    isAddTracksOpen,
    contextMenu,
    albumContextMenu,
    lyricsOptionsOpen,
    showOnboarding,
    currentTrack,
    isMini,
    tabs,
    activeTabId,
    handleSelectTab,
    handleNewTab,
    handleCloseTab,
    themeEditorOpen,
    isLyricsSyncOpen,
    isAboutOpen,
    isUploadModalOpen,
    isParsing,
    isLibraryRefreshOpen,
    isPlaylistMigrateOpen,
    tagEditorTrack,
    isManualLyricsOpen,
    isLyricsShareOpen,
    videoDownloadPrompt,
    confirmDialog,
    albumEditTarget,
    selectedArtist
  ])

  // ---- Persist Settings ----
  const buildSettings = useCallback(
    () => ({
      themeId: currentTheme.id,
      customThemes,
      accentMode,
      customAccentColor,
      customCss: currentTheme.customCss || '',
      fontName: currentFont,
      animId,
      libraryLayout,
      libraryDensity,
      librarySortKey: librarySort.key,
      librarySortDir: librarySort.dir,
      showRemaining,
      volume: sliderVal,
      shuffleOn,
      repeatMode,
      confirmBeforeDelete,
      analyticsEnabled,
      resumePlayback,
      autoFetchLyrics,
      showLyricsPreview,
      libraryOrder: customTrackOrder ?? undefined,
      songTransitionEnabled,
      songTransitionDuration,
      gaplessEnabled,
      autoContinue,
      minimizeToTray,
      fluidBgEnabled,
      fluidBgBlur,
      fluidBgOpacity,
      fluidBgSpeed,
      fluidBgSaturation,
      fluidBgMode,
      fullscreenMode,
      fullscreenBlendedMetaPos,
      fullscreenAmbience,
      likedTrackIds,
      lyricFontSize,
      lyricAlignment,
      lyricLineGap,
      lyricInactiveBlur,
      lyricDimLevel,
      lyricActiveScale,
      lyricUppercase,
      lyricBracketsSmall,
      lyricWordSync,
      visualizerMode,
      eqPreset: currentEQPreset,
      eqPreamp,
      eqBands: eqBands.map((b) => b.gain),
      eqBalance: balance,
      lyricAnimation,
      discordEnabled,
      lastTrackId: currentTrack?.id || null,
      lastPositionSecs: Math.floor(currentTimeRef.current),
      playCounts,
      recentlyPlayed,
      playHistory,
      railCollapsed,
      railWidth,
      globalSearchEnabled,
      uiScale,
      frameGap,
      experimental3dButtons,
      launchAnim,
      tabAnim,
      showTooltipShortcuts,
      niceTyping,
      niceTypingIntensity,
      cascadeOpenings,
      // Only ever persist `true` (tour finished) — omitted while false so we never
      // stamp the flag onto existing users' settings and re-trigger the tour.
      onboardingDone: onboardingDone || undefined,
      watchedFolders,
      dockOpen,
      dockPanel,
      dockWidth,
      plainLyricScrollSpeed: plainScrollSpeed
    }),
    [
      currentTheme,
      customThemes,
      accentMode,
      customAccentColor,
      currentFont,
      animId,
      libraryLayout,
      libraryDensity,
      librarySort,
      showRemaining,
      sliderVal,
      shuffleOn,
      repeatMode,
      confirmBeforeDelete,
      analyticsEnabled,
      resumePlayback,
      autoFetchLyrics,
      showLyricsPreview,
      songTransitionEnabled,
      songTransitionDuration,
      gaplessEnabled,
      autoContinue,
      minimizeToTray,
      customTrackOrder,
      fluidBgEnabled,
      fluidBgBlur,
      fluidBgOpacity,
      fluidBgSpeed,
      fluidBgSaturation,
      fluidBgMode,
      fullscreenMode,
      fullscreenBlendedMetaPos,
      fullscreenAmbience,
      likedTrackIds,
      lyricFontSize,
      lyricAlignment,
      lyricLineGap,
      lyricInactiveBlur,
      lyricDimLevel,
      lyricActiveScale,
      lyricUppercase,
      lyricBracketsSmall,
      lyricWordSync,
      visualizerMode,
      currentEQPreset,
      eqPreamp,
      eqBands,
      balance,
      lyricAnimation,
      discordEnabled,
      currentTrack,
      playCounts,
      recentlyPlayed,
      playHistory,
      railCollapsed,
      railWidth,
      globalSearchEnabled,
      uiScale,
      frameGap,
      experimental3dButtons,
      launchAnim,
      tabAnim,
      showTooltipShortcuts,
      niceTyping,
      niceTypingIntensity,
      cascadeOpenings,
      onboardingDone,
      watchedFolders,
      dockOpen,
      dockPanel,
      dockWidth,
      plainScrollSpeed
    ]
  )

  const buildSettingsRef = useRef(buildSettings)
  useEffect(() => {
    buildSettingsRef.current = buildSettings
  })

  // Mini mode is driven by the main process (window enter/exit handlers); keep
  // this renderer in sync so a reload while docked lands straight on the mini UI.
  useEffect(() => {
    if (!window.api?.onMiniModeChange) return
    return window.api.onMiniModeChange((mini) => setIsMini(mini))
  }, [])

  // Anonymous, silent feature & view usage tracking (deduped per session, batched in main).
  const trackedViewsRef = useRef<Set<string>>(new Set())
  const trackedFeaturesRef = useRef<Set<string>>(new Set())
  useEffect(() => {
    if (trackedViewsRef.current.has(view)) return
    trackedViewsRef.current.add(view)
    window.api?.trackEvent?.('view_opened', { view })
  }, [view])

  useEffect(() => {
    if (!isEqOpen || trackedFeaturesRef.current.has('eq')) return
    trackedFeaturesRef.current.add('eq')
    window.api?.trackEvent?.('feature_used', { feature: 'eq' })
  }, [isEqOpen])

  useEffect(() => {
    if (!isLyricsSyncOpen || trackedFeaturesRef.current.has('lyrics_sync_studio')) return
    trackedFeaturesRef.current.add('lyrics_sync_studio')
    window.api?.trackEvent?.('feature_used', { feature: 'lyrics_sync_studio' })
  }, [isLyricsSyncOpen])

  useEffect(() => {
    if (!themeEditorOpen || trackedFeaturesRef.current.has('theme_studio')) return
    trackedFeaturesRef.current.add('theme_studio')
    window.api?.trackEvent?.('feature_used', { feature: 'theme_studio' })
  }, [themeEditorOpen])

  useEffect(() => {
    if (!isMini || trackedFeaturesRef.current.has('mini_player')) return
    trackedFeaturesRef.current.add('mini_player')
    window.api?.trackEvent?.('feature_used', { feature: 'mini_player' })
  }, [isMini])

  useEffect(() => {
    if (visualizerMode === 'off') return
    const key = `visualizer:${visualizerMode}`
    if (trackedFeaturesRef.current.has(key)) return
    trackedFeaturesRef.current.add(key)
    window.api?.trackEvent?.('feature_used', { feature: 'visualizer', mode: visualizerMode })
  }, [visualizerMode])

  const customThemesRef = useRef<Theme[]>(customThemes)
  useEffect(() => {
    customThemesRef.current = customThemes
  }, [customThemes])

  const installImportedTheme = useCallback(
    (imported: Theme) => {
      const cleanName = imported.name.trim() || 'Imported Theme'
      const cleanAuthor = imported.author?.trim() || ''
      const existing = customThemesRef.current.find(
        (t) =>
          t.name.trim().toLowerCase() === cleanName.toLowerCase() &&
          (t.author?.trim().toLowerCase() || '') === cleanAuthor.toLowerCase()
      )
      const installed: Theme = {
        ...imported,
        id: existing ? existing.id : `custom-${Date.now()}`,
        name: cleanName,
        author: cleanAuthor || undefined,
        isCustom: true,
        customCss: imported.customCss || ''
      }
      setCustomThemes((prev) =>
        prev.some((t) => t.id === installed.id)
          ? prev.map((t) => (t.id === installed.id ? installed : t))
          : [...prev, installed]
      )
      setCurrentTheme(installed)
      addToast(
        'Theme imported',
        cleanAuthor ? `${cleanName} by ${cleanAuthor}` : cleanName,
        'success'
      )
    },
    [addToast]
  )

  useEffect(() => {
    void window.api?.consumePendingOmth?.().then((theme) => {
      if (theme) installImportedTheme(theme)
    })
    if (!window.api?.onThemeOpenOmth) return
    return window.api.onThemeOpenOmth((theme) => {
      installImportedTheme(theme)
    })
  }, [installImportedTheme])

  useEffect(() => {
    const handleOcfgResult = (result: boolean | 'invalid' | null) => {
      if (result === 'invalid') {
        addToast('Not a valid .ocfg file', 'Pick a config file exported by omus', 'error')
        return
      }
      if (result === true) {
        hydratedRef.current = false
        addToast('Settings imported', 'Reloading omus…', 'success')
        setTimeout(() => window.location.reload(), 900)
      }
    }
    void window.api?.consumePendingOcfg?.().then(handleOcfgResult)
    if (!window.api?.onSettingsOpenOcfg) return
    return window.api.onSettingsOpenOcfg(handleOcfgResult)
  }, [addToast])

  // Apply the UI scale to Electron's webFrame so the whole interface scales.
  // Keep the mini player locked at 1.0x so its compact window always fits cleanly.
  useEffect(() => {
    if (window.api?.setZoomFactor) window.api.setZoomFactor(isMini ? 1 : uiScale)
  }, [uiScale, isMini])

  // Ctrl + mouse wheel or Ctrl + +/- anywhere zooms the interface up/down and persists.
  useEffect(() => {
    const onWheel = (e: WheelEvent): void => {
      if (!e.ctrlKey || isMini) return
      e.preventDefault()
      const dy = (e as unknown as { deltaY?: number }).deltaY ?? 0
      changeUiScale(dy < 0 ? 0.05 : -0.05)
    }
    const onZoomKey = (e: KeyboardEvent): void => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || isMini) return
      if (e.key === '+' || e.key === '=' || e.code === 'NumpadAdd') {
        e.preventDefault()
        e.stopPropagation()
        changeUiScale(0.05)
      } else if (e.key === '-' || e.key === '_' || e.code === 'NumpadSubtract') {
        e.preventDefault()
        e.stopPropagation()
        changeUiScale(-0.05)
      }
    }
    window.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('keydown', onZoomKey, true)
    return () => {
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('keydown', onZoomKey, true)
    }
  }, [changeUiScale, isMini])

  useEffect(() => {
    if (!hydratedRef.current || !window.api?.saveSettings) return
    const handle = setTimeout(() => window.api.saveSettings(buildSettingsRef.current()), 600)
    return () => clearTimeout(handle)
  }, [
    currentTheme,
    customThemes,
    accentMode,
    customAccentColor,
    currentFont,
    animId,
    libraryLayout,
    libraryDensity,
    librarySort,
    showRemaining,
    sliderVal,
    shuffleOn,
    repeatMode,
    confirmBeforeDelete,
    analyticsEnabled,
    resumePlayback,
    autoFetchLyrics,
    showLyricsPreview,
    songTransitionEnabled,
    songTransitionDuration,
    gaplessEnabled,
    autoContinue,
    minimizeToTray,
    customTrackOrder,
    fluidBgEnabled,
    fluidBgBlur,
    fluidBgOpacity,
    fluidBgSpeed,
    fluidBgSaturation,
    fluidBgMode,
    fullscreenMode,
    fullscreenBlendedMetaPos,
    fullscreenAmbience,
    likedTrackIds,
    lyricFontSize,
    lyricAlignment,
    lyricLineGap,
    lyricInactiveBlur,
    lyricDimLevel,
    lyricActiveScale,
    lyricUppercase,
    lyricBracketsSmall,
    lyricWordSync,
    visualizerMode,
    currentEQPreset,
    eqPreamp,
    eqBands,
    balance,
    lyricAnimation,
    discordEnabled,
    playCounts,
    recentlyPlayed,
    playHistory,
    uiScale,
    frameGap,
    experimental3dButtons,
    launchAnim,
    tabAnim,
    showTooltipShortcuts,
    niceTyping,
    niceTypingIntensity,
    cascadeOpenings,
    onboardingDone,
    watchedFolders,
    dockOpen,
    dockPanel,
    dockWidth,
    plainScrollSpeed
  ])

  useEffect(() => {
    if (!hydratedRef.current || !window.api?.saveSettings) return
    window.api.saveSettings(buildSettingsRef.current())
  }, [isPlaying, currentTrack?.id])

  // Flush the latest settings (volume included) as the window closes, so the
  // debounced save above never loses the final state (e.g. set volume → quit).
  useEffect(() => {
    const flush = (): void => {
      if (!hydratedRef.current) return
      const settings = buildSettingsRef.current()
      if (window.api?.flushSettings) window.api.flushSettings(settings)
    }
    window.addEventListener('pagehide', flush)
    window.addEventListener('beforeunload', flush)
    return () => {
      window.removeEventListener('pagehide', flush)
      window.removeEventListener('beforeunload', flush)
    }
  }, [])

  // Complete / skip the first-run onboarding: hide the tour and persist the flag.
  const completeOnboarding = useCallback(() => {
    setShowOnboarding(false)
    setOnboardingDone(true)
  }, [])

  // Pause ambient CSS animations when the window is hidden or minimized
  useEffect(() => {
    const syncVisibility = (): void => {
      document.documentElement.dataset.windowHidden = document.hidden ? 'true' : 'false'
    }
    syncVisibility()
    document.addEventListener('visibilitychange', syncVisibility)
    return () => document.removeEventListener('visibilitychange', syncVisibility)
  }, [])

  // Save position every 5 seconds during playback
  useEffect(() => {
    if (!isPlaying) return
    const interval = setInterval(() => {
      if (hydratedRef.current && window.api?.saveSettings)
        window.api.saveSettings(buildSettingsRef.current())
    }, 5000)
    return () => clearInterval(interval)
  }, [isPlaying])

  // ---- Discord Rich Presence ----
  // Keep Discord in sync with what's playing. Timestamps are derived from the
  // current position so Discord's "elapsed" timer starts from the right place.
  // currentTime is read through currentTimeRef so the effect only fires on
  // track/play changes (not on every 250ms time tick).

  // ---- Music video mirror (fullscreen) ----
  // Music videos play through the regular audio engine (EQ, volume, visualizer
  // all keep working). The fullscreen <video> is therefore rendered *muted* and
  // acts as a picture-only mirror that stays frame-synced to the audio engine.
  const isVideoTrack = currentTrack ? isVideoFile(currentTrack.filepath) : false
  const videoSrc =
    isVideoTrack && currentTrack && window.api?.getMediaUrl
      ? window.api.getMediaUrl(currentTrack.filepath)
      : null

  useEffect(() => {
    if (!isFullscreenCover || !isVideoTrack || !videoSrc) return
    const video = videoRef.current
    if (!video) return

    // Snap to the audio engine's position the moment the picture is ready.
    const snapToAudio = (): void => {
      const audioT = currentTimeRef.current || 0
      const maxT =
        typeof video.duration === 'number' && isFinite(video.duration) ? video.duration : audioT
      try {
        video.currentTime = Math.max(0, Math.min(maxT, audioT))
      } catch {
        /* not seekable yet */
      }
    }

    if (video.readyState >= 1) snapToAudio()
    else video.addEventListener('loadedmetadata', snapToAudio, { once: true })

    // Periodic drift correction + play/pause mirroring. Only nudges the video
    // when it drifts more than a small amount so it never jitters frame-to-frame.
    const interval = setInterval(() => {
      if (!video) return
      if (isPlaying) {
        const p = video.play()
        if (p && typeof p.catch === 'function') p.catch(() => {})
      } else {
        video.pause()
      }
      const audioT = currentTimeRef.current || 0
      try {
        if (Math.abs(video.currentTime - audioT) > 0.35) {
          const maxT =
            typeof video.duration === 'number' && isFinite(video.duration) ? video.duration : audioT
          video.currentTime = Math.max(0, Math.min(maxT, audioT))
        }
      } catch {
        /* ignore transient seek errors */
      }
    }, 350)

    return () => {
      clearInterval(interval)
      video.removeEventListener('loadedmetadata', snapToAudio)
      video.pause()
    }
  }, [isFullscreenCover, isVideoTrack, videoSrc, currentTrack, isPlaying])

  // Snap the picture instantly on seeks/scrubs, instead of waiting for the next
  // drift-correction tick (which would show a stale frame for up to 350ms)..
  useEffect(() => {
    if (!isFullscreenCover || !isVideoTrack) return
    const video = videoRef.current
    if (!video) return
    const audioT = currentTimeRef.current || 0
    try {
      if (Math.abs((video.currentTime || 0) - audioT) > 0.5) {
        const maxT =
          typeof video.duration === 'number' && isFinite(video.duration) ? video.duration : audioT
        video.currentTime = Math.max(0, Math.min(maxT, audioT))
      }
    } catch {
      /* not seekable yet */
    }
  }, [currentTime, isFullscreenCover, isVideoTrack])
  useEffect(() => {
    window.api?.updateTrayState?.({
      title: currentTrack?.title || 'Nothing playing',
      artist: currentTrack?.artist || '',
      isPlaying
    })
  }, [currentTrack?.title, currentTrack?.artist, isPlaying])

  useEffect(() => {
    if (!discordEnabled || !window.api?.updateDiscordPresence) {
      window.api?.clearDiscordPresence?.()
      return
    }
    const nowSec = Math.floor(Date.now() / 1000)
    const elapsed = Math.max(0, currentTimeRef.current)
    window.api.updateDiscordPresence({
      title: currentTrack?.title || 'Nothing playing',
      artist: currentTrack?.artist || '',
      album: currentTrack?.album || '',
      isPlaying,
      startTimestamp: isPlaying ? Math.floor(nowSec - elapsed) : undefined,
      endTimestamp:
        isPlaying && duration > 0
          ? Math.floor(nowSec + Math.max(0, duration - elapsed))
          : undefined,
      duration
    })
  }, [
    discordEnabled,
    currentTrack?.id,
    currentTrack?.title,
    currentTrack?.artist,
    currentTrack?.album,
    isPlaying,
    duration,
    discordSyncNonce
  ])

  // ---- Helpers ----
  const formatTime = (secs: number) => {
    if (isNaN(secs) || secs < 0) return '0:00'
    return `${Math.floor(secs / 60)}:${Math.floor(secs % 60)
      .toString()
      .padStart(2, '0')}`
  }

  // ---- Upload / Import ----
  const openImportTracks = () => setIsUploadModalOpen(true)

  const addParsedToQueue = (parsed: PendingTrack[]) => {
    if (parsed.length === 0) return
    setPendingUploads((prev) => [...prev, ...parsed])
  }

  const handleFileSelect = async () => {
    setIsParsing(true)
    try {
      addParsedToQueue(await window.api.parseUploads())
    } finally {
      setIsParsing(false)
    }
  }

  const handleFolderSelect = async () => {
    setIsParsing(true)
    try {
      addParsedToQueue(await window.api.parseFolder())
    } finally {
      setIsParsing(false)
    }
  }

  const addDroppedPaths = async (paths: string[]) => {
    if (paths.length === 0) return
    setIsUploadModalOpen(true)
    setIsParsing(true)
    try {
      addParsedToQueue(await window.api.parsePaths(paths))
    } finally {
      setIsParsing(false)
    }
  }

  const walkDroppedEntry = (entry: FileSystemEntry, acc: string[]): Promise<void> => {
    return new Promise((resolve) => {
      if (entry.isFile) {
        const fileEntry = entry as FileSystemFileEntry
        fileEntry.file((file: File) => {
          const p = window.api.getPathForFile(file)
          if (p) acc.push(p)
          resolve()
        })
      } else if (entry.isDirectory) {
        const dirEntry = entry as FileSystemDirectoryEntry
        const reader = dirEntry.createReader()
        const readBatch = () => {
          reader.readEntries(async (entries: FileSystemEntry[]) => {
            if (entries.length === 0) return resolve()
            for (const child of entries) await walkDroppedEntry(child, acc)
            readBatch()
          })
        }
        readBatch()
      } else {
        resolve()
      }
    })
  }

  const collectDroppedPaths = (items: DataTransferItemList): Promise<string[]> => {
    const acc: string[] = []
    const entries: FileSystemEntry[] = []
    for (let i = 0; i < items.length; i++) {
      const item = items[i]
      const getAsEntry = (
        item as DataTransferItem & { webkitGetAsEntry?: () => FileSystemEntry | null }
      ).webkitGetAsEntry
      const entry = typeof getAsEntry === 'function' ? getAsEntry.call(item) : null
      if (entry) entries.push(entry)
      else {
        const f = item.getAsFile()
        if (f) {
          const p = window.api.getPathForFile(f)
          if (p) acc.push(p)
        }
      }
    }
    return Promise.all(entries.map((e) => walkDroppedEntry(e, acc))).then(() => acc)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(false)
    const items = e.dataTransfer.items
    if (!items || items.length === 0) return
    collectDroppedPaths(items).then(addDroppedPaths)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(true)
  }
  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(false)
  }

  const handleSelectCover = async () => {
    const b64 = await window.api.selectCover()
    if (b64) updatePendingTrack(editingIndex, 'cover', b64)
  }

  const handleSaveUploads = async () => {
    const saved = await window.api.saveTracks(pendingUploads)
    setLibrary((prev) => [...saved, ...prev])
    setQueue((prev) => [...prev, ...saved])
    setPendingUploads([])
    setIsUploadModalOpen(false)
    addToast(`${saved.length} track${saved.length > 1 ? 's' : ''} added`, undefined, 'success')
  }

  const updatePendingTrack = (index: number, field: keyof PendingTrack, value: string) => {
    setPendingUploads((prev) => {
      const updated = [...prev]
      updated[index] = { ...updated[index], [field]: value }
      return updated
    })
  }

  const removePendingTrack = (index: number) => {
    setPendingUploads((prev) => {
      const updated = prev.filter((_, i) => i !== index)
      if (editingIndex >= updated.length && updated.length > 0) setEditingIndex(updated.length - 1)
      return updated
    })
  }

  const fetchLyricsApi = async (track: PendingTrack) => {
    if (!track.title && !track.artist) {
      setLyricStatus('Title or Artist required')
      return
    }
    setIsFetchingLyrics(true)
    setLyricStatus('Searching LRCLIB...')
    try {
      const url = new URL('https://lrclib.net/api/get')
      url.searchParams.append('track_name', track.title)
      url.searchParams.append('artist_name', track.artist)
      if (track.album) url.searchParams.append('album_name', track.album)
      if (track.duration > 0)
        url.searchParams.append('duration', Math.round(track.duration).toString())
      const res = await fetch(url.toString(), { headers: { 'Lrclib-Client': 'omus v2.0.0' } })
      if (res.ok) {
        const data = await res.json()
        const lyrics = data.syncedLyrics || data.plainLyrics || ''
        if (lyrics) {
          updatePendingTrack(editingIndex, 'lyrics', lyrics)
          setLyricStatus('Lyrics Found!')
        } else {
          const sr = await fetch(
            `https://lrclib.net/api/search?q=${encodeURIComponent(`${track.artist} ${track.title}`)}`,
            { headers: { 'Lrclib-Client': 'omus v2.0.0' } }
          )
          if (sr.ok) {
            const results = await sr.json()
            const best =
              Array.isArray(results) && results.length > 0
                ? results.find((r) => r.syncedLyrics) || results[0]
                : null
            if (best) {
              const lrc = best.syncedLyrics || best.plainLyrics || ''
              if (lrc) {
                updatePendingTrack(editingIndex, 'lyrics', lrc)
                setLyricStatus('Lyrics Found!')
              } else setLyricStatus('No lyrics found')
            } else setLyricStatus('No results')
          } else setLyricStatus('Search failed')
        }
      } else setLyricStatus('Not found')
    } catch {
      setLyricStatus('Fetch failed')
    }
    setIsFetchingLyrics(false)
  }

  const refreshPlaylistCovers = useCallback(() => {
    window.api.getPlaylistCovers().then((m) => setPlaylistCovers(m || {}))
    window.api.getPlaylistCounts?.().then((c) => setPlaylistCounts(c || {}))
  }, [])

  // ---- Global Download Queue ----
  const cancelledDownloadIdsRef = useRef<Set<string>>(new Set())

  useEffect(() => {
    if (!window.api?.onDiscoverProgress) return
    return window.api.onDiscoverProgress((prog) => {
      setActiveDownloads((prev) => {
        const entry = prev[prog.id]
        if (!entry) return prev
        return { ...prev, [prog.id]: { ...entry, progress: prog } }
      })
    })
  }, [])

  const activeDownloadIdsRef = useRef<Set<string>>(new Set())

  const downloadDiscoverTrack = useCallback(
    async (item: DiscoverItem, silent = false): Promise<Track | null> => {
      if (!window.api?.discoverDownload || activeDownloadIdsRef.current.has(item.id)) return null
      activeDownloadIdsRef.current.add(item.id)
      cancelledDownloadIdsRef.current.delete(item.id)
      setActiveDownloads((prev) => ({
        ...prev,
        [item.id]: { item, progress: { id: item.id, stage: 'resolving', percent: 0 } }
      }))
      try {
        const saved = await window.api.discoverDownload(item)
        if (saved) {
          setLibrary((prev) => (prev.some((t) => t.id === saved.id) ? prev : [saved, ...prev]))
          const isVideoContainer = /\.(mp4|mkv|mov|avi|flv|wmv)$/i.test(saved.filepath || '')
          if (isVideoContainer && !silent) {
            setVideoDownloadPrompt({ track: saved })
          } else if (!silent) {
            addToast(
              'Downloaded & imported',
              `${saved.title}${saved.lyrics ? ' · Lyrics synced' : ''}`,
              'success'
            )
          }
          return saved
        }
        if (!silent && !cancelledDownloadIdsRef.current.has(item.id)) {
          addToast('Download failed', `No downloadable audio found for "${item.title}"`, 'error')
        }
        return null
      } catch (err) {
        if (!silent && !cancelledDownloadIdsRef.current.has(item.id)) {
          const rawMsg = err instanceof Error ? err.message : ''
          const cleanMsg = rawMsg
            .replace(/^Error invoking remote method '[^']+':\s*(?:Error:\s*)?/i, '')
            .trim()
          addToast('Download failed', cleanMsg || `Could not download "${item.title}"`, 'error')
        }
        return null
      } finally {
        activeDownloadIdsRef.current.delete(item.id)
        setActiveDownloads((prev) => {
          const copy = { ...prev }
          delete copy[item.id]
          return copy
        })
      }
    },
    [addToast]
  )

  const startDownload = useCallback(
    async (item: DiscoverItem, silent = false): Promise<boolean> => {
      const saved = await downloadDiscoverTrack(item, silent)
      return Boolean(saved)
    },
    [downloadDiscoverTrack]
  )

  const isDownloadCancelled = useCallback(
    (id: string): boolean => cancelledDownloadIdsRef.current.has(id),
    []
  )

  const cancelDownload = useCallback(
    (id: string) => {
      activeDownloadIdsRef.current.delete(id)
      cancelledDownloadIdsRef.current.add(id)
      void window.api?.discoverCancel?.(id)
      setActiveDownloads((prev) => {
        const copy = { ...prev }
        delete copy[id]
        return copy
      })
      addToast('Download cancelled', undefined, 'info')
    },
    [addToast]
  )

  const handleCancelAllDownloads = useCallback(() => {
    playlistImportCancelRef.current?.()
    const ids = Array.from(activeDownloadIdsRef.current)
    for (const id of ids) {
      activeDownloadIdsRef.current.delete(id)
      cancelledDownloadIdsRef.current.add(id)
      void window.api?.discoverCancel?.(id)
    }
    if (ids.length > 0) {
      setActiveDownloads({})
      addToast('Downloads cancelled', undefined, 'info')
    }
  }, [addToast])

  // ---- Track deletion ----
  const handleDeleteTrack = useCallback(
    async (trackId: string, e?: React.MouseEvent) => {
      e?.stopPropagation()
      const runDelete = async () => {
        const success = await window.api.deleteTrack(trackId)
        if (success) {
          setLibrary((prev) => prev.filter((t) => t.id !== trackId))
          const activeId =
            currentIndexRef.current !== null ? queueRef.current[currentIndexRef.current]?.id : null
          const nextQueue = queueRef.current.filter((t) => t.id !== trackId)
          setQueue(nextQueue)
          if (activeId) {
            const nextIdx = nextQueue.findIndex((t) => t.id === activeId)
            setCurrentIndex(nextIdx >= 0 ? nextIdx : null)
          }
          setPlaylistTracks((prev) => prev.filter((t) => t.id !== trackId))
          refreshPlaylistCovers()
          addToast('Track deleted', undefined, 'info')
        }
      }
      if (confirmBeforeDelete) {
        setConfirmDialog({
          title: 'Delete Track',
          message: 'Delete this track? This cannot be undone.',
          confirmLabel: 'Delete',
          onConfirm: runDelete
        })
        return
      }
      await runDelete()
    },
    [confirmBeforeDelete, refreshPlaylistCovers, addToast]
  )

  const handlePruneMissingTracks = useCallback(async () => {
    if (isPruningLibrary || !window.api?.pruneMissingTracks) return
    setIsPruningLibrary(true)
    try {
      const { removedIds, checked } = await window.api.pruneMissingTracks()
      if (removedIds.length > 0) {
        const missingSet = new Set(removedIds)
        setLibrary((prev) => prev.filter((t) => !missingSet.has(t.id)))
        setQueue((prev) => prev.filter((t) => !missingSet.has(t.id)))
        setPlaylistTracks((prev) => prev.filter((t) => !missingSet.has(t.id)))
        refreshPlaylistCovers()
        addToast(
          `Removed ${removedIds.length} missing ${removedIds.length === 1 ? 'track' : 'tracks'}`,
          undefined,
          'info'
        )
      } else {
        addToast(
          'Library is clean',
          `All ${checked} ${checked === 1 ? 'track' : 'tracks'} found on disk`,
          'success'
        )
      }
    } finally {
      setIsPruningLibrary(false)
    }
  }, [isPruningLibrary, refreshPlaylistCovers, addToast])

  const handleSyncWatchedFolders = useCallback(
    async (foldersToSync?: string[]) => {
      const targets = foldersToSync ?? watchedFolders
      if (isSyncingFolders || targets.length === 0 || !window.api?.syncWatchedFolders) return
      setIsSyncingFolders(true)
      try {
        const { added, scannedFolders } = await window.api.syncWatchedFolders(targets)
        if (added.length > 0) {
          setLibrary((prev) => {
            const existing = new Set(prev.map((t) => t.id))
            const fresh = added.filter((t) => !existing.has(t.id))
            return fresh.length > 0 ? [...fresh, ...prev] : prev
          })
          addToast(
            `Imported ${added.length} new ${added.length === 1 ? 'track' : 'tracks'}`,
            `Scanned ${scannedFolders} ${scannedFolders === 1 ? 'folder' : 'folders'}`,
            'success'
          )
        } else {
          addToast(
            'Folders up to date',
            `Scanned ${scannedFolders} ${scannedFolders === 1 ? 'folder' : 'folders'}`,
            'info'
          )
        }
      } finally {
        setIsSyncingFolders(false)
      }
    },
    [watchedFolders, isSyncingFolders, addToast]
  )

  const handleAddWatchedFolder = useCallback(async () => {
    if (!window.api?.pickFolder) return
    const folder = await window.api.pickFolder()
    if (!folder) return
    if (watchedFolders.includes(folder)) {
      addToast('Folder already watched', folder, 'info')
      return
    }
    const next = [...watchedFolders, folder]
    setWatchedFolders(next)
    void handleSyncWatchedFolders(next)
  }, [watchedFolders, addToast, handleSyncWatchedFolders])

  const handleRemoveWatchedFolder = useCallback((folder: string) => {
    setWatchedFolders((prev) => prev.filter((f) => f !== folder))
  }, [])

  // ---- Tag Editor ----
  const handleSaveTagEdit = async (updated: Track) => {
    if (!window.api?.updateTrackMetadata) return
    await window.api.updateTrackMetadata({
      id: updated.id,
      title: updated.title,
      artist: updated.artist,
      album: updated.album,
      cover: updated.cover,
      lyrics: updated.lyrics
    })
    setLibrary((prev) => prev.map((t) => (t.id === updated.id ? { ...t, ...updated } : t)))
    setQueue((prev) => prev.map((t) => (t.id === updated.id ? { ...t, ...updated } : t)))
    setPlaylistTracks((prev) => prev.map((t) => (t.id === updated.id ? { ...t, ...updated } : t)))
    if (currentTrack?.id === updated.id) setRawLyrics(updated.lyrics || '')
    addToast('Track metadata saved', undefined, 'success')
    setTagEditorTrack(null)
  }

  // ---- Playlists ----
  const handleCreatePlaylist = async () => {
    if (!newPlaylistName.trim()) return
    const playlist = await window.api.createPlaylist(newPlaylistName.trim())
    setPlaylists((prev) => [playlist, ...prev])
    setNewPlaylistName('')
    setSelectedPlaylistId(playlist.id)
    setDetailSearch('')
    const tracks = await window.api.getPlaylistTracks(playlist.id)
    setPlaylistTracks(tracks)
  }

  const handleDeletePlaylist = async (playlistId: string, e?: React.MouseEvent | null) => {
    if (e) e.stopPropagation()
    setOptionsOpen(false)
    const runDelete = async () => {
      const success = await window.api.deletePlaylist(playlistId)
      if (success) {
        setPlaylists((prev) => prev.filter((p) => p.id !== playlistId))
        if (selectedPlaylistId === playlistId) {
          setSelectedPlaylistId(null)
          setPlaylistTracks([])
          setDetailSearch('')
        }
      }
    }
    if (confirmBeforeDelete) {
      setConfirmDialog({
        title: 'Delete Playlist',
        message: 'Delete this playlist? Your tracks stay in your library.',
        confirmLabel: 'Delete',
        onConfirm: runDelete
      })
      return
    }
    await runDelete()
  }

  const handleSelectPlaylist = useCallback(async (playlistId: string) => {
    setSelectedPlaylistId(playlistId)
    setDetailSearch('')
    const tracks = await window.api.getPlaylistTracks(playlistId)
    setPlaylistTracks(tracks)
  }, [])

  const handleBackToPlaylists = () => {
    setSelectedPlaylistId(null)
    setPlaylistTracks([])
    setDetailSearch('')
  }

  // ---- Global search (title-bar) actions ----
  const handleGlobalPlayTrack = useCallback(
    (t: Track) => {
      void loadAndPlayIndex(0, [t])
    },
    [loadAndPlayIndex]
  )

  const handleGlobalOpenAlbum = useCallback(
    (key: string) => {
      setSelectedArtist(null)
      closeFullscreen()
      setLibraryLayout('group')
      setSelectedLibraryAlbumKey(key)
      setLikedOnly(false)
      navigateView('library')
    },
    [navigateView, closeFullscreen]
  )

  const handleGlobalOpenArtist = useCallback(
    (name: string) => {
      openArtistPage(name)
    },
    [openArtistPage]
  )

  const handleGlobalOpenPlaylist = useCallback(
    (id: string) => {
      void handleSelectPlaylist(id)
      navigateView('playlists')
    },
    [handleSelectPlaylist, navigateView]
  )

  const handleGlobalSearchLibrary = useCallback(
    (q: string) => {
      setSearchQuery(q)
      navigateView('library')
    },
    [navigateView]
  )

  const handleGlobalSearchDiscover = useCallback(
    (q: string) => {
      setDiscoverSearchRequest({ id: Date.now(), query: q })
      navigateView('discover')
    },
    [navigateView]
  )

  // ---- Sidebar resize (drag the rail's right edge) ----
  const handleRailResizeStart = (e: React.PointerEvent): void => {
    e.preventDefault()
    setRailResizing(true)
    const startX = e.clientX
    const startW = railWidth
    const onMove = (ev: PointerEvent): void => {
      const w = Math.min(280, Math.max(72, startW + (ev.clientX - startX)))
      setRailWidth(w)
    }
    const onUp = (): void => {
      setRailResizing(false)
      document.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerup', onUp)
    }
    document.addEventListener('pointermove', onMove)
    document.addEventListener('pointerup', onUp)
  }

  // ---- Right dock resize (drag the dock's left edge) ----
  const handleDockResizeStart = (e: React.PointerEvent): void => {
    e.preventDefault()
    setDockResizing(true)
    const startX = e.clientX
    const startW = dockWidth
    const onMove = (ev: PointerEvent): void => {
      const w = Math.min(480, Math.max(260, startW - (ev.clientX - startX)))
      setDockWidth(w)
    }
    const onUp = (): void => {
      setDockResizing(false)
      document.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerup', onUp)
    }
    document.addEventListener('pointermove', onMove)
    document.addEventListener('pointerup', onUp)
  }

  const handleOpenAddTracks = () => {
    setAddSelection(new Set())
    setAddSearch('')
    setIsAddTracksOpen(true)
  }

  const toggleAddSelection = (id: string) => {
    setAddSelection((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const handleConfirmAddTracks = async () => {
    if (!selectedPlaylistId) return
    for (const id of addSelection) await window.api.addTrackToPlaylist(selectedPlaylistId, id)
    const tracks = await window.api.getPlaylistTracks(selectedPlaylistId)
    setPlaylistTracks(tracks)
    refreshPlaylistCovers()
    setIsAddTracksOpen(false)
    addToast(
      `${addSelection.size} track${addSelection.size > 1 ? 's' : ''} added to playlist`,
      undefined,
      'success'
    )
  }

  const handlePlayPlaylistTrack = (trackId: string) => {
    const idx = playlistTracks.findIndex((t) => t.id === trackId)
    if (idx >= 0) loadAndPlayIndex(idx, playlistTracks)
  }

  const handleAddTrackToPlaylist = useCallback(
    async (trackId: string, val: string) => {
      if (!val) return
      await window.api.addTrackToPlaylist(val, trackId)
      if (selectedPlaylistId === val) {
        const tracks = await window.api.getPlaylistTracks(val)
        setPlaylistTracks(tracks)
      }
      refreshPlaylistCovers()
      addToast('Added to playlist', undefined, 'success')
    },
    [selectedPlaylistId, refreshPlaylistCovers, addToast]
  )

  const handleRemoveFromPlaylist = async (
    playlistId: string,
    trackId: string,
    e?: React.MouseEvent
  ) => {
    e?.stopPropagation()
    await window.api.removeTrackFromPlaylist(playlistId, trackId)
    setPlaylistTracks((prev) => prev.filter((t) => t.id !== trackId))
    refreshPlaylistCovers()
  }

  useEffect(() => {
    refreshPlaylistCovers()
  }, [playlists, refreshPlaylistCovers])

  const startRename = () => {
    cancelRenameRef.current = false
    setRenameValue(selectedPlaylist?.name || '')
    setIsRenaming(true)
    setOptionsOpen(false)
  }

  const handleCommitRename = async () => {
    if (cancelRenameRef.current) {
      cancelRenameRef.current = false
      return
    }
    const name = renameValue.trim()
    if (!name) {
      setIsRenaming(false)
      setRenameValue(selectedPlaylist?.name || '')
      return
    }
    if (selectedPlaylistId && selectedPlaylist && name !== selectedPlaylist.name) {
      await window.api.updatePlaylist(selectedPlaylistId, { name })
      setPlaylists((prev) => prev.map((p) => (p.id === selectedPlaylistId ? { ...p, name } : p)))
    }
    setIsRenaming(false)
  }

  const patchSelectedPlaylistCover = (patch: Partial<Playlist>) => {
    if (!selectedPlaylistId) return
    setPlaylists((prev) => prev.map((p) => (p.id === selectedPlaylistId ? { ...p, ...patch } : p)))
  }

  const handleSetCover = async (
    cover_type: 'auto' | 'gradient' | 'image',
    cover_gradient?: string | null,
    cover_image?: string | null
  ) => {
    if (!selectedPlaylistId) return
    const patch: Partial<Playlist> = { cover_type }
    if (cover_gradient !== undefined) patch.cover_gradient = cover_gradient
    if (cover_image !== undefined) patch.cover_image = cover_image
    if (cover_type === 'auto') {
      patch.cover_gradient = null
      patch.cover_image = null
    }
    await window.api.updatePlaylist(selectedPlaylistId, patch)
    patchSelectedPlaylistCover(patch)
  }

  const handleCoverFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => handleSetCover('image', null, String(reader.result))
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  const handleExportPlaylist = async () => {
    if (!selectedPlaylistId) return
    setOptionsOpen(false)
    const ok = await window.api.exportPlaylist(selectedPlaylistId)
    if (!ok) addToast('Export cancelled or no tracks to export.', undefined, 'info')
    else addToast('Playlist exported', undefined, 'success')
  }

  const handleImportPlaylist = async (): Promise<boolean> => {
    if (!window.api?.importPlaylist) return false
    const pl = await window.api.importPlaylist()
    if (pl) {
      setPlaylists((prev) => [pl, ...prev])
      refreshPlaylistCovers()
      addToast(`Playlist "${pl.name}" imported`, undefined, 'success')
      return true
    }
    return false
  }

  const SORT_LABELS: Record<string, string> = {
    default: 'Original',
    title: 'Title',
    artist: 'Artist',
    album: 'Album',
    duration: 'Duration'
  }

  const cycleSort = (key: SortConfig['key']) => {
    setPlaylistSort((s) =>
      s.key === key ? { key: s.key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }
    )
  }

  const handleMoveQueueItem = useCallback(
    (index: number, direction: 'up' | 'down') => {
      const targetIndex = direction === 'up' ? index - 1 : index + 1
      if (targetIndex < 0 || targetIndex >= queue.length) return
      const newQueue = [...queue]
      const [movedItem] = newQueue.splice(index, 1)
      newQueue.splice(targetIndex, 0, movedItem)
      setQueue(newQueue)
      if (currentIndex === index) setCurrentIndex(targetIndex)
      else if (currentIndex === targetIndex) setCurrentIndex(index)
    },
    [queue, currentIndex]
  )

  const handleReorderQueue = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (
        fromIndex === toIndex ||
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= queue.length ||
        toIndex >= queue.length
      ) {
        return
      }
      const newQueue = [...queue]
      const [movedItem] = newQueue.splice(fromIndex, 1)
      newQueue.splice(toIndex, 0, movedItem)
      setQueue(newQueue)
      if (currentIndex === fromIndex) {
        setCurrentIndex(toIndex)
      } else if (currentIndex !== null) {
        if (fromIndex < currentIndex && toIndex >= currentIndex) {
          setCurrentIndex(currentIndex - 1)
        } else if (fromIndex > currentIndex && toIndex <= currentIndex) {
          setCurrentIndex(currentIndex + 1)
        }
      }
    },
    [queue, currentIndex]
  )

  const handleRemoveFromQueue = useCallback(
    (index: number) => {
      const newQueue = queue.filter((_, i) => i !== index)
      setQueue(newQueue)
      if (currentIndex === index) {
        setCurrentIndex(null)
      } else if (currentIndex !== null && currentIndex > index) setCurrentIndex(currentIndex - 1)
    },
    [queue, currentIndex]
  )

  const handleClearQueue = () => {
    setQueue([])
    setCurrentIndex(null)
  }

  // QoL: shuffle upcoming queue (Fisher-Yates, keeps current track pinned at top).
  const handleShuffleQueue = useCallback(() => {
    if (currentIndex === null || queue.length <= 1) {
      addToast('Nothing to shuffle', 'Queue needs at least 2 tracks', 'info')
      return
    }
    setQueue((prev) => {
      const head = prev.slice(0, currentIndex + 1)
      const tail = prev.slice(currentIndex + 1)
      for (let i = tail.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[tail[i], tail[j]] = [tail[j], tail[i]]
      }
      return [...head, ...tail]
    })
    addToast('Queue shuffled', 'Upcoming tracks reordered', 'success')
  }, [currentIndex, queue.length, addToast])

  // QoL: remove duplicate tracks from the queue (keeps first occurrence).
  const handleDedupeQueue = useCallback(() => {
    if (queue.length <= 1) return
    const seen = new Set<string>()
    const currentId: string | null =
      currentIndex !== null ? (queue[currentIndex]?.id ?? null) : null
    const next: Track[] = []
    for (const t of queue) {
      const k = `${t.id}::${t.title}::${t.artist}`
      if (seen.has(k)) continue
      seen.add(k)
      next.push(t)
    }
    const removed = queue.length - next.length
    if (removed === 0) {
      addToast('No duplicates', 'Queue is already clean', 'info')
      return
    }
    setQueue(next)
    if (currentId) {
      const idx = next.findIndex((t) => t.id === currentId)
      setCurrentIndex(idx >= 0 ? idx : null)
    }
    addToast(`Removed ${removed} duplicate${removed === 1 ? '' : 's'}`, undefined, 'success')
  }, [queue, currentIndex, addToast])

  // ---- Scrubber seek ----
  const handleSeekAt = (
    e: React.MouseEvent<HTMLDivElement>,
    refTarget?: React.RefObject<HTMLDivElement | null>
  ) => {
    if (!currentTrack || duration <= 0) return
    const targetEl = refTarget?.current || progressBarRef.current
    const rect = targetEl?.getBoundingClientRect()
    if (!rect) return
    const clickX = e.clientX - rect.left
    const percent = Math.max(0, Math.min(1, clickX / rect.width))
    const seekTime = percent * duration
    seek(seekTime)
  }

  const handleProgressMouseMove = (
    e: React.MouseEvent<HTMLDivElement>,
    refTarget?: React.RefObject<HTMLDivElement | null>
  ) => {
    const targetEl = refTarget?.current || progressBarRef.current
    if (duration <= 0 || !targetEl) return
    const rect = targetEl.getBoundingClientRect()
    if (!rect.width) return
    const x = e.clientX - rect.left
    const percent = Math.max(0, Math.min(1, x / rect.width))
    setHoverSeekPercent(percent)
    setHoverSeekSecs(percent * duration)
  }

  const handleProgressMouseLeave = () => {
    setHoverSeekPercent(null)
    setHoverSeekSecs(null)
  }

  // ---- Context Menu actions ----
  // Open the shared track context menu at the cursor for any track in any view.
  // Each view supplies its own `onPlay` closure (its source list + index), and
  // optionally `fromPlaylist` so the menu offers "Remove from Playlist".
  const openTrackMenu = useCallback(
    (e: React.MouseEvent, track: Track, onPlay: () => void, fromPlaylist = false): void => {
      e.preventDefault()
      setContextMenu({ x: e.clientX, y: e.clientY, track, onPlay, fromPlaylist })
    },
    []
  )

  // Stable row-level context-menu handlers (used by the memoized list rows).
  const handleRowContextMenu = useCallback(
    (e: React.MouseEvent, track: Track, list: Track[], index: number) => {
      openTrackMenu(e, track, () => loadAndPlayIndex(index, list))
    },
    [openTrackMenu, loadAndPlayIndex]
  )

  const handleQueueContextMenu = useCallback(
    (e: React.MouseEvent, track: Track, index: number) => {
      openTrackMenu(e, track, () => loadAndPlayIndex(index))
    },
    [openTrackMenu, loadAndPlayIndex]
  )

  // Handlers shared by every track context menu instance.
  const trackMenuHandlers: TrackMenuHandlers = {
    onPlayNext: (track) => {
      if (currentIndex !== null) {
        setQueue((prev) => {
          const next = [...prev]
          next.splice(currentIndex + 1, 0, track)
          return next
        })
      } else {
        setQueue((prev) => [track, ...prev])
        setCurrentIndex(0)
      }
      addToast('Playing next', track.title, 'info')
    },
    onAddToQueue: (track) => {
      setQueue((prev) => [...prev, track])
      addToast('Added to queue', track.title, 'info')
    },
    onEditTags: (track) => setTagEditorTrack(track),
    onToggleLike: (track) => toggleLikeTrack(track.id),
    onRevealInExplorer: (track) =>
      window.api?.revealInExplorer && window.api.revealInExplorer(track.filepath),
    onRemoveFromPlaylist: selectedPlaylistId
      ? (track) => {
          void handleRemoveFromPlaylist(selectedPlaylistId, track.id)
        }
      : undefined,
    onDeleteFromLibrary: (track) => {
      void handleDeleteTrack(track.id)
    }
  }

  // ---- Reset Settings ----
  const handleResetSettings = () => {
    setCurrentTheme(PRESET_THEMES[0])
    setAccentMode('auto')
    setCustomAccentColor('#ffffff')
    setCustomCssInput('')
    setCurrentFont('Original')
    setAnimId('modern')
    setLibraryLayout('table')
    setLibraryDensity('comfortable')
    setLibrarySort({ key: 'added_at', dir: 'desc' })
    setLikedOnly(false)
    setShowRemaining(false)
    handleVolumeChange(0.8)
    setShuffleOn(false)
    setRepeatMode('off')
    setConfirmBeforeDelete(true)
    setAnalyticsEnabled(true)
    window.api?.setAnalyticsEnabled?.(true)
    setResumePlayback(true)
    setAutoFetchLyrics(true)
    setShowLyricsPreview(true)
    setCustomTrackOrder(null)
    setFluidBgEnabled(true)
    setFluidBgBlur(24)
    setFluidBgOpacity(0.42)
    setFluidBgSpeed('smooth')
    setFluidBgSaturation(155)
    setFluidBgMode('waves')
    setFullscreenMode('normal')
    setFullscreenBlendedMetaPos('top')
    setFullscreenAmbience(true)
    setLyricFontSize(42)
    setLyricAlignment('left')
    setLyricLineGap(0.42)
    setLyricInactiveBlur(3)
    setLyricDimLevel(0.32)
    setLyricActiveScale(1.07)
    setLyricUppercase(false)
    setLyricBracketsSmall(true)
    setLyricAnimation('slide')
    setLyricWordSync('off')
    setPlainScrollSpeed(1)
    setDiscordEnabled(false)
    setVisualizerMode('off')
    setSongTransitionEnabled(true)
    setSongTransitionDuration(1.5)
    setGaplessEnabled(true)
    setAutoContinue(true)
    setMinimizeToTray(false)
    applyEQPreset('flat')
    setBalance(0)
    setRailCollapsed(false)
    setRailWidth(84)
    setGlobalSearchEnabled(true)
    setUiScale(1)
    setFrameGap(8)
    setExperimental3dButtons(false)
    setLaunchAnim('minimal')
    setTabAnim('slide')
    setShowTooltipShortcuts(true)
    setNiceTyping(true)
    setNiceTypingIntensity('normal')
    setCascadeOpenings(true)
    addToast('Settings reset to defaults', undefined, 'info')
  }

  // ---- Settings config export/import (.ocfg) ----
  const handleExportConfig = () => {
    if (!window.api?.exportSettingsConfig) return
    void (async () => {
      // Flush the live in-memory settings first so the exported file matches
      // exactly what the UI shows right now (autosave is debounced).
      if (window.api?.saveSettings) await window.api.saveSettings(buildSettingsRef.current())
      const result = await window.api.exportSettingsConfig()
      if (result === true) {
        addToast('Settings exported', 'Share the .ocfg file — anyone can import it', 'success')
      } else if (result === false) {
        addToast('Could not export settings', undefined, 'error')
      }
    })()
  }

  const handleImportConfig = () => {
    if (!window.api?.importSettingsConfig) return
    void (async () => {
      const result = await window.api.importSettingsConfig()
      if (result === 'invalid') {
        addToast('Not a valid .ocfg file', 'Pick a config file exported by omus', 'error')
        return
      }
      if (!result) return // dialog dismissed — nothing to do
      // Freeze this window's settings writers (pagehide flush + autosave) so
      // the old in-memory state cannot overwrite the freshly imported file,
      // then reload: init() rehydrates every knob from the new settings.json.
      hydratedRef.current = false
      addToast('Settings imported', 'Reloading omus…', 'success')
      setTimeout(() => window.location.reload(), 900)
    })()
  }

  // ---- Settings sidebar navigation (categories) ----
  const handleSettingsCatClick = (id: string): void => {
    if (id !== activeSettingsCat) {
      const prevIdx = SETTINGS_CATS.findIndex((c) => c.id === activeSettingsCat)
      const nextIdx = SETTINGS_CATS.findIndex((c) => c.id === id)
      setSettingsCatDir(nextIdx >= prevIdx ? 'down' : 'up')
    }
    setActiveSettingsCat(id)
    if (settingsSearch.trim()) setSettingsSearch('')
    contentRef.current?.scrollTo({ top: 0 })
  }

  // ---- Filtered / sorted data ----
  // QoL: text search + liked-only filter + persisted column sort.
  const filteredLibrary = useMemo(() => {
    const q = deferredSearchQuery.toLowerCase()
    const out = library.filter((t) => {
      if (likedOnly && !likedTrackIds.includes(t.id)) return false
      if (!q) return true
      return (
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.album.toLowerCase().includes(q)
      )
    })
    const dir = librarySort.dir === 'asc' ? 1 : -1
    const byStr = (a: string, b: string): number =>
      a.localeCompare(b, undefined, { sensitivity: 'base' }) * dir
    out.sort((a, b) => {
      switch (librarySort.key) {
        case 'title':
          return byStr(a.title || '', b.title || '')
        case 'artist':
          return byStr(a.artist || '', b.artist || '') || byStr(a.album || '', b.album || '')
        case 'album':
          return byStr(a.album || '', b.album || '') || byStr(a.title || '', b.title || '')
        case 'duration':
          return ((a.duration || 0) - (b.duration || 0)) * dir
        case 'added_at':
        default:
          return ((a.added_at || 0) - (b.added_at || 0)) * dir
      }
    })
    return out
  }, [library, deferredSearchQuery, likedOnly, likedTrackIds, librarySort])

  // QoL: library footer stats — tracks / artists / total runtime of current view.
  const libraryStats = useMemo(() => {
    const artists = new Set<string>()
    let secs = 0
    for (const t of filteredLibrary) {
      artists.add((t.artist || 'Unknown Artist').toLowerCase())
      secs += t.duration || 0
    }
    return { tracks: filteredLibrary.length, artists: artists.size, secs }
  }, [filteredLibrary])

  const cycleLibrarySort = (key: LibrarySortField): void => {
    setLibrarySort((s) =>
      s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }
    )
  }

  // ---- Home screen aggregates ----
  const homeTrackById = useMemo(() => new Map(library.map((t) => [t.id, t])), [library])

  const homeRecentlyPlayed = useMemo(() => {
    const seen = new Set<string>()
    const out: Track[] = []
    for (const id of recentlyPlayed) {
      if (seen.has(id)) continue
      const t = homeTrackById.get(id)
      if (!t) continue
      seen.add(id)
      out.push(t)
    }
    return out.slice(0, 12)
  }, [recentlyPlayed, homeTrackById])

  const homeMostPlayed = useMemo(() => {
    const scored: { track: Track; count: number }[] = []
    for (const t of library) {
      const count = playCounts[t.id] || 0
      if (count > 0) scored.push({ track: t, count })
    }
    scored.sort((a, b) => b.count - a.count || (b.track.added_at || 0) - (a.track.added_at || 0))
    return scored.slice(0, 8)
  }, [library, playCounts])

  const homeRecentAdded = useMemo(
    () => [...library].sort((a, b) => (b.added_at || 0) - (a.added_at || 0)).slice(0, 10),
    [library]
  )

  const homeLikedTracks = useMemo(() => {
    const out: Track[] = []
    for (const id of likedTrackIds) {
      const t = homeTrackById.get(id)
      if (t) out.push(t)
    }
    return out
  }, [likedTrackIds, homeTrackById])

  // ---- Home album / artist aggregates (for the bento tiles + detail views) ----
  const albumGroupKeyOf = useCallback((t: Track): string => {
    const alb = (t.album || '').trim()
    if (alb && alb.toLowerCase() !== 'unknown album') {
      return `album:${alb.toLowerCase()}`
    }
    return `unknown:${(t.artist || 'Unknown Artist').trim().toLowerCase()}│Unknown Album`
  }, [])

  const pickPrimaryArtist = (tracks: Track[]): string => {
    const counts = new Map<string, number>()
    for (const tr of tracks) {
      const a = (tr.artist || 'Unknown Artist').trim()
      counts.set(a, (counts.get(a) ?? 0) + 1)
    }
    let best = tracks[0]?.artist || 'Unknown Artist'
    let bestCount = 0
    for (const [a, c] of counts) {
      if (c > bestCount) {
        best = a
        bestCount = c
      }
    }
    return best
  }

  const homeAlbums = useMemo(() => {
    const map = new Map<
      string,
      { key: string; artist: string; album: string; tracks: Track[]; addedAt: number }
    >()
    for (const t of library) {
      const key = albumGroupKeyOf(t)
      let entry = map.get(key)
      if (!entry) {
        entry = {
          key,
          artist: t.artist || 'Unknown Artist',
          album: t.album || 'Unknown Album',
          tracks: [],
          addedAt: t.added_at || 0
        }
        map.set(key, entry)
      }
      entry.tracks.push(t)
      entry.addedAt = Math.max(entry.addedAt, t.added_at || 0)
    }
    for (const entry of map.values()) {
      entry.artist = pickPrimaryArtist(entry.tracks)
    }
    return Array.from(map.values()).sort((a, b) => b.addedAt - a.addedAt)
  }, [library, albumGroupKeyOf])

  const homeArtists = useMemo(() => {
    const map = new Map<string, { name: string; tracks: Track[]; covers: string[] }>()
    for (const t of library) {
      const name = t.artist || 'Unknown Artist'
      let entry = map.get(name)
      if (!entry) {
        entry = { name, tracks: [], covers: [] }
        map.set(name, entry)
      }
      entry.tracks.push(t)
      if (t.cover && !entry.covers.includes(t.cover)) entry.covers.push(t.cover)
    }
    return Array.from(map.values())
  }, [library])

  // Artists ranked for the Home tile: highest total plays first, then name.
  const homeArtistsRanked = useMemo(() => {
    const scored: { name: string; plays: number; covers: string[]; track: Track }[] = []
    for (const a of homeArtists) {
      const plays = a.tracks.reduce((sum, t) => sum + (playCounts[t.id] || 0), 0)
      scored.push({
        name: a.name,
        plays,
        covers: a.covers,
        track: a.tracks[0]
      })
    }
    return scored.sort((a, b) => b.plays - a.plays || a.name.localeCompare(b.name))
  }, [homeArtists, playCounts])

  // Spotlight track for the "Continue listening" hero: the most recent play,
  // otherwise whatever is currently loaded, otherwise the newest addition.
  const homeHeroTrack = homeRecentlyPlayed[0] || currentTrack || homeRecentAdded[0] || null
  const homeHeroSource = homeHeroTrack
    ? [homeHeroTrack, ...homeRecentAdded.filter((t) => t.id !== homeHeroTrack.id)]
    : []

  // Deduplicate Recently played on Home so the track shown in Continue Listening
  // / Now Playing doesn't immediately repeat at the top of the list right below it.
  const homeRecentlyPlayedDisplay = useMemo(
    () => homeRecentlyPlayed.filter((t) => t.id !== homeHeroTrack?.id && t.id !== currentTrack?.id),
    [homeRecentlyPlayed, homeHeroTrack?.id, currentTrack?.id]
  )

  const artAccent = useCoverAccentColor(accentMode === 'auto' ? currentTrack?.cover : undefined)

  // Quick Action handlers for Home Screen
  const handleShuffleAll = useCallback(() => {
    if (library.length === 0) return
    const shuffled = [...library].sort(() => Math.random() - 0.5)
    void loadAndPlayIndex(0, shuffled)
  }, [library, loadAndPlayIndex])

  const handlePlayLikedAll = useCallback(() => {
    if (homeLikedTracks.length === 0) return
    void loadAndPlayIndex(0, homeLikedTracks)
  }, [homeLikedTracks, loadAndPlayIndex])

  const handlePlayMostPlayed = useCallback(() => {
    if (homeMostPlayed.length === 0) return
    void loadAndPlayIndex(
      0,
      homeMostPlayed.map((m) => m.track)
    )
  }, [homeMostPlayed, loadAndPlayIndex])

  // Library toolbar quick actions: play current search result, or shuffle it.
  const handlePlayAllLibrary = useCallback(() => {
    if (filteredLibrary.length === 0) return
    void loadAndPlayIndex(0, filteredLibrary)
  }, [filteredLibrary, loadAndPlayIndex])

  const handleShuffleLibrary = useCallback(() => {
    if (filteredLibrary.length === 0) return
    const shuffled = [...filteredLibrary].sort(() => Math.random() - 0.5)
    void loadAndPlayIndex(0, shuffled)
  }, [filteredLibrary, loadAndPlayIndex])

  // ---- Grouped library (by Album, or Artist + Unknown Album) ----

  const groupKeyOf = albumGroupKeyOf

  const libraryGroups = useMemo(() => {
    const filtered = filteredLibrary
    const map = new Map<string, { key: string; artist: string; album: string; tracks: Track[] }>()
    for (const t of filtered) {
      const k = groupKeyOf(t)
      if (!map.has(k)) {
        map.set(k, {
          key: k,
          artist: t.artist || 'Unknown Artist',
          album: t.album || 'Unknown Album',
          tracks: []
        })
      }
      map.get(k)!.tracks.push(t)
    }
    for (const entry of map.values()) {
      entry.artist = pickPrimaryArtist(entry.tracks)
    }
    return Array.from(map.values())
  }, [filteredLibrary, groupKeyOf])

  const openAlbumPage = useCallback(
    (albumName?: string | null) => {
      const clean = (albumName || '').trim()
      if (!clean) return
      setSelectedArtist(null)
      closeFullscreen()
      const norm = clean.toLowerCase()
      const searchNorm = norm === 'singles' ? 'unknown album' : norm
      const matched = libraryGroups.find(
        (g) => g.key === clean || g.album.trim().toLowerCase() === searchNorm
      )
      setLibraryLayout('group')
      setSelectedLibraryAlbumKey(matched ? matched.key : clean)
      setLikedOnly(false)
      navigateView('library')
    },
    [libraryGroups, navigateView, closeFullscreen]
  )

  const handleGroupDrop = useCallback(
    (targetKey: string) => {
      const srcKey = dragGroupKey
      setDragGroupKey(null)
      setOverGroupKey(null)
      if (!srcKey || srcKey === targetKey) return
      const keys = libraryGroups.map((g) => g.key)
      const from = keys.indexOf(srcKey)
      const to = keys.indexOf(targetKey)
      if (from === -1 || to === -1 || from === to) return
      const newKeys = [...keys]
      const [moved] = newKeys.splice(from, 1)
      newKeys.splice(to, 0, moved)
      const byKey = new Map(libraryGroups.map((g) => [g.key, g.tracks.map((t) => t.id)]))
      setCustomTrackOrder(newKeys.flatMap((k) => byKey.get(k) || []))
    },
    [dragGroupKey, libraryGroups]
  )

  const playGroup = (group: (typeof libraryGroups)[number]) => {
    if (!group.tracks.length) return
    void loadAndPlayIndex(0, group.tracks)
  }

  const selectedPlaylist = playlists.find((p) => p.id === selectedPlaylistId) || null
  const selectedGradient = parseGradient(selectedPlaylist?.cover_gradient)
  const playlistTotalSecs = playlistTracks.reduce((s, t) => s + (t.duration || 0), 0)
  const heroCovers = playlistTracks.filter((t) => t.cover).slice(0, 4)
  const addCandidates = useMemo(() => {
    const inPlaylist = new Set(playlistTracks.map((pt) => pt.id))
    return library.filter((t) => !inPlaylist.has(t.id))
  }, [library, playlistTracks])
  const filteredAddCandidates = useMemo(() => {
    const q = addSearch.toLowerCase()
    if (!q) return addCandidates
    return addCandidates.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.album.toLowerCase().includes(q)
    )
  }, [addCandidates, addSearch])
  const filteredPlaylistTracks = useMemo(() => {
    const q = detailSearch.toLowerCase()
    if (!q) return playlistTracks
    return playlistTracks.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.album.toLowerCase().includes(q)
    )
  }, [playlistTracks, detailSearch])

  const lyricSettings = useMemo<LyricAppearanceSettings>(
    () => ({
      lyricAnimation,
      lyricAlignment,
      lyricFontSize,
      lyricLineGap,
      lyricInactiveBlur,
      lyricDimLevel,
      lyricActiveScale,
      lyricUppercase,
      lyricBracketsSmall,
      wordSyncMode: lyricWordSync
    }),
    [
      lyricAnimation,
      lyricAlignment,
      lyricFontSize,
      lyricLineGap,
      lyricInactiveBlur,
      lyricDimLevel,
      lyricActiveScale,
      lyricUppercase,
      lyricBracketsSmall,
      lyricWordSync
    ]
  )
  const lyricShareLines = useMemo(() => parsedLyrics.map((l) => l.text), [parsedLyrics])
  const handleOpenAbout = useCallback(() => setIsAboutOpen(true), [])
  const handleOpenSettings = useCallback(() => navigateView('settings'), [navigateView])
  const handleNewDefaultTab = useCallback(() => handleNewTab('home'), [handleNewTab])
  const handleTogglePlayCb = useCallback(() => {
    void togglePlay()
  }, [togglePlay])

  const pausedForPreviewRef = useRef(false)
  const isPlayingLiveRef = useRef(isPlaying)
  const togglePlayLiveRef = useRef(togglePlay)

  useEffect(() => {
    isPlayingLiveRef.current = isPlaying
    togglePlayLiveRef.current = togglePlay
    if (isPlaying) pausedForPreviewRef.current = false
  }, [isPlaying, togglePlay])

  const handleDiscoverPreviewChange = useCallback((active: boolean) => {
    if (active) {
      if (isPlayingLiveRef.current) {
        pausedForPreviewRef.current = true
        void togglePlayLiveRef.current()
      }
    } else if (pausedForPreviewRef.current) {
      pausedForPreviewRef.current = false
      if (!isPlayingLiveRef.current) {
        void togglePlayLiveRef.current()
      }
    }
  }, [])
  const handleSeekCb = useCallback((secs: number) => seek(secs), [seek])
  const handleOpenEq = useCallback(() => setIsEqOpen(true), [])
  const handleOpenSleepTimer = useCallback(() => setIsSleepTimerOpen(true), [])
  const handleDockClose = useCallback(() => setDockOpen(false), [])
  const handleDockPopOut = useCallback(
    (targetView: AppView) => {
      setDockOpen(false)
      navigateView(targetView)
    },
    [navigateView]
  )
  const handleDockLoadQueueIndex = useCallback(
    (idx: number, customQueue?: Track[]) => {
      void loadAndPlayIndex(idx, customQueue)
    },
    [loadAndPlayIndex]
  )
  const handleDockTrackContextMenu = useCallback(
    (e: React.MouseEvent, track: Track) => {
      openTrackMenu(e, track, () => {
        const qIdx = queueRef.current.findIndex((t) => t.id === track.id)
        if (qIdx >= 0) void loadAndPlayIndex(qIdx)
        else void loadAndPlayIndex(0, [track])
      })
    },
    [openTrackMenu, loadAndPlayIndex]
  )
  const titleBarCenter = useMemo(
    () =>
      globalSearchEnabled ? (
        <GlobalSearch
          tracks={library}
          playlists={playlists}
          onPlayTrack={handleGlobalPlayTrack}
          onOpenAlbum={handleGlobalOpenAlbum}
          onOpenArtist={handleGlobalOpenArtist}
          onOpenPlaylist={handleGlobalOpenPlaylist}
          onSearchLibrary={handleGlobalSearchLibrary}
          onSearchDiscover={handleGlobalSearchDiscover}
        />
      ) : undefined,
    [
      globalSearchEnabled,
      library,
      playlists,
      handleGlobalPlayTrack,
      handleGlobalOpenAlbum,
      handleGlobalOpenArtist,
      handleGlobalOpenPlaylist,
      handleGlobalSearchLibrary,
      handleGlobalSearchDiscover
    ]
  )

  const displayedPlaylistTracks = useMemo(() => {
    const arr = [...filteredPlaylistTracks]
    if (playlistSort.key === 'duration') {
      arr.sort((a, b) =>
        playlistSort.dir === 'asc'
          ? (a.duration || 0) - (b.duration || 0)
          : (b.duration || 0) - (a.duration || 0)
      )
    } else if (playlistSort.key !== 'default') {
      const field = playlistSort.key as keyof Track
      arr.sort((a, b) => {
        const av = (a[field] || '').toString().toLowerCase()
        const bv = (b[field] || '').toString().toLowerCase()
        const cmp = av < bv ? -1 : av > bv ? 1 : 0
        return playlistSort.dir === 'asc' ? cmp : -cmp
      })
    }
    return arr
  }, [filteredPlaylistTracks, playlistSort])

  const [prevPlaylistId, setPrevPlaylistId] = useState<string | null>(null)
  if (prevPlaylistId !== selectedPlaylistId) {
    setPrevPlaylistId(selectedPlaylistId)
    setIsRenaming(false)
    setOptionsOpen(false)
  }

  const fluidAnimDuration =
    fluidBgSpeed === 'dynamic' ? '14s' : fluidBgSpeed === 'calm' ? '34s' : '22s'

  const isCustomTheme = Boolean(currentTheme.isCustom)
  const isCustomThemeFont = Boolean(currentTheme.isCustom && currentTheme.fontName)
  const resolvedAccent = isCustomTheme
    ? currentTheme.accent
    : accentMode === 'custom'
      ? customAccentColor
      : currentTheme.accent
  const resolvedArtAccent = isCustomTheme
    ? currentTheme.accent
    : accentMode === 'auto'
      ? artAccent || currentTheme.accent
      : accentMode === 'custom'
        ? customAccentColor
        : currentTheme.accent
  const resolvedArtTint = isCustomTheme
    ? 'transparent'
    : accentMode === 'auto' && artAccent
      ? `color-mix(in srgb, ${artAccent} 14%, transparent)`
      : accentMode === 'custom'
        ? `color-mix(in srgb, ${customAccentColor} 14%, transparent)`
        : 'transparent'

  const rootStyle = {
    '--bg': currentTheme.bg,
    '--sidebar-bg': currentTheme.sidebarBg,
    '--card-bg': currentTheme.cardBg,
    '--text-primary': currentTheme.textPrimary,
    '--text-secondary': currentTheme.textSecondary,
    '--accent': resolvedAccent,
    '--art-accent': resolvedArtAccent,
    '--art-tint': resolvedArtTint,
    '--glass-blur':
      currentTheme.surfaceStyle === 'solid' ? '0px' : `${currentTheme.glassBlur ?? 24}px`,
    '--transition': uiTransition,
    '--font': activeFontFamily,
    '--frame-gap': `${frameGap}px`,
    '--titlebar-h': `${TITLEBAR_H}px`
  } as React.CSSProperties

  // Sync theme CSS custom properties onto :root so portals rendered on
  // document.body (like ContextMenu and custom tooltips) inherit theme tokens.
  useLayoutEffect(() => {
    const docStyle = document.documentElement.style
    for (const [key, val] of Object.entries(rootStyle)) {
      if (key.startsWith('--') && val !== undefined) {
        docStyle.setProperty(key, String(val))
      }
    }
  })

  // Home bento flags: which tiles actually render. Every non-hero tile is
  // half-width and pairs into complete grid rows; when the conditional tiles
  // (recently played / heavy rotation / playlists) drop out they can leave the
  // final row half-empty — the last rendered tile then gets .tile-wide to fill
  // it (see GLOBAL_CSS). The hero itself is always full-width, so its presence
  // never affects the pairing.
  const homeCondTileCount =
    (homeRecentlyPlayedDisplay.length > 0 ? 1 : 0) +
    (homeMostPlayed.length > 0 ? 1 : 0) +
    (playlists.length > 0 ? 1 : 0)
  const homeOddTiles = (3 + homeCondTileCount) % 2 === 1
  const homePlTileWide = homeOddTiles && playlists.length > 0
  const homeArtistsTileWide = homeOddTiles && playlists.length === 0

  // ---- Mini mode: dedicated ultra-light UI ----
  // The main process collapses the window into the always-on-top corner widget.
  // Render only the MiniPlayer and skip all the heavy UI (fluid background,
  // visualizer canvases, long lists, modals) so nothing keeps animating inside
  // the tiny window. Playback is untouched — the audio engine owns an in-memory
  // <audio> element, so music keeps streaming while the window is small.
  if (isMini) {
    return (
      <div className="app-shell" data-anim={currentAnim.id} style={rootStyle}>
        <style>{currentAnim.globalCss}</style>
        {currentTheme.customCss && <style>{currentTheme.customCss}</style>}
        <MiniPlayer
          track={currentTrack}
          isPlaying={isPlaying}
          isLoading={isLoading}
          currentTime={currentTime}
          duration={duration}
          isMuted={isMuted}
          volume={sliderVal}
          parsedLyrics={parsedLyrics}
          activeLyricIndex={activeLyricIndex}
          onTogglePlay={() => void togglePlay()}
          onPrev={handlePrev}
          onNext={handleNext}
          onSeek={(t) => seek(t)}
          onToggleMute={toggleMute}
          onVolumeChange={(v) => handleVolumeChange(v)}
          onRestore={handleToggleMini}
          onClose={() => window.api.windowClose()}
        />
      </div>
    )
  }

  return (
    <div
      className="app-shell"
      data-anim={currentAnim.id}
      data-theme-surface={currentTheme.surfaceStyle || 'glass'}
      data-theme-radius={currentTheme.cornerRadius || 'rounded'}
      data-theme-border={currentTheme.borderStyle || 'subtle'}
      data-theme-bg-pattern={currentTheme.bgPattern || 'none'}
      data-3d-buttons={experimental3dButtons ? 'true' : undefined}
      style={rootStyle}
    >
      <style>{currentAnim.globalCss}</style>
      {currentTheme.customCss && <style>{currentTheme.customCss}</style>}

      {/* Custom frameless window title bar — hidden while the fullscreen now-playing
          view is open so only the cover, track info and lyrics take the screen. */}
      {!isFullscreenCover && (
        <TitleBar
          onAbout={handleOpenAbout}
          onSettings={handleOpenSettings}
          center={titleBarCenter}
          uiScale={uiScale}
          zoomHudVisible={zoomHudVisible}
          onZoomStep={changeUiScale}
          onZoomHudHoverChange={handleZoomHudHoverChange}
        />
      )}

      {/* Full-viewport load screen shown while data loads */}
      {isInitializing && <LoadingScreen />}

      {/* Track Context Menu — shared for every track in every view */}
      {contextMenu && (
        <TrackContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          track={contextMenu.track}
          fromPlaylist={contextMenu.fromPlaylist}
          onPlay={contextMenu.onPlay}
          handlers={trackMenuHandlers}
          playlists={playlists}
          onAddToPlaylist={handleAddTrackToPlaylist}
          isLiked={likedTrackIds.includes(contextMenu.track.id)}
          onClose={() => setContextMenu(null)}
        />
      )}
      {currentTheme.bgImage && (
        <div
          className="theme-bg-image"
          aria-hidden="true"
          style={{
            backgroundImage: `url("${currentTheme.bgImage.replace(/"/g, '\\"')}")`,
            opacity: currentTheme.bgImageOpacity ?? 0.18,
            filter: `blur(${currentTheme.bgImageBlur ?? 14}px)`
          }}
        />
      )}
      {fluidBgEnabled && (
        <FluidBackgroundLayer
          cover={currentTrack?.cover}
          opacity={currentTrack?.cover ? fluidBgOpacity * 0.4 : fluidBgOpacity}
          blur={fluidBgBlur}
          saturation={fluidBgSaturation}
          duration={fluidAnimDuration}
          mode={fluidBgMode}
          paused={!isPlaying}
        />
      )}

      {/* LEFT NAVIGATION RAIL — collapsible + resizable via the rail's
          right-edge handle / the chevron button on top. */}
      <nav
        className={
          'rail' +
          (railCollapsed ? ' rail-collapsed' : '') +
          (railWidth >= 140 && !railCollapsed ? ' rail-wide' : '') +
          (railResizing ? ' rail-resizing' : '')
        }
        style={{ width: railCollapsed ? 60 : railWidth }}
      >
        <button
          type="button"
          className="rail-collapse-btn"
          onClick={() => setRailCollapsed((v) => !v)}
          title={railCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={railCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <MorphPanelLeft collapsed={railCollapsed} size={16} />
        </button>
        <div className="rail-nav">
          {sidebarOrder
            .filter((id) => !sidebarHidden.includes(id))
            .map((id) => {
              if (id === 'liked') {
                return (
                  <button
                    key="liked"
                    className="rail-btn"
                    data-active={view === 'library' && likedOnly}
                    onClick={() => {
                      setLikedOnly(true)
                      navigateView('library')
                    }}
                    title={`Liked Songs (${likedTrackIds.length})`}
                  >
                    <MorphHeart liked={view === 'library' && likedOnly} size={19} />
                    <span className="lbl">Liked</span>
                  </button>
                )
              }
              if (id === 'albums') {
                return (
                  <button
                    key="albums"
                    className="rail-btn"
                    data-active={view === 'library' && !likedOnly && libraryLayout === 'group'}
                    onClick={() => {
                      setLikedOnly(false)
                      setLibraryLayout('group')
                      navigateView('library')
                    }}
                    title="Albums"
                  >
                    <Disc3 size={19} />
                    <span className="lbl">Albums</span>
                  </button>
                )
              }
              if (id === 'discover') {
                return (
                  <button
                    key="discover"
                    className="rail-btn"
                    data-active={view === 'discover'}
                    onClick={() => navigateView('discover')}
                    title="Discover"
                  >
                    <Compass size={19} />
                    <span className="lbl">Discover</span>
                  </button>
                )
              }
              if (id === 'queue') {
                return (
                  <button
                    key="queue"
                    className="rail-btn"
                    data-active={view === 'queue'}
                    onClick={() => navigateView('queue')}
                    title="Queue"
                  >
                    <ListOrdered size={19} />
                    <span className="lbl">Queue</span>
                  </button>
                )
              }
              if (id === 'settings') {
                return (
                  <button
                    key="settings"
                    className="rail-btn"
                    data-active={view === 'settings'}
                    onClick={() => navigateView('settings')}
                    title="Settings"
                  >
                    <Settings size={19} />
                    <span className="lbl">Settings</span>
                  </button>
                )
              }
              const item = NAV_ITEMS.find((n) => n.id === id)
              if (!item) return null
              const { label, IconComp } = item
              return (
                <button
                  key={id}
                  className="rail-btn"
                  title={label}
                  aria-label={label}
                  data-active={
                    id === 'library'
                      ? view === 'library' &&
                        !likedOnly &&
                        (sidebarHidden.includes('albums') || libraryLayout !== 'group')
                      : view === id
                  }
                  onClick={() => {
                    if (id === 'library') {
                      setLikedOnly(false)
                      if (libraryLayout === 'group' && !sidebarHidden.includes('albums')) {
                        setLibraryLayout('table')
                      }
                    }
                    navigateView(item.id)
                  }}
                >
                  <IconComp size={19} />
                  <span className="lbl">{label}</span>
                </button>
              )
            })}
        </div>
        {showSidebarPlaylists && railWidth >= 140 && !railCollapsed && playlists.length > 0 && (
          <div className="rail-playlists">
            <div className="rail-pl-head">
              <span>Playlists</span>
              <button
                type="button"
                className="icon-btn xs"
                title="View all playlists"
                aria-label="View all playlists"
                onClick={() => navigateView('playlists')}
              >
                <ChevronRight size={12} />
              </button>
            </div>
            <div className="rail-pl-list">
              {playlists.slice(0, 14).map((pl) => {
                const grad = playlistGradient(pl.id)
                const isPlActive = view === 'playlists' && selectedPlaylistId === pl.id
                return (
                  <button
                    key={pl.id}
                    type="button"
                    className="rail-pl-item"
                    data-active={isPlActive}
                    onClick={() => {
                      void handleSelectPlaylist(pl.id)
                      setView('playlists')
                      setTabs((prev) =>
                        prev.map((t) =>
                          t.id === activeTabId
                            ? { ...t, view: 'playlists', label: pl.name, playlistId: pl.id }
                            : t
                        )
                      )
                    }}
                    title={pl.name}
                  >
                    <span
                      className="rail-pl-swatch"
                      style={{
                        background: `linear-gradient(135deg, ${grad[0]}, ${grad[1]})`
                      }}
                    >
                      <PlaylistCoverArt
                        covers={playlistCovers[pl.id] || []}
                        coverType={pl.cover_type}
                        coverImage={pl.cover_image}
                        coverGradient={parseGradient(pl.cover_gradient)}
                        fallbackGradient={grad}
                      />
                    </span>
                    <span className="rail-pl-name">{pl.name}</span>
                  </button>
                )
              })}
            </div>
          </div>
        )}
        <div className="rail-actions">
          <button
            className="rail-fab primary"
            onClick={openImportTracks}
            title="Add music files or folder"
            aria-label="Add music"
          >
            <Plus size={16} />
            {railWidth >= 140 && !railCollapsed && <span>Add Music</span>}
          </button>
        </div>
        <div
          className="rail-resizer"
          onPointerDown={handleRailResizeStart}
          title="Resize sidebar"
        />
      </nav>

      {/* WORKSPACE COLUMN: Tab bar + Split (Main content + Snappable Right Dock) */}
      <div className="workspace-col">
        <WorkspaceTabs
          tabs={tabs}
          activeTabId={activeTabId}
          dockOpen={dockOpen}
          dockPanel={dockPanel}
          onSelectTab={handleSelectTab}
          onCloseTab={handleCloseTab}
          onNewTab={handleNewDefaultTab}
          onToggleDock={handleToggleDock}
        />

        <div className="workspace-split">
          {/* MAIN CONTENT */}
          <main
            ref={contentRef}
            className="content"
            onScroll={(e) => {
              tabScrollRef.current.set(`${activeTabId}:${view}`, e.currentTarget.scrollTop)
            }}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <div ref={tabStageRef} className="tab-stage">
              {/* HOME VIEW */}
              {selectedArtist ? (
                <ArtistView
                  artistName={selectedArtist}
                  allTracks={library}
                  currentTrackId={currentTrack?.id || null}
                  isPlaying={isPlaying}
                  likedTrackIds={likedTrackIds}
                  onBack={() => setSelectedArtist(null)}
                  onPlayTrack={(track, queueTracks) => {
                    const idx = queueTracks.findIndex((t) => t.id === track.id)
                    void loadAndPlayIndex(Math.max(0, idx), queueTracks)
                  }}
                  onTogglePlay={() => void togglePlay()}
                  onPlayAll={(queueTracks) => {
                    if (queueTracks.length === 0) return
                    void loadAndPlayIndex(0, queueTracks)
                  }}
                  onShuffleAll={(queueTracks) => {
                    if (queueTracks.length === 0) return
                    const shuffled = [...queueTracks].sort(() => Math.random() - 0.5)
                    setShuffleOn(true)
                    void loadAndPlayIndex(0, shuffled)
                  }}
                  onToggleLike={toggleLikeTrack}
                  onAddToQueue={(track) => {
                    setQueue((prev) => [...prev, track])
                    addToast('Added to queue', track.title, 'info')
                  }}
                  onTrackContextMenu={(e, track) =>
                    openTrackMenu(e, track, () => {
                      const idx = library.findIndex((t) => t.id === track.id)
                      if (idx >= 0) void loadAndPlayIndex(idx, library)
                      else void loadAndPlayIndex(0, [track])
                    })
                  }
                  onOpenAlbum={(albumName) => {
                    openAlbumPage(albumName)
                  }}
                  formatTime={formatTime}
                />
              ) : null}
              {!selectedArtist && view === 'home' && (
                <div key="home" className="view-fade home-view">
                  {library.length === 0 ? (
                    <>
                      <div className="home-header">
                        <div className="home-header-left">
                          <p className="eyebrow" style={{ marginBottom: 4 }}>
                            HOME
                          </p>
                          <h1 className="home-greeting">Welcome to omus</h1>
                          <p className="home-subtitle">
                            <span>Drop audio files anywhere or pick an option below.</span>
                          </p>
                        </div>
                        <div className="home-header-actions">
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm btn-pill"
                            onClick={() => setShowOnboarding(true)}
                          >
                            <Sparkles size={14} /> Quick tour
                          </button>
                        </div>
                      </div>

                      <div className="home-empty-grid">
                        <button
                          type="button"
                          className="home-empty-card"
                          onClick={openImportTracks}
                        >
                          <div className="home-empty-ico">
                            <Plus size={18} />
                          </div>
                          <div className="home-empty-card-body">
                            <div className="home-empty-card-title">Import Local Music</div>
                            <div className="home-empty-card-desc">
                              Add local audio files or scan a folder
                            </div>
                          </div>
                          <ChevronRight size={18} className="home-empty-chevron" />
                        </button>

                        <button
                          type="button"
                          className="home-empty-card"
                          onClick={() => navigateView('discover')}
                        >
                          <div className="home-empty-ico">
                            <Download size={18} />
                          </div>
                          <div className="home-empty-card-body">
                            <div className="home-empty-card-title">Discover Online</div>
                            <div className="home-empty-card-desc">
                              Search, preview, and import songs online
                            </div>
                          </div>
                          <ChevronRight size={18} className="home-empty-chevron" />
                        </button>

                        <button
                          type="button"
                          className="home-empty-card"
                          onClick={() => setIsPlaylistMigrateOpen(true)}
                        >
                          <div className="home-empty-ico">
                            <ListMusic size={18} />
                          </div>
                          <div className="home-empty-card-body">
                            <div className="home-empty-card-title">Import Playlist or Library</div>
                            <div className="home-empty-card-desc">
                              Migrate Spotify CSVs, YouTube links, or .m3u files
                            </div>
                          </div>
                          <ChevronRight size={18} className="home-empty-chevron" />
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="home-header">
                        <div className="home-header-left">
                          <h1 className="home-greeting">Home</h1>
                          <p className="home-subtitle">
                            <span>
                              {library.length} {library.length === 1 ? 'track' : 'tracks'} ·{' '}
                              {homeAlbums.length} {homeAlbums.length === 1 ? 'album' : 'albums'} ·{' '}
                              {playlists.length} {playlists.length === 1 ? 'playlist' : 'playlists'}
                            </span>
                          </p>
                        </div>
                        <div className="home-header-actions">
                          <button
                            className="btn btn-ghost btn-sm btn-pill"
                            onClick={handleShuffleAll}
                            title="Shuffle entire music library"
                          >
                            <Shuffle size={13} /> Shuffle All
                          </button>
                          {homeLikedTracks.length > 0 && (
                            <button
                              className="btn btn-ghost btn-sm btn-pill"
                              onClick={handlePlayLikedAll}
                              title="Play all liked tracks"
                            >
                              <Heart size={13} fill="var(--accent)" /> Liked Songs
                            </button>
                          )}
                          <button
                            className="btn btn-primary btn-sm btn-pill btn-accent-glow"
                            onClick={openImportTracks}
                            title="Add tracks or folders"
                          >
                            <Plus size={13} /> Add Tracks
                          </button>
                        </div>
                      </div>

                      <div className="home-grid">
                        {/* HERO SPOTLIGHT */}
                        {homeHeroTrack && (
                          <div
                            className="home-tile tile-hero"
                            onContextMenu={(e) =>
                              openTrackMenu(e, homeHeroTrack, () => {
                                if (currentTrack?.id === homeHeroTrack.id) togglePlay()
                                else loadAndPlayIndex(0, homeHeroSource)
                              })
                            }
                          >
                            {homeHeroTrack.cover && (
                              <div
                                className="tile-hero-bg"
                                style={{ backgroundImage: `url(${homeHeroTrack.cover})` }}
                              />
                            )}
                            <div className="tile-hero-art-wrap">
                              <div className="tile-hero-art">
                                {homeHeroTrack.cover ? (
                                  <img src={homeHeroTrack.cover} alt="" />
                                ) : (
                                  <Music size={44} opacity={0.35} />
                                )}
                              </div>
                            </div>
                            <div className="tile-hero-info">
                              <div className="tile-hero-tag">
                                {currentTrack?.id === homeHeroTrack.id && isPlaying
                                  ? 'Now Playing'
                                  : 'Continue Listening'}
                              </div>
                              <h2>{homeHeroTrack.title}</h2>
                              <p>
                                <span
                                  className={homeHeroTrack.artist ? 'artist-link' : undefined}
                                  onClick={() => openArtistPage(homeHeroTrack.artist)}
                                >
                                  {homeHeroTrack.artist || 'Unknown Artist'}
                                </span>{' '}
                                {homeHeroTrack.album ? (
                                  <>
                                    {' · '}
                                    <span
                                      className="album-link"
                                      onClick={() => openAlbumPage(homeHeroTrack.album)}
                                    >
                                      {homeHeroTrack.album}
                                    </span>
                                  </>
                                ) : (
                                  ''
                                )}
                              </p>
                              <div className="tile-hero-actions">
                                <button
                                  className="sp-play-btn"
                                  title={
                                    currentTrack?.id === homeHeroTrack.id && isPlaying
                                      ? 'Pause'
                                      : 'Play'
                                  }
                                  onClick={() => {
                                    if (currentTrack?.id === homeHeroTrack.id) togglePlay()
                                    else loadAndPlayIndex(0, homeHeroSource)
                                  }}
                                >
                                  <MorphPlayPause
                                    playing={currentTrack?.id === homeHeroTrack.id && isPlaying}
                                    size={20}
                                  />
                                </button>
                                <button
                                  className={`sp-heart-btn ${likedTrackIds.includes(homeHeroTrack.id) ? 'liked' : ''}`}
                                  onClick={() => toggleLikeTrack(homeHeroTrack.id)}
                                  title={
                                    likedTrackIds.includes(homeHeroTrack.id)
                                      ? 'Remove from Liked'
                                      : 'Like Track'
                                  }
                                >
                                  <Heart
                                    size={19}
                                    fill={
                                      likedTrackIds.includes(homeHeroTrack.id)
                                        ? 'var(--accent)'
                                        : 'none'
                                    }
                                  />
                                </button>
                                <button
                                  className="sp-btn-icon"
                                  onClick={advanceToNext}
                                  title="Next track"
                                >
                                  <SkipForward size={18} />
                                </button>
                                <button
                                  className="sp-btn-icon"
                                  onClick={toggleFullscreen}
                                  title="Fullscreen View (F)"
                                >
                                  <Maximize2 size={16} />
                                </button>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* RECENTLY PLAYED */}
                        {homeRecentlyPlayedDisplay.length > 0 && (
                          <section className="home-tile tile-recent">
                            <div className="tile-head">
                              <Clock3 size={15} />
                              <h3>Recently played</h3>
                              <button
                                className="btn btn-ghost home-see-all btn-xs"
                                onClick={() => navigateView('queue')}
                                title="Open Up Next queue"
                              >
                                Open Queue
                              </button>
                            </div>
                            <div className="tile-list">
                              {homeRecentlyPlayedDisplay.slice(0, 5).map((t, i) => {
                                const isCurPlaying = currentTrack?.id === t.id && isPlaying
                                return (
                                  <div
                                    key={t.id}
                                    className="tile-row"
                                    data-active={currentTrack?.id === t.id}
                                    onClick={() => loadAndPlayIndex(i, homeRecentlyPlayedDisplay)}
                                    onContextMenu={(e) =>
                                      openTrackMenu(e, t, () =>
                                        loadAndPlayIndex(i, homeRecentlyPlayedDisplay)
                                      )
                                    }
                                    title={`${t.title} — ${t.artist || 'Unknown Artist'}`}
                                  >
                                    <span className="tile-row-art">
                                      {t.cover ? (
                                        <img src={t.cover} alt="" />
                                      ) : (
                                        <Music size={15} opacity={0.4} />
                                      )}
                                      {isCurPlaying && (
                                        <div className="tile-row-playing-icon">
                                          <div className="eq">
                                            <span />
                                            <span />
                                            <span />
                                          </div>
                                        </div>
                                      )}
                                    </span>
                                    <span className="tile-row-main">
                                      <span className="tile-row-title">{t.title}</span>
                                      <span
                                        className={`tile-row-sub${t.artist ? ' artist-link' : ''}`}
                                        onClick={(e) => {
                                          if (t.artist) {
                                            e.stopPropagation()
                                            openArtistPage(t.artist)
                                          }
                                        }}
                                      >
                                        {t.artist || 'Unknown Artist'}
                                      </span>
                                    </span>
                                    <span className="tile-row-time">{formatTime(t.duration)}</span>
                                  </div>
                                )
                              })}
                            </div>
                          </section>
                        )}

                        {/* RECENTLY ADDED — artwork-first minimal grid */}
                        <section className="home-tile tile-new">
                          <div className="tile-head">
                            <Sparkles size={15} />
                            <h3>Recently added</h3>
                            <button
                              className="btn btn-ghost home-see-all btn-xs"
                              onClick={() => navigateView('library')}
                              title="View all library tracks"
                            >
                              See all
                            </button>
                          </div>
                          <div className="tile-new-grid">
                            {homeRecentAdded.slice(0, 3).map((t, idx) => {
                              const isCurPlaying = currentTrack?.id === t.id && isPlaying
                              return (
                                <div
                                  key={t.id}
                                  className="tile-new-card"
                                  data-active={currentTrack?.id === t.id}
                                  onClick={() => loadAndPlayIndex(idx, homeRecentAdded)}
                                  onContextMenu={(e) =>
                                    openTrackMenu(e, t, () =>
                                      loadAndPlayIndex(idx, homeRecentAdded)
                                    )
                                  }
                                  title={`${t.title} — ${t.artist || 'Unknown Artist'}`}
                                >
                                  <div className="tile-new-art">
                                    {t.cover ? (
                                      <img src={t.cover} alt="" />
                                    ) : (
                                      <Music size={24} opacity={0.35} />
                                    )}
                                    {isCurPlaying && (
                                      <div className="tile-row-playing-icon">
                                        <div className="eq">
                                          <span />
                                          <span />
                                          <span />
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                  <span className="tile-new-title">{t.title}</span>
                                  <span
                                    className={`tile-new-sub${t.artist ? ' artist-link' : ''}`}
                                    onClick={(e) => {
                                      if (t.artist) {
                                        e.stopPropagation()
                                        openArtistPage(t.artist)
                                      }
                                    }}
                                  >
                                    {t.artist || 'Unknown Artist'}
                                  </span>
                                </div>
                              )
                            })}
                          </div>
                        </section>

                        {/* HEAVY ROTATION / MOST PLAYED */}
                        {homeMostPlayed.length > 0 && (
                          <section className="home-tile tile-most">
                            <div className="tile-head">
                              <TrendingUp size={15} />
                              <h3>Heavy rotation</h3>
                              <button
                                className="btn btn-ghost home-see-all btn-xs"
                                onClick={handlePlayMostPlayed}
                                title="Play all top tracks"
                              >
                                Play all
                              </button>
                            </div>
                            <div className="tile-most-grid">
                              {homeMostPlayed.slice(0, 6).map(({ track, count }, i) => (
                                <div
                                  key={track.id}
                                  className="tile-most-cell"
                                  onClick={() =>
                                    loadAndPlayIndex(
                                      i,
                                      homeMostPlayed.map((m) => m.track)
                                    )
                                  }
                                  onContextMenu={(e) =>
                                    openTrackMenu(e, track, () =>
                                      loadAndPlayIndex(
                                        i,
                                        homeMostPlayed.map((m) => m.track)
                                      )
                                    )
                                  }
                                  title={`${track.title} — ${count} ${count === 1 ? 'play' : 'plays'}`}
                                >
                                  <div className="tile-most-art">
                                    {track.cover ? (
                                      <img src={track.cover} alt="" />
                                    ) : (
                                      <Music size={24} opacity={0.3} />
                                    )}
                                    <span className={`tile-most-rank rank-${i + 1}`}>{i + 1}</span>
                                    <span className="tile-most-count">
                                      <Flame size={10} />
                                      {count}
                                    </span>
                                  </div>
                                  <span className="tile-most-title">{track.title}</span>
                                </div>
                              ))}
                            </div>
                          </section>
                        )}

                        {/* FEATURED ALBUMS */}
                        <section className="home-tile tile-albums">
                          <div className="tile-head">
                            <LayoutGrid size={15} />
                            <h3>Albums</h3>
                            <button
                              className="btn btn-ghost home-see-all btn-xs"
                              onClick={() => {
                                setSelectedLibraryAlbumKey(null)
                                setLibraryLayout('group')
                                navigateView('library')
                              }}
                              title="View grouped by album"
                            >
                              See all
                            </button>
                          </div>
                          <div className="tile-albums-grid">
                            {homeAlbums.slice(0, 3).map((al) => (
                              <div
                                key={al.key}
                                className="tile-album"
                                onClick={() => {
                                  setLibraryLayout('group')
                                  setSelectedLibraryAlbumKey(al.key)
                                  setLikedOnly(false)
                                  navigateView('library')
                                }}
                                title={`${al.album} — ${al.artist}`}
                              >
                                <span className="tile-album-art">
                                  {al.tracks.find((t) => t.cover)?.cover ? (
                                    <img src={al.tracks.find((t) => t.cover)!.cover} alt="" />
                                  ) : (
                                    <Music size={22} opacity={0.4} />
                                  )}
                                </span>
                                <span className="tile-album-name">{al.album}</span>
                                <span className="tile-album-sub">
                                  {al.artist} · {al.tracks.length}{' '}
                                  {al.tracks.length === 1 ? 'track' : 'tracks'}
                                </span>
                              </div>
                            ))}
                          </div>
                        </section>

                        {/* TOP ARTISTS */}
                        <section
                          className={`home-tile tile-artists${homeArtistsTileWide ? ' tile-wide' : ''}`}
                        >
                          <div className="tile-head">
                            <Flame size={15} />
                            <h3>Top Artists</h3>
                          </div>
                          <div className="tile-artists-row">
                            {homeArtistsRanked.slice(0, 3).map((a, i) => (
                              <div
                                key={a.name}
                                className="tile-artist"
                                onClick={() => openArtistPage(a.name)}
                                title={`View ${a.name}`}
                              >
                                <div className="tile-artist-art">
                                  <div className="tile-artist-circle">
                                    {a.covers[0] ? (
                                      <img src={a.covers[0]} alt="" />
                                    ) : (
                                      <Music size={24} opacity={0.4} />
                                    )}
                                  </div>
                                  <span className="tile-artist-rank">#{i + 1}</span>
                                </div>
                                <div className="tile-artist-name">{a.name}</div>
                                <div className="tile-artist-count">
                                  {a.plays > 0
                                    ? `${a.plays} ${a.plays === 1 ? 'play' : 'plays'}`
                                    : `${homeArtists.find((x) => x.name === a.name)?.tracks.length || 0} tracks`}
                                </div>
                              </div>
                            ))}
                          </div>
                        </section>

                        {/* PLAYLISTS */}
                        {playlists.length > 0 && (
                          <section
                            className={`home-tile tile-pl${homePlTileWide ? ' tile-wide' : ''}`}
                          >
                            <div className="tile-head">
                              <ListMusic size={15} />
                              <h3>Playlists</h3>
                              <button
                                className="btn btn-ghost home-see-all btn-xs"
                                onClick={() => navigateView('playlists')}
                                title="View all playlists"
                              >
                                See all
                              </button>
                            </div>
                            <div className="tile-list">
                              {playlists.slice(0, 3).map((pl) => {
                                const grad = playlistGradient(pl.id)
                                const plCovers = playlistCovers[pl.id] || []
                                const count = playlistCounts[pl.id] ?? 0
                                return (
                                  <div
                                    key={pl.id}
                                    className="tile-row"
                                    onClick={() => {
                                      handleSelectPlaylist(pl.id)
                                      navigateView('playlists')
                                    }}
                                    title={`Open ${pl.name}`}
                                  >
                                    <span
                                      className="tile-pl-mosaic"
                                      style={
                                        plCovers.length
                                          ? undefined
                                          : {
                                              background: `linear-gradient(135deg, ${grad[0]}, ${grad[1]})`
                                            }
                                      }
                                    >
                                      {plCovers.length ? (
                                        [0, 1, 2, 3].map((i) => (
                                          <img key={i} src={plCovers[i % plCovers.length]} alt="" />
                                        ))
                                      ) : (
                                        <Music size={16} opacity={0.4} />
                                      )}
                                    </span>
                                    <span className="tile-row-main">
                                      <span className="tile-row-title">{pl.name}</span>
                                      <span className="tile-row-sub">
                                        {count} {count === 1 ? 'track' : 'tracks'}
                                      </span>
                                    </span>
                                  </div>
                                )
                              })}
                            </div>
                          </section>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* LIBRARY VIEW */}
              {!selectedArtist && view === 'library' && (
                <div key="library" className="view-fade">
                  <div className="content-header" style={{ gap: 10 }}>
                    <div
                      style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginRight: 4 }}
                    >
                      <h1 className="page-title">
                        {libraryLayout === 'group' && !likedOnly
                          ? 'Albums'
                          : likedOnly
                            ? 'Liked Songs'
                            : 'Library'}
                      </h1>
                      <span
                        style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}
                      >
                        {libraryLayout === 'group' && !likedOnly
                          ? `${libraryGroups.length} ${libraryGroups.length === 1 ? 'album' : 'albums'}`
                          : `${filteredLibrary.length} ${filteredLibrary.length === 1 ? 'song' : 'songs'}`}
                      </span>
                    </div>
                    <div className="search-pill" style={{ maxWidth: 320 }}>
                      <Search size={15} />
                      <input
                        type="text"
                        placeholder="Filter library..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          className="icon-btn xs"
                          title="Clear filter"
                          aria-label="Clear filter"
                          onClick={() => setSearchQuery('')}
                        >
                          <X size={12} />
                        </button>
                      )}
                    </div>
                    <div
                      style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}
                    >
                      <button
                        className="btn btn-primary btn-sm btn-pill"
                        onClick={handlePlayAllLibrary}
                        disabled={filteredLibrary.length === 0}
                        title="Play all tracks"
                      >
                        <Play size={13} fill="currentColor" style={{ marginLeft: 1 }} /> Play
                      </button>
                      <button
                        className="btn btn-ghost btn-sm btn-pill"
                        onClick={handleShuffleLibrary}
                        disabled={filteredLibrary.length === 0}
                        title="Shuffle all tracks"
                      >
                        <Shuffle size={13} /> Shuffle
                      </button>
                      <button
                        className="btn btn-ghost btn-sm btn-pill"
                        data-active={likedOnly}
                        onClick={() => setLikedOnly((v) => !v)}
                        title={likedOnly ? 'Show all tracks' : 'Liked only'}
                        style={
                          likedOnly
                            ? { borderColor: 'var(--accent)', color: 'var(--accent)' }
                            : undefined
                        }
                      >
                        <Heart size={13} fill={likedOnly ? 'currentColor' : 'none'} /> Liked
                      </button>
                      <GlassSelect
                        pill
                        title="Sort library"
                        value={librarySort.key}
                        onChange={(val) => cycleLibrarySort(val as LibrarySortField)}
                        options={[
                          { value: 'added_at', label: 'Sort: Recent' },
                          { value: 'title', label: 'Sort: Title' },
                          { value: 'artist', label: 'Sort: Artist' },
                          { value: 'album', label: 'Sort: Album' },
                          { value: 'duration', label: 'Sort: Length' }
                        ]}
                      />
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm btn-pill"
                        onClick={() =>
                          setLibrarySort((prev) => ({
                            ...prev,
                            dir: prev.dir === 'asc' ? 'desc' : 'asc'
                          }))
                        }
                        title={
                          librarySort.dir === 'asc'
                            ? 'Ascending (click to flip)'
                            : 'Descending (click to flip)'
                        }
                        aria-label="Flip sort direction"
                        style={{ padding: '6px 10px' }}
                      >
                        {librarySort.dir === 'asc' ? (
                          <ArrowUp size={13} />
                        ) : (
                          <ArrowDown size={13} />
                        )}
                      </button>
                      {libraryLayout === 'table' && (
                        <div className="seg" role="group" aria-label="Row density">
                          <button
                            data-active={libraryDensity === 'comfortable'}
                            onClick={() => setLibraryDensity('comfortable')}
                            title="Comfortable rows"
                            aria-label="Comfortable rows"
                          >
                            <Rows2 size={14} />
                          </button>
                          <button
                            data-active={libraryDensity === 'compact'}
                            onClick={() => setLibraryDensity('compact')}
                            title="Compact rows"
                            aria-label="Compact rows"
                          >
                            <Rows3 size={14} />
                          </button>
                        </div>
                      )}
                      <div className="seg" role="group" aria-label="Library view mode">
                        <button
                          data-active={libraryLayout === 'table'}
                          onClick={() => setLibraryLayout('table')}
                          title="List view"
                          aria-label="List view"
                        >
                          <LayoutList size={14} />
                        </button>
                        <button
                          data-active={libraryLayout === 'grid'}
                          onClick={() => setLibraryLayout('grid')}
                          title="Grid view"
                          aria-label="Grid view"
                        >
                          <LayoutGrid size={14} />
                        </button>
                        <button
                          data-active={libraryLayout === 'group'}
                          onClick={() => setLibraryLayout('group')}
                          title="Albums view"
                          aria-label="Albums view"
                        >
                          <Disc3 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>

                  {filteredLibrary.length === 0 ? (
                    library.length === 0 ? (
                      <div className="empty-hero-card">
                        <div className="empty-hero-ico">
                          <Music size={18} />
                        </div>
                        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>
                          Your library is ready
                        </h2>
                        <p
                          style={{
                            margin: '0 0 6px',
                            fontSize: 13,
                            color: 'var(--text-secondary)',
                            lineHeight: 1.45,
                            maxWidth: 480
                          }}
                        >
                          Download songs online or drop your local audio files and folders here to
                          start listening.
                        </p>
                        <div
                          style={{
                            display: 'flex',
                            gap: 8,
                            justifyContent: 'flex-start',
                            flexWrap: 'wrap'
                          }}
                        >
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => navigateView('discover')}
                          >
                            <Download size={14} /> Download Online
                          </button>
                          <button className="btn btn-secondary btn-sm" onClick={openImportTracks}>
                            <Plus size={14} /> Import Files
                          </button>
                        </div>
                      </div>
                    ) : likedOnly && !searchQuery.trim() ? (
                      <div
                        className="pl-empty"
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'flex-start',
                          gap: 10
                        }}
                      >
                        <div>No liked songs yet.</div>
                        <button
                          className="btn btn-secondary btn-xs"
                          onClick={() => setLikedOnly(false)}
                        >
                          Show all songs
                        </button>
                      </div>
                    ) : (
                      <div
                        className="pl-empty"
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'flex-start',
                          gap: 10
                        }}
                      >
                        <div>
                          No matching songs found
                          {likedOnly ? ' in Liked Songs' : ' in your library'}.
                        </div>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-xs"
                            onClick={() => {
                              setSearchQuery('')
                              setLikedOnly(false)
                            }}
                          >
                            Clear filters
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs"
                            onClick={() => navigateView('discover')}
                          >
                            Search in Discover
                          </button>
                        </div>
                      </div>
                    )
                  ) : libraryLayout === 'table' ? (
                    <>
                      <table className="track-table" data-density={libraryDensity}>
                        <thead>
                          <tr className="track-head-row">
                            <th style={{ textAlign: 'left', fontWeight: 'inherit' }}>#</th>
                            {(
                              [
                                ['title', 'TITLE'],
                                ['artist', 'ARTIST'],
                                ['album', 'ALBUM'],
                                ['duration', 'TIME']
                              ] as [LibrarySortField, string][]
                            ).map(([key, label]) => (
                              <th
                                key={key}
                                onClick={() => cycleLibrarySort(key)}
                                title={`Sort by ${label}`}
                                style={{
                                  cursor: 'pointer',
                                  userSelect: 'none',
                                  textAlign: 'left',
                                  fontWeight: 'inherit'
                                }}
                              >
                                {label}
                                {librarySort.key === key &&
                                  (librarySort.dir === 'asc' ? ' ↑' : ' ↓')}
                              </th>
                            ))}
                            <th aria-hidden="true" />
                            <th aria-hidden="true" />
                          </tr>
                        </thead>
                        <tbody>
                          {filteredLibrary.map((track, idx) => (
                            <LibraryTableRow
                              key={track.id}
                              track={track}
                              index={idx}
                              list={filteredLibrary}
                              isActive={currentTrack?.id === track.id}
                              isPlaying={isPlaying}
                              onLoad={loadAndPlayIndex}
                              onContextMenu={handleRowContextMenu}
                              onTagEdit={setTagEditorTrack}
                              onDelete={handleDeleteTrack}
                              onOpenArtist={openArtistPage}
                              onOpenAlbum={openAlbumPage}
                            />
                          ))}
                        </tbody>
                      </table>
                      {filteredLibrary.length > 0 && (
                        <div
                          style={{
                            display: 'flex',
                            gap: 8,
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            marginTop: 12,
                            fontSize: 11.5,
                            color: 'var(--text-secondary)'
                          }}
                        >
                          <ListFilter size={13} />
                          <span>
                            {libraryStats.tracks} track{libraryStats.tracks === 1 ? '' : 's'} ·{' '}
                            {libraryStats.artists} artist{libraryStats.artists === 1 ? '' : 's'} ·{' '}
                            {formatTime(libraryStats.secs)} total
                          </span>
                          {likedOnly && (
                            <button
                              className="btn btn-ghost btn-xs"
                              onClick={() => setLikedOnly(false)}
                              style={{ padding: '3px 10px', fontSize: 11 }}
                            >
                              Clear liked filter <X size={11} />
                            </button>
                          )}
                        </div>
                      )}
                    </>
                  ) : libraryLayout === 'group' ? (
                    (() => {
                      const activeAlbum = selectedLibraryAlbumKey
                        ? libraryGroups.find((g) => g.key === selectedLibraryAlbumKey) || null
                        : null

                      if (activeAlbum) {
                        const cover = activeAlbum.tracks.find((t) => t.cover)?.cover
                        const totalSecs = activeAlbum.tracks.reduce(
                          (s, t) => s + (t.duration || 0),
                          0
                        )
                        return (
                          <div className="home-detail">
                            <button
                              className="btn-plain home-back"
                              onClick={() => setSelectedLibraryAlbumKey(null)}
                              style={{
                                marginBottom: 18,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 6
                              }}
                            >
                              <ArrowLeft size={14} />
                              Back to Albums
                            </button>

                            <div className="home-detail-hero">
                              <div className="home-detail-art">
                                {cover ? (
                                  <img src={cover} alt="" />
                                ) : (
                                  <Music size={48} opacity={0.4} />
                                )}
                              </div>
                              <div className="home-detail-info">
                                <div className="home-detail-type">ALBUM</div>
                                <h1 className="home-detail-title">{activeAlbum.album}</h1>
                                <p className="home-detail-sub">
                                  <span
                                    className={
                                      activeAlbum.artist && activeAlbum.artist !== 'Various Artists'
                                        ? 'artist-link'
                                        : undefined
                                    }
                                    onClick={() => {
                                      if (
                                        activeAlbum.artist &&
                                        activeAlbum.artist !== 'Various Artists'
                                      ) {
                                        openArtistPage(activeAlbum.artist)
                                      }
                                    }}
                                  >
                                    {activeAlbum.artist}
                                  </span>{' '}
                                  · {activeAlbum.tracks.length}{' '}
                                  {activeAlbum.tracks.length === 1 ? 'track' : 'tracks'} ·{' '}
                                  {formatTime(totalSecs)}
                                </p>
                                <div className="home-detail-actions">
                                  <button
                                    className="sp-play-btn"
                                    title="Play album"
                                    onClick={() => playGroup(activeAlbum)}
                                  >
                                    <Play size={20} fill="currentColor" style={{ marginLeft: 2 }} />
                                  </button>
                                  <button
                                    className="btn btn-ghost btn-sm"
                                    onClick={() => {
                                      const shuffled = [...activeAlbum.tracks].sort(
                                        () => Math.random() - 0.5
                                      )
                                      void loadAndPlayIndex(0, shuffled)
                                    }}
                                  >
                                    <Shuffle size={14} />
                                    Shuffle
                                  </button>
                                  <button
                                    className="btn btn-ghost btn-sm"
                                    onClick={() => {
                                      setQueue((prev) => [...prev, ...activeAlbum.tracks])
                                      addToast(
                                        `Added ${activeAlbum.tracks.length} tracks to queue`,
                                        activeAlbum.album,
                                        'success'
                                      )
                                    }}
                                  >
                                    <Plus size={14} />
                                    Add to Queue
                                  </button>
                                  <button
                                    className="btn btn-ghost btn-sm"
                                    onClick={() => {
                                      setAlbumEditName(
                                        activeAlbum.album === 'Unknown Album'
                                          ? ''
                                          : activeAlbum.album
                                      )
                                      setAlbumEditArtist(
                                        activeAlbum.artist === 'Various Artists'
                                          ? ''
                                          : activeAlbum.artist
                                      )
                                      setAlbumEditCover(cover || '')
                                      setAlbumEditTarget({
                                        album: activeAlbum.album,
                                        artist: activeAlbum.artist,
                                        tracks: activeAlbum.tracks
                                      })
                                    }}
                                  >
                                    <Pencil size={13} />
                                    Edit Album
                                  </button>
                                </div>
                              </div>
                            </div>

                            <div className="home-detail-list">
                              {activeAlbum.tracks.map((t, i) => {
                                const isCur = currentTrack?.id === t.id
                                return (
                                  <div
                                    key={t.id}
                                    className="tile-row"
                                    data-active={isCur}
                                    onClick={() => loadAndPlayIndex(i, activeAlbum.tracks)}
                                    onContextMenu={(e) =>
                                      openTrackMenu(e, t, () =>
                                        loadAndPlayIndex(i, activeAlbum.tracks)
                                      )
                                    }
                                    title={`${t.title} — ${t.artist || 'Unknown Artist'}`}
                                  >
                                    <span className="tile-row-idx">
                                      {isCur && isPlaying ? (
                                        <span className="eq">
                                          <span />
                                          <span />
                                          <span />
                                        </span>
                                      ) : (
                                        i + 1
                                      )}
                                    </span>
                                    <span className="tile-row-art">
                                      {t.cover ? (
                                        <img src={t.cover} alt="" />
                                      ) : (
                                        <Music size={15} opacity={0.4} />
                                      )}
                                    </span>
                                    <span className="tile-row-main">
                                      <span className="tile-row-title">{t.title}</span>
                                      <span
                                        className={`tile-row-sub${t.artist ? ' artist-link' : ''}`}
                                        onClick={(e) => {
                                          if (t.artist) {
                                            e.stopPropagation()
                                            openArtistPage(t.artist)
                                          }
                                        }}
                                      >
                                        {t.artist || 'Unknown Artist'}
                                      </span>
                                    </span>
                                    <span className="tile-row-time">{formatTime(t.duration)}</span>
                                  </div>
                                )
                              })}
                            </div>
                          </div>
                        )
                      }

                      return (
                        <div className="album-grid">
                          {libraryGroups.map((g) => {
                            const firstCover = g.tracks.find((t) => t.cover)?.cover
                            const isGPlaying = currentTrack
                              ? g.tracks.some((t) => t.id === currentTrack.id)
                              : false
                            return (
                              <div
                                key={g.key}
                                className="album-card"
                                data-over={overGroupKey === g.key}
                                data-dragging={dragGroupKey === g.key}
                                draggable
                                onDragStart={() => setDragGroupKey(g.key)}
                                onDragEnd={() => {
                                  setDragGroupKey(null)
                                  setOverGroupKey(null)
                                }}
                                onDragOver={(e) => {
                                  e.preventDefault()
                                  setOverGroupKey(g.key)
                                }}
                                onDrop={(e) => {
                                  e.preventDefault()
                                  handleGroupDrop(g.key)
                                }}
                                onClick={() => setSelectedLibraryAlbumKey(g.key)}
                                onContextMenu={(e) => {
                                  e.preventDefault()
                                  e.stopPropagation()
                                  setAlbumContextMenu({
                                    x: e.clientX,
                                    y: e.clientY,
                                    key: g.key,
                                    album: g.album,
                                    artist: g.artist,
                                    tracks: g.tracks
                                  })
                                }}
                                title={`${g.album} — ${g.artist} (Right-click for options)`}
                              >
                                <div className="album-card-art">
                                  {firstCover ? (
                                    <img src={firstCover} alt="" />
                                  ) : (
                                    <Music size={34} opacity={0.35} />
                                  )}
                                  {isGPlaying && (
                                    <span className="album-card-playing" title="Playing album">
                                      <span className="eq">
                                        <span />
                                        <span />
                                        <span />
                                      </span>
                                    </span>
                                  )}
                                  <button
                                    type="button"
                                    className="album-card-play"
                                    title="Play album"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      playGroup(g)
                                    }}
                                  >
                                    <Play size={17} fill="currentColor" style={{ marginLeft: 2 }} />
                                  </button>
                                </div>
                                <div className="album-card-title">{g.album}</div>
                                <div className="album-card-sub">
                                  {g.artist} · {g.tracks.length}{' '}
                                  {g.tracks.length === 1 ? 'track' : 'tracks'}
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      )
                    })()
                  ) : (
                    <div className="track-grid">
                      {filteredLibrary.map((track, idx) => (
                        <LibraryCardRow
                          key={track.id}
                          track={track}
                          index={idx}
                          list={filteredLibrary}
                          onLoad={loadAndPlayIndex}
                          onContextMenu={handleRowContextMenu}
                          onDelete={handleDeleteTrack}
                          onOpenArtist={openArtistPage}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* PLAYLISTS VIEW */}
              {!selectedArtist && view === 'playlists' && (
                <div key="playlists" className="view-fade">
                  {selectedSmartPlaylistId && !selectedPlaylist ? (
                    (() => {
                      const activeSmart = smartPlaylists.find(
                        (s) => s.id === selectedSmartPlaylistId
                      )
                      if (!activeSmart) return null
                      const SmartIcon =
                        activeSmart.id === 'on-repeat'
                          ? Flame
                          : activeSmart.id === 'recently-added'
                            ? Sparkles
                            : activeSmart.id === 'forgotten-favorites'
                              ? Clock3
                              : Moon
                      const smartCovers = Array.from(
                        new Set(
                          activeSmart.tracks
                            .map((t) => t.cover)
                            .filter((c): c is string => Boolean(c))
                        )
                      ).slice(0, 4)
                      const smartTotalSecs = activeSmart.tracks.reduce(
                        (acc, t) => acc + (t.duration || 0),
                        0
                      )
                      return (
                        <div>
                          <button
                            className="btn-plain"
                            onClick={() => setSelectedSmartPlaylistId(null)}
                            style={{
                              marginBottom: 16,
                              display: 'flex',
                              alignItems: 'center',
                              gap: 6
                            }}
                          >
                            <ArrowLeft size={14} />
                            Back to Playlists
                          </button>

                          <div className="pl-hero">
                            <div
                              className={
                                smartCovers.length >= 2
                                  ? 'pl-hero-cover collage'
                                  : smartCovers.length === 1
                                    ? 'pl-hero-cover image'
                                    : 'pl-hero-cover gradient'
                              }
                              style={
                                smartCovers.length === 0
                                  ? {
                                      background:
                                        'linear-gradient(145deg, color-mix(in srgb, var(--accent) 34%, var(--card-bg)), color-mix(in srgb, var(--accent) 12%, var(--glass-bg)))'
                                    }
                                  : undefined
                              }
                            >
                              {smartCovers.length >= 2 ? (
                                [0, 1, 2, 3].map((i) => (
                                  <img key={i} src={smartCovers[i % smartCovers.length]} alt="" />
                                ))
                              ) : smartCovers.length === 1 ? (
                                <img src={smartCovers[0]} alt="" />
                              ) : (
                                <SmartIcon
                                  size={52}
                                  style={{
                                    color: 'color-mix(in srgb, var(--accent) 85%, #fff)'
                                  }}
                                />
                              )}
                              <div className="smart-hero-badge">
                                <SmartIcon size={12} />
                                <span>SMART MIX</span>
                              </div>
                            </div>
                            <div style={{ flex: 1, minWidth: 220 }}>
                              <div className="pl-hero-type">SMART AUTO-PLAYLIST</div>
                              <h1 className="pl-hero-title">{activeSmart.name}</h1>
                              <div className="pl-hero-meta" style={{ flexWrap: 'wrap' }}>
                                <span>{activeSmart.subtitle}</span>
                                <span>•</span>
                                <span>
                                  {activeSmart.tracks.length}{' '}
                                  {activeSmart.tracks.length === 1 ? 'track' : 'tracks'}
                                </span>
                                {smartTotalSecs > 0 && (
                                  <>
                                    <span>•</span>
                                    <span>{formatTime(smartTotalSecs)}</span>
                                  </>
                                )}
                              </div>
                              <div className="pl-hero-actions" style={{ flexWrap: 'wrap' }}>
                                <button
                                  type="button"
                                  className="play-lg"
                                  disabled={activeSmart.tracks.length === 0}
                                  onClick={() => void loadAndPlayIndex(0, activeSmart.tracks)}
                                  title="Play All"
                                >
                                  <Play size={24} style={{ marginLeft: 3 }} />
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-ghost"
                                  disabled={activeSmart.tracks.length === 0}
                                  onClick={() => {
                                    const shuffled = [...activeSmart.tracks].sort(
                                      () => Math.random() - 0.5
                                    )
                                    setShuffleOn(true)
                                    void loadAndPlayIndex(0, shuffled)
                                  }}
                                >
                                  <Shuffle size={14} /> Shuffle
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-ghost"
                                  disabled={activeSmart.tracks.length === 0}
                                  onClick={async () => {
                                    const created = await window.api?.createPlaylist?.(
                                      activeSmart.name
                                    )
                                    if (!created) return
                                    for (const t of activeSmart.tracks) {
                                      await window.api?.addTrackToPlaylist?.(created.id, t.id)
                                    }
                                    setPlaylists((prev) => [created, ...prev])
                                    addToast(
                                      `Saved "${activeSmart.name}"`,
                                      `${activeSmart.tracks.length} tracks added to playlists`,
                                      'success'
                                    )
                                  }}
                                >
                                  <FolderPlus size={14} /> Save as Playlist
                                </button>
                              </div>
                            </div>
                          </div>

                          {activeSmart.tracks.length === 0 ? (
                            <div className="pl-empty">
                              Keep listening to populate {activeSmart.name} automatically.
                            </div>
                          ) : (
                            <div>
                              <div className="pl-track-head">
                                <span>#</span>
                                <span>TITLE</span>
                                <span>ARTIST</span>
                                <span>ALBUM</span>
                                <span>TIME</span>
                                <span />
                              </div>
                              {activeSmart.tracks.map((track, idx) => (
                                <div
                                  key={track.id}
                                  className="pl-track-row"
                                  data-active={currentTrack?.id === track.id}
                                  onClick={() => void loadAndPlayIndex(idx, activeSmart.tracks)}
                                  onContextMenu={(e) =>
                                    openTrackMenu(
                                      e,
                                      track,
                                      () => void loadAndPlayIndex(idx, activeSmart.tracks)
                                    )
                                  }
                                >
                                  <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                                    {idx + 1}
                                  </span>
                                  <div className="t-title">
                                    <div className="art-thumb">
                                      {track.cover && <img src={track.cover} alt="" />}
                                    </div>
                                    <span>{track.title}</span>
                                  </div>
                                  <div className="t-sub">
                                    <span
                                      className={track.artist ? 'artist-link' : undefined}
                                      onClick={(e) => {
                                        if (track.artist) {
                                          e.stopPropagation()
                                          openArtistPage(track.artist)
                                        }
                                      }}
                                    >
                                      {track.artist || 'Unknown Artist'}
                                    </span>
                                  </div>
                                  <div className="t-sub">
                                    <span
                                      className={track.album ? 'album-link' : undefined}
                                      onClick={(e) => {
                                        if (track.album) {
                                          e.stopPropagation()
                                          openAlbumPage(track.album)
                                        }
                                      }}
                                    >
                                      {track.album || '—'}
                                    </span>
                                  </div>
                                  <div className="t-time">{formatTime(track.duration)}</div>
                                  <div>
                                    <button
                                      type="button"
                                      className="row-action"
                                      title="More options"
                                      aria-label="More options"
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        openTrackMenu(
                                          e,
                                          track,
                                          () => void loadAndPlayIndex(idx, activeSmart.tracks)
                                        )
                                      }}
                                    >
                                      <EllipsisVertical size={14} />
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )
                    })()
                  ) : !selectedPlaylist ? (
                    <>
                      <div className="pl-page-head">
                        <div>
                          <h1 className="page-title">Playlists</h1>
                          <div className="pl-page-sub">
                            {playlists.length} {playlists.length === 1 ? 'playlist' : 'playlists'} ·{' '}
                            {smartPlaylists.filter((s) => s.tracks.length > 0).length} active smart
                            mixes
                          </div>
                        </div>
                        <button
                          className="btn btn-ghost"
                          onClick={() => setIsPlaylistMigrateOpen(true)}
                          title="Import from Spotify CSV, track list, YouTube URL, or .m3u"
                        >
                          <Upload size={14} /> Import Playlist
                        </button>
                      </div>

                      <div className="pl-topbar">
                        <div className="search-pill" style={{ maxWidth: 320 }}>
                          <ListMusic size={14} />
                          <input
                            type="text"
                            placeholder="New playlist name..."
                            value={newPlaylistName}
                            onChange={(e) => setNewPlaylistName(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleCreatePlaylist()}
                          />
                        </div>
                        <button
                          className="btn btn-primary"
                          onClick={handleCreatePlaylist}
                          disabled={!newPlaylistName.trim()}
                        >
                          <Plus size={14} /> Create Playlist
                        </button>
                      </div>

                      <div className="smart-pl-section">
                        <div className="pl-section-head">
                          <p className="eyebrow" style={{ margin: 0 }}>
                            Smart Mixes
                          </p>
                          <span className="pl-section-hint">Auto-updated from your listening</span>
                        </div>
                        <div className="smart-pl-grid">
                          {smartPlaylists.map((sp) => {
                            const SmartIcon =
                              sp.id === 'on-repeat'
                                ? Flame
                                : sp.id === 'recently-added'
                                  ? Sparkles
                                  : sp.id === 'forgotten-favorites'
                                    ? Clock3
                                    : Moon
                            const covers = Array.from(
                              new Set(
                                sp.tracks.map((t) => t.cover).filter((c): c is string => Boolean(c))
                              )
                            ).slice(0, 4)
                            const isEmpty = sp.tracks.length === 0
                            return (
                              <div
                                key={sp.id}
                                className="smart-pl-card"
                                data-empty={isEmpty}
                                onClick={() => setSelectedSmartPlaylistId(sp.id)}
                              >
                                <div
                                  className={
                                    covers.length >= 2 ? 'smart-pl-cover collage' : 'smart-pl-cover'
                                  }
                                >
                                  {covers.length >= 2 ? (
                                    [0, 1, 2, 3].map((i) => (
                                      <img key={i} src={covers[i % covers.length]} alt="" />
                                    ))
                                  ) : covers.length === 1 ? (
                                    <img src={covers[0]} alt="" />
                                  ) : (
                                    <SmartIcon size={24} className="smart-pl-cover-icon" />
                                  )}
                                  {covers.length > 0 && (
                                    <div className="smart-pl-corner-badge">
                                      <SmartIcon size={12} />
                                    </div>
                                  )}
                                  {!isEmpty && (
                                    <button
                                      type="button"
                                      className="smart-pl-play"
                                      title={`Play ${sp.name}`}
                                      aria-label={`Play ${sp.name}`}
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        void loadAndPlayIndex(0, sp.tracks)
                                      }}
                                    >
                                      <Play size={14} style={{ marginLeft: 2 }} />
                                    </button>
                                  )}
                                </div>
                                <div className="smart-pl-meta">
                                  <div className="smart-pl-name">{sp.name}</div>
                                  <div className="smart-pl-sub">{sp.subtitle}</div>
                                  <div className="smart-pl-count">
                                    {isEmpty
                                      ? 'Keep listening to unlock'
                                      : `${sp.tracks.length} ${sp.tracks.length === 1 ? 'track' : 'tracks'}`}
                                  </div>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </div>

                      <div className="pl-section-head">
                        <p className="eyebrow" style={{ margin: 0 }}>
                          Your Playlists
                        </p>
                        {playlists.length > 0 && (
                          <span className="pl-section-hint">
                            {playlists.length} {playlists.length === 1 ? 'total' : 'total'}
                          </span>
                        )}
                      </div>
                      {playlists.length === 0 ? (
                        <div className="pl-empty">
                          No playlists yet. Enter a name above to create one or import an .m3u file.
                        </div>
                      ) : (
                        <div className="pl-grid">
                          {playlists.map((pl) => {
                            const grad = playlistGradient(pl.id)
                            return (
                              <div
                                key={pl.id}
                                className="pl-card"
                                onClick={() => {
                                  setSelectedSmartPlaylistId(null)
                                  handleSelectPlaylist(pl.id)
                                }}
                              >
                                <button
                                  className="pl-card-x"
                                  title="Delete Playlist"
                                  onClick={(e) => handleDeletePlaylist(pl.id, e)}
                                >
                                  <Trash2 size={12} />
                                </button>
                                <PlaylistCoverArt
                                  covers={playlistCovers[pl.id] || []}
                                  coverType={pl.cover_type || 'auto'}
                                  coverImage={pl.cover_image}
                                  coverGradient={parseGradient(pl.cover_gradient)}
                                  fallbackGradient={grad}
                                />
                                <div className="pl-name">{pl.name}</div>
                                <div className="pl-count">
                                  {playlistCounts[pl.id] ?? 0}{' '}
                                  {(playlistCounts[pl.id] ?? 0) === 1 ? 'track' : 'tracks'}
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </>
                  ) : (
                    <div>
                      <button
                        className="btn-plain"
                        onClick={handleBackToPlaylists}
                        style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 6 }}
                      >
                        <ArrowLeft size={14} />
                        Back to Playlists
                      </button>

                      <div className="pl-hero">
                        <PlaylistCoverArt
                          covers={heroCovers.map((t) => t.cover)}
                          coverType={selectedPlaylist.cover_type || 'auto'}
                          coverImage={selectedPlaylist.cover_image}
                          coverGradient={selectedGradient}
                          fallbackGradient={[
                            playlistGradient(selectedPlaylist.id)[0],
                            playlistGradient(selectedPlaylist.id)[1]
                          ]}
                          hero
                        />
                        <div style={{ flex: 1, position: 'relative' }}>
                          <div className="pl-hero-type">PLAYLIST</div>
                          <div className="pl-hero-title-row">
                            {isRenaming ? (
                              <input
                                className="pl-hero-title-input"
                                value={renameValue}
                                autoFocus
                                onChange={(e) => setRenameValue(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleCommitRename()
                                  if (e.key === 'Escape') {
                                    e.stopPropagation()
                                    cancelRenameRef.current = true
                                    setRenameValue(selectedPlaylist.name)
                                    setIsRenaming(false)
                                  }
                                }}
                                onBlur={handleCommitRename}
                              />
                            ) : (
                              <>
                                <h1 className="pl-hero-title">{selectedPlaylist.name}</h1>
                                <button
                                  className="pl-hero-title-btn"
                                  title="Rename playlist"
                                  onClick={startRename}
                                >
                                  <Pencil size={16} />
                                </button>
                              </>
                            )}
                          </div>
                          <div className="pl-hero-meta">
                            <span>{playlistTracks.length} tracks</span>
                            <span>•</span>
                            <span>{formatTime(playlistTotalSecs)}</span>
                            {playlistSort.key !== 'default' && (
                              <span
                                style={{
                                  color: 'var(--accent)',
                                  fontSize: 11,
                                  fontStyle: 'italic'
                                }}
                              >
                                · Sorted: {SORT_LABELS[playlistSort.key]}{' '}
                                {playlistSort.dir === 'asc' ? '↑' : '↓'}
                              </span>
                            )}
                          </div>
                          <div className="pl-hero-actions">
                            <button
                              className="play-lg"
                              disabled={playlistTracks.length === 0}
                              onClick={() =>
                                playlistTracks.length > 0 &&
                                loadAndPlayIndex(0, displayedPlaylistTracks)
                              }
                              title="Play All"
                            >
                              <Play size={24} style={{ marginLeft: 3 }} />
                            </button>
                            <button
                              className="btn btn-ghost"
                              disabled={playlistTracks.length === 0}
                              onClick={() => {
                                if (playlistTracks.length === 0) return
                                const shuffled = [...playlistTracks].sort(() => Math.random() - 0.5)
                                void loadAndPlayIndex(0, shuffled)
                              }}
                              title="Shuffle playlist"
                            >
                              <Shuffle size={14} /> Shuffle
                            </button>
                            <button className="btn btn-ghost" onClick={handleOpenAddTracks}>
                              <Plus size={14} /> Add Songs
                            </button>

                            <div className="pl-options-wrap">
                              <button
                                className="btn btn-ghost"
                                onClick={() => setOptionsOpen((v) => !v)}
                                title="Playlist options"
                                style={{ padding: '8px 10px' }}
                              >
                                <EllipsisVertical size={16} />
                              </button>
                              {optionsOpen && (
                                <>
                                  <div
                                    className="pl-options-backdrop"
                                    onClick={() => setOptionsOpen(false)}
                                  />
                                  <div
                                    className="pl-options-menu"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <div className="pl-opt-row" onClick={startRename}>
                                      <Pencil size={15} /> Rename playlist
                                    </div>
                                    <div className="pl-opt-label">Sort tracks</div>
                                    <div className="pl-opt-chips">
                                      {(Object.keys(SORT_LABELS) as SortConfig['key'][]).map(
                                        (key) => (
                                          <button
                                            key={key}
                                            className="pl-opt-chip"
                                            data-active={playlistSort.key === key}
                                            onClick={() => cycleSort(key)}
                                          >
                                            {SORT_LABELS[key]}
                                          </button>
                                        )
                                      )}
                                    </div>
                                    {playlistSort.key !== 'default' && (
                                      <div
                                        className="pl-opt-row"
                                        onClick={() =>
                                          setPlaylistSort((s) => ({
                                            ...s,
                                            dir: s.dir === 'asc' ? 'desc' : 'asc'
                                          }))
                                        }
                                      >
                                        <ArrowDownAZ size={15} />{' '}
                                        {playlistSort.dir === 'asc'
                                          ? 'Ascending (A → Z)'
                                          : 'Descending (Z → A)'}
                                      </div>
                                    )}
                                    <div className="pl-opt-divider" />
                                    <div className="pl-opt-label">Custom Cover</div>
                                    <div
                                      className="pl-opt-row"
                                      onClick={() => handleSetCover('auto')}
                                    >
                                      <LayoutGrid size={15} /> Auto (album art collage)
                                    </div>
                                    <div className="pl-opt-chips">
                                      {PL_PALETTES.map((pal, i) => {
                                        const active =
                                          selectedPlaylist.cover_type === 'gradient' &&
                                          selectedGradient &&
                                          selectedGradient[0] === pal[0]
                                        return (
                                          <button
                                            key={i}
                                            className="pl-gradient-sw"
                                            data-active={active}
                                            title="Use this gradient"
                                            onClick={() =>
                                              handleSetCover('gradient', JSON.stringify(pal))
                                            }
                                            style={{
                                              background: `linear-gradient(135deg, ${pal[0]}, ${pal[1]})`
                                            }}
                                          />
                                        )
                                      })}
                                    </div>
                                    <input
                                      ref={coverInputRef}
                                      type="file"
                                      accept="image/*"
                                      style={{ display: 'none' }}
                                      onChange={handleCoverFile}
                                    />
                                    <div
                                      className="pl-opt-row"
                                      onClick={() => coverInputRef.current?.click()}
                                    >
                                      <ImagePlus size={15} /> Upload cover image
                                    </div>
                                    <div className="pl-opt-divider" />
                                    <div className="pl-opt-row" onClick={handleExportPlaylist}>
                                      <Download size={15} /> Export Playlist (.m3u)
                                    </div>
                                    <div
                                      className="pl-opt-row danger"
                                      onClick={() => handleDeletePlaylist(selectedPlaylist.id)}
                                    >
                                      <Trash2 size={15} /> Delete playlist
                                    </div>
                                  </div>
                                </>
                              )}
                            </div>
                          </div>

                          {/* Playlist detail search */}
                          <div className="search-pill" style={{ maxWidth: 280, marginTop: 8 }}>
                            <Search size={13} />
                            <input
                              type="text"
                              placeholder="Search in playlist..."
                              value={detailSearch}
                              onChange={(e) => setDetailSearch(e.target.value)}
                            />
                            {detailSearch && (
                              <button
                                type="button"
                                className="icon-btn xs"
                                title="Clear search"
                                aria-label="Clear search"
                                onClick={() => setDetailSearch('')}
                              >
                                <X size={12} />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {playlistTracks.length === 0 ? (
                        <div
                          className="pl-empty"
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: 10
                          }}
                        >
                          <div>This playlist doesn&apos;t have any songs yet.</div>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={handleOpenAddTracks}
                          >
                            <Plus size={14} /> Add Songs
                          </button>
                        </div>
                      ) : displayedPlaylistTracks.length === 0 ? (
                        <div
                          className="pl-empty"
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: 10
                          }}
                        >
                          <div>No tracks matching &ldquo;{detailSearch.trim()}&rdquo;</div>
                          <button
                            type="button"
                            className="btn btn-secondary btn-xs"
                            onClick={() => setDetailSearch('')}
                          >
                            Clear search
                          </button>
                        </div>
                      ) : (
                        <div>
                          <div className="pl-track-head">
                            <span>#</span>
                            <span>TITLE</span>
                            <span>ARTIST</span>
                            <span>ALBUM</span>
                            <span>TIME</span>
                            <span />
                          </div>
                          {displayedPlaylistTracks.map((track, idx) => (
                            <div
                              key={track.id}
                              className="pl-track-row"
                              data-active={currentTrack?.id === track.id}
                              onClick={() => handlePlayPlaylistTrack(track.id)}
                              onContextMenu={(e) =>
                                openTrackMenu(
                                  e,
                                  track,
                                  () => handlePlayPlaylistTrack(track.id),
                                  true
                                )
                              }
                            >
                              <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                                {idx + 1}
                              </span>
                              <div className="t-title">
                                <div className="art-thumb">
                                  {track.cover && <img src={track.cover} alt="" />}
                                </div>
                                <span>{track.title}</span>
                              </div>
                              <div className="t-sub">
                                <span
                                  className={track.artist ? 'artist-link' : undefined}
                                  onClick={(e) => {
                                    if (track.artist) {
                                      e.stopPropagation()
                                      openArtistPage(track.artist)
                                    }
                                  }}
                                >
                                  {track.artist || 'Unknown Artist'}
                                </span>
                              </div>
                              <div className="t-sub">
                                <span
                                  className={track.album ? 'album-link' : undefined}
                                  onClick={(e) => {
                                    if (track.album) {
                                      e.stopPropagation()
                                      openAlbumPage(track.album)
                                    }
                                  }}
                                >
                                  {track.album || '—'}
                                </span>
                              </div>
                              <div className="t-time">{formatTime(track.duration)}</div>
                              <div>
                                <button
                                  className="row-action"
                                  title="Remove from playlist"
                                  onClick={(e) =>
                                    handleRemoveFromPlaylist(selectedPlaylist.id, track.id, e)
                                  }
                                >
                                  <X size={14} />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* DISCOVER VIEW */}
              {!selectedArtist && view === 'discover' && (
                <div key="discover" className="view-fade">
                  <Suspense fallback={null}>
                    <DiscoverView
                      library={library}
                      activeDownloads={activeDownloads}
                      appVolume={isMuted ? 0 : sliderVal}
                      externalQuery={discoverSearchRequest}
                      onStartDownload={startDownload}
                      onCancelDownload={cancelDownload}
                      isDownloadCancelled={isDownloadCancelled}
                      onPlayTrack={(track) => {
                        pausedForPreviewRef.current = false
                        void loadAndPlayIndex(0, [track])
                      }}
                      onPreviewActiveChange={handleDiscoverPreviewChange}
                      addToast={addToast}
                    />
                  </Suspense>
                </div>
              )}

              {/* QUEUE VIEW */}
              {!selectedArtist && view === 'queue' && (
                <div key="queue" className="view-fade">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 20
                    }}
                  >
                    <div>
                      <h1 className="page-title">Up Next</h1>
                      <p
                        style={{
                          margin: '2px 0 0',
                          fontSize: 12.5,
                          color: 'var(--text-secondary)'
                        }}
                      >
                        {queue.length === 0
                          ? 'No songs queued'
                          : currentIndex !== null
                            ? `Track ${currentIndex + 1} of ${queue.length}`
                            : `${queue.length} ${queue.length === 1 ? 'track' : 'tracks'} in queue`}
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button
                        className="btn btn-ghost btn-sm btn-pill"
                        data-active={autoContinue}
                        onClick={() => setAutoContinue((v) => !v)}
                        title="Automatically queue similar tracks when the queue finishes"
                        style={{
                          borderColor: autoContinue ? 'var(--accent)' : undefined,
                          color: autoContinue ? 'var(--accent)' : undefined
                        }}
                      >
                        <InfinityIcon size={13} /> Auto-Continue {autoContinue ? 'On' : 'Off'}
                      </button>
                      {queue.length > 0 && (
                        <>
                          <button
                            className="btn btn-ghost btn-sm btn-pill"
                            onClick={handleShuffleQueue}
                            title="Shuffle upcoming tracks (keeps current)"
                          >
                            <Shuffle size={13} /> Shuffle
                          </button>
                          <button
                            className="btn btn-ghost btn-sm btn-pill"
                            onClick={handleDedupeQueue}
                            title="Remove duplicate tracks from queue"
                          >
                            Remove duplicates
                          </button>
                          <button
                            className="btn btn-ghost btn-sm btn-pill"
                            onClick={handleClearQueue}
                          >
                            Clear
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  {queue.length === 0 ? (
                    <div
                      className="pl-empty"
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 12
                      }}
                    >
                      <div>Queue is empty. Play a song or album from your library.</div>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-primary btn-xs"
                          onClick={() => navigateView('library')}
                        >
                          Go to Library
                        </button>
                        {library.length > 0 && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-xs"
                            onClick={handleShuffleLibrary}
                          >
                            <Shuffle size={12} /> Shuffle Library
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <QueueList
                      queue={queue}
                      currentIndex={currentIndex}
                      variant="main"
                      isVisible={view === 'queue'}
                      onLoadIndex={loadAndPlayIndex}
                      onRemove={handleRemoveFromQueue}
                      onReorder={handleReorderQueue}
                      onMove={handleMoveQueueItem}
                      onContextMenu={handleQueueContextMenu}
                      onOpenArtist={openArtistPage}
                    />
                  )}
                </div>
              )}

              {/* LYRICS VIEW */}
              {!selectedArtist && view === 'lyrics' && (
                <div key="lyrics" className="lyrics-container-view view-fade">
                  <div className="lyrics-header-clean">
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        minWidth: 0,
                        cursor: currentTrack ? 'context-menu' : 'default'
                      }}
                      onContextMenu={(e) =>
                        currentTrack && openTrackMenu(e, currentTrack, () => togglePlay())
                      }
                    >
                      {currentTrack && (
                        <div
                          className="art-thumb"
                          style={{ width: 40, height: 40, borderRadius: 9 }}
                        >
                          {currentTrack.cover && <img src={currentTrack.cover} alt="" />}
                        </div>
                      )}
                      <div style={{ minWidth: 0 }}>
                        {currentTrack ? (
                          <h2
                            style={{
                              margin: 0,
                              fontSize: 20,
                              fontWeight: 900,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis'
                            }}
                          >
                            {currentTrack.title}
                          </h2>
                        ) : (
                          <h1 className="page-title">Lyrics</h1>
                        )}
                        <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
                          <span
                            className={currentTrack?.artist ? 'artist-link' : undefined}
                            onClick={() => openArtistPage(currentTrack?.artist)}
                          >
                            {currentTrack?.artist || 'Play a track to display synced lyrics'}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div
                      style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}
                    >
                      {currentTrack && parsedLyrics.length > 0 && (
                        <button
                          className="btn btn-ghost"
                          onClick={() => setIsLyricsShareOpen(true)}
                          title="Create & copy a lyrics quote card"
                          style={{ padding: '6px 10px' }}
                        >
                          <Share2 size={14} /> Share
                        </button>
                      )}
                      {currentTrack && (
                        <div className="pl-options-wrap">
                          <button
                            className="btn btn-ghost"
                            onClick={() => setLyricsOptionsOpen((v) => !v)}
                            title="Lyrics settings — sync offset, search & timing studio"
                            style={{ padding: '6px 12px' }}
                          >
                            <Settings2 size={14} /> Sync &amp; Options
                          </button>
                          {lyricsOptionsOpen && (
                            <>
                              <div
                                className="pl-options-backdrop"
                                onClick={() => setLyricsOptionsOpen(false)}
                              />
                              <div className="pl-options-menu" onClick={(e) => e.stopPropagation()}>
                                {/* Offset calibration (synced) or Auto-scroll speed (plain text) */}
                                {parsedLyrics.length > 0 && isSyncedLyrics && (
                                  <>
                                    <div
                                      className="pl-opt-label"
                                      style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        gap: 8
                                      }}
                                    >
                                      <span>Sync offset</span>
                                      {offsetMs !== 0 && (
                                        <button
                                          type="button"
                                          className="btn-plain btn-xs"
                                          onClick={() => handleLyricOffsetSet(0)}
                                        >
                                          Reset
                                        </button>
                                      )}
                                    </div>
                                    <div
                                      style={{
                                        fontSize: 11,
                                        color: 'var(--text-secondary)',
                                        padding: '0 6px 4px'
                                      }}
                                    >
                                      − appears earlier · + appears later
                                    </div>
                                    <div style={{ padding: '4px 6px 8px' }}>
                                      <NiceSlider
                                        variant="blocky"
                                        min={-5000}
                                        max={5000}
                                        step={50}
                                        origin={0}
                                        defaultValue={0}
                                        snapPoints={[0]}
                                        snapThreshold={140}
                                        ticks={10}
                                        value={Math.max(-5000, Math.min(5000, offsetMs))}
                                        onChange={handleLyricOffsetSet}
                                        formatValue={(v) =>
                                          v === 0 ? '0ms' : v > 0 ? `+${v}ms` : `${v}ms`
                                        }
                                        ariaLabel="Lyric sync offset"
                                        style={{ width: '100%', minWidth: 196 }}
                                      />
                                    </div>
                                  </>
                                )}
                                {parsedLyrics.length > 0 && !isSyncedLyrics && (
                                  <>
                                    <div
                                      className="pl-opt-label"
                                      style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        gap: 8
                                      }}
                                    >
                                      <span>Auto-scroll speed</span>
                                      {plainScrollSpeed !== 1 && (
                                        <button
                                          type="button"
                                          className="btn-plain btn-xs"
                                          onClick={() => setPlainScrollSpeed(1)}
                                        >
                                          Reset
                                        </button>
                                      )}
                                    </div>
                                    <div style={{ padding: '4px 6px 8px' }}>
                                      <NiceSlider
                                        variant="blocky"
                                        min={0.4}
                                        max={2.5}
                                        step={0.05}
                                        defaultValue={1}
                                        snapPoints={[0.5, 0.75, 1, 1.25, 1.5, 2]}
                                        snapThreshold={0.04}
                                        ticks={8}
                                        value={plainScrollSpeed}
                                        onChange={(v) => setPlainScrollSpeed(v)}
                                        formatValue={(v) => `${Number(v.toFixed(2))}×`}
                                        ariaLabel="Auto-scroll speed"
                                        style={{ width: '100%', minWidth: 196 }}
                                      />
                                    </div>
                                  </>
                                )}
                                {/* Word-by-word (karaoke) sync */}
                                <div className="pl-opt-label">
                                  Karaoke word highlight
                                  {hasWordTimings ? ' · available' : ''}
                                </div>
                                <div className="lyrics-options-row">
                                  {LYRIC_WORD_SYNC_OPTIONS.map((opt) => (
                                    <button
                                      key={opt.id}
                                      className="pl-opt-chip"
                                      data-active={lyricWordSync === opt.id}
                                      onClick={() => setLyricWordSync(opt.id)}
                                      title={opt.hint}
                                    >
                                      {opt.name}
                                    </button>
                                  ))}
                                </div>
                                <div className="pl-opt-label">Lyrics</div>
                                <div
                                  className="pl-opt-row"
                                  onClick={handleFetchCurrentLyrics}
                                  style={
                                    isFetchingCurrentLyrics
                                      ? { opacity: 0.6, cursor: 'wait' }
                                      : undefined
                                  }
                                  title="Search online for synced lyrics"
                                >
                                  <RefreshCw
                                    size={15}
                                    className={isFetchingCurrentLyrics ? 'animate-spin' : ''}
                                  />
                                  {isFetchingCurrentLyrics ? 'Finding...' : 'Find lyrics online'}
                                </div>
                                <div
                                  className="pl-opt-row"
                                  onClick={() => {
                                    setIsManualLyricsOpen(true)
                                    setLyricsOptionsOpen(false)
                                  }}
                                  title="Manually search or paste lyrics"
                                >
                                  <Search size={15} /> Search / paste lyrics
                                </div>
                                <div
                                  className="pl-opt-row"
                                  onClick={() => {
                                    setLyricsOptionsOpen(false)
                                    if (isPlaying) void togglePlay()
                                    setIsLyricsSyncOpen(true)
                                  }}
                                  title="Tap along with the song to create timed lyrics"
                                >
                                  <Clock3 size={15} /> Time lyrics manually
                                </div>
                                {parsedLyrics.length > 0 && currentTrack && (
                                  <div
                                    className="pl-opt-row danger"
                                    onClick={() => void handleRemoveCurrentLyrics()}
                                    title="Remove lyrics from this track"
                                  >
                                    <Trash2 size={15} /> Remove lyrics
                                  </div>
                                )}
                              </div>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  <div
                    ref={lyricsContainerRef}
                    className="lyrics-scroll"
                    style={
                      {
                        textAlign: lyricAlignment,
                        '--lyric-active-scale': lyricActiveScale
                      } as React.CSSProperties
                    }
                  >
                    {parsedLyrics.length > 0 ? (
                      <div ref={lyricsTrackRef} className="lyrics-track">
                        {parsedLyrics.map((line, i) => (
                          <LyricLine
                            key={i}
                            line={line}
                            isActive={isSyncedLyrics && i === activeLyricIndex}
                            isPast={isSyncedLyrics && i < activeLyricIndex}
                            lyricAnimation={lyricAnimation}
                            lyricAlignment={lyricAlignment}
                            lyricFontSize={lyricFontSize}
                            lyricLineGap={lyricLineGap}
                            lyricInactiveBlur={isSyncedLyrics ? lyricInactiveBlur : 0}
                            lyricDimLevel={isSyncedLyrics ? lyricDimLevel : 0.9}
                            lyricActiveScale={lyricActiveScale}
                            lyricUppercase={lyricUppercase}
                            lyricBracketsSmall={lyricBracketsSmall}
                            wordSyncMode={lyricWordSync}
                            wordState={
                              isSyncedLyrics && i === activeLyricIndex ? activeWordState : null
                            }
                            variant="normal"
                            onSeek={seek}
                          />
                        ))}
                      </div>
                    ) : !currentTrack ? (
                      <div className="empty-hero-card">
                        <div className="empty-hero-ico">
                          <Mic2 size={18} />
                        </div>
                        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>
                          Nothing playing
                        </h2>
                        <p
                          style={{
                            margin: '0 0 6px',
                            fontSize: 13,
                            color: 'var(--text-secondary)',
                            lineHeight: 1.45,
                            maxWidth: 460
                          }}
                        >
                          Play a song from your library to view synced lyrics here.
                        </p>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm btn-pill"
                          onClick={() => navigateView('library')}
                        >
                          Browse Library
                        </button>
                      </div>
                    ) : (
                      <div className="empty-hero-card">
                        <div className="empty-hero-ico">
                          <Mic2 size={18} />
                        </div>
                        <div
                          style={{
                            fontWeight: 800,
                            fontSize: 16,
                            color: 'var(--text-primary)'
                          }}
                        >
                          No synced lyrics found yet
                        </div>
                        <p
                          style={{
                            fontSize: 13,
                            maxWidth: 480,
                            margin: '0 0 6px',
                            color: 'var(--text-secondary)',
                            lineHeight: 1.45
                          }}
                        >
                          Search online for synced lyrics, paste your own, or time them yourself.
                        </p>
                        {currentTrack && isFetchingCurrentLyrics && (
                          <div
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'flex-start',
                              gap: 8,
                              marginBottom: 10
                            }}
                            aria-busy="true"
                            aria-label="Searching lyrics"
                          >
                            <div className="skeleton-box skeleton-line lg" style={{ width: 220 }} />
                            <div className="skeleton-box skeleton-line lg" style={{ width: 270 }} />
                            <div className="skeleton-box skeleton-line lg" style={{ width: 190 }} />
                            <div className="skeleton-box skeleton-line" style={{ width: 240 }} />
                          </div>
                        )}
                        {currentTrack && (
                          <div
                            style={{
                              display: 'flex',
                              gap: 8,
                              justifyContent: 'flex-start',
                              flexWrap: 'wrap'
                            }}
                          >
                            <button
                              className="btn btn-primary"
                              disabled={isFetchingCurrentLyrics}
                              onClick={() =>
                                fetchLyricsFromOnline(currentTrack).then((lrc) => {
                                  if (lrc) persistLyrics(currentTrack, lrc)
                                })
                              }
                            >
                              <RefreshCw
                                size={14}
                                className={isFetchingCurrentLyrics ? 'animate-spin' : ''}
                              />
                              {isFetchingCurrentLyrics ? 'Searching...' : 'Find Lyrics'}
                            </button>
                            <button
                              className="btn btn-ghost"
                              onClick={() => setIsManualLyricsOpen(true)}
                            >
                              <Search size={14} /> Edit / Paste
                            </button>
                            <button
                              className="btn btn-ghost"
                              onClick={() => {
                                if (isPlaying) void togglePlay()
                                setIsLyricsSyncOpen(true)
                              }}
                            >
                              <Clock3 size={14} /> Time Lyrics
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* SETTINGS VIEW */}
              {!selectedArtist && view === 'settings' && (
                <div key="settings" className="view-fade settings-layout">
                  <aside className="settings-nav">
                    {SETTINGS_CATS.map(({ id, label, Icon }) => (
                      <button
                        key={id}
                        className="settings-nav-btn"
                        data-active={activeSettingsCat === id}
                        onClick={() => handleSettingsCatClick(id)}
                      >
                        <Icon size={15} />
                        {label}
                      </button>
                    ))}
                  </aside>
                  <div
                    className="settings-content"
                    data-searching={settingsSearch.trim() ? 'true' : 'false'}
                    data-cat-dir={settingsCatDir}
                  >
                    <div className="settings-top-bar">
                      <h2 className="settings-page-title">Settings</h2>
                      <div className="search-pill settings-search-pill">
                        <Search size={15} />
                        <input
                          ref={settingsSearchRef}
                          type="text"
                          placeholder="Search settings..."
                          value={settingsSearch}
                          onChange={(e) => setSettingsSearch(e.target.value)}
                          onFocus={() => settingsSearchRef.current?.select()}
                        />
                        {settingsSearch.trim() && (
                          <button
                            type="button"
                            className="btn-plain"
                            onClick={() => setSettingsSearch('')}
                            title="Clear search"
                            style={{ padding: 2 }}
                          >
                            <X size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                    <p
                      style={{
                        margin: '-6px 0 14px',
                        fontSize: 11.5,
                        color: 'var(--text-secondary)'
                      }}
                    >
                      Tip: Double-click or middle-click any slider to reset it to its default value.
                    </p>
                    <div
                      ref={settingsEmptyRef}
                      className="pl-empty"
                      style={{
                        display: 'none',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 10,
                        marginBottom: 16
                      }}
                    >
                      <div>No settings match &ldquo;{settingsSearch.trim()}&rdquo;</div>
                      <button
                        type="button"
                        className="btn btn-secondary btn-xs"
                        onClick={() => setSettingsSearch('')}
                      >
                        Clear search
                      </button>
                    </div>
                    <section
                      id="settings-lyrics"
                      className={`settings-cat${activeSettingsCat === 'lyrics' ? ' active-cat' : ''}`}
                    >
                      <p className="eyebrow">Lyrics</p>
                      <div className="settings-section">
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title">Align</div>
                            <div className="settings-row-desc">Left, center, or right.</div>
                          </div>
                          <div className="seg">
                            <button
                              data-active={lyricAlignment === 'left'}
                              onClick={() => setLyricAlignment('left')}
                            >
                              <AlignLeft size={13} /> Left
                            </button>
                            <button
                              data-active={lyricAlignment === 'center'}
                              onClick={() => setLyricAlignment('center')}
                            >
                              <AlignCenter size={13} /> Center
                            </button>
                            <button
                              data-active={lyricAlignment === 'right'}
                              onClick={() => setLyricAlignment('right')}
                            >
                              <AlignRight size={13} /> Right
                            </button>
                          </div>
                        </div>
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title">Animation</div>
                            <div className="settings-row-desc">Effect on the current line.</div>
                          </div>
                          <div className="seg">
                            {LYRIC_ANIM_OPTIONS.map((opt) => (
                              <button
                                key={opt.id}
                                data-active={lyricAnimation === opt.id}
                                onClick={() => setLyricAnimation(opt.id)}
                              >
                                {opt.name}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title settings-row-title-row">
                              Text size
                              <span className="settings-val-badge">{lyricFontSize}px</span>
                            </div>
                            <div className="settings-row-desc">Size of the lyric text.</div>
                          </div>
                          <NiceSlider
                            min={18}
                            max={56}
                            step={2}
                            value={lyricFontSize}
                            defaultValue={42}
                            onChange={setLyricFontSize}
                            style={{ width: 140 }}
                          />
                        </div>
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title settings-row-title-row">
                              Current line
                              <span className="settings-val-badge">
                                {lyricActiveScale.toFixed(2)}×
                              </span>
                            </div>
                            <div className="settings-row-desc">
                              How much larger the active line is.
                            </div>
                          </div>
                          <NiceSlider
                            min={1}
                            max={1.25}
                            step={0.02}
                            value={lyricActiveScale}
                            defaultValue={1.07}
                            onChange={setLyricActiveScale}
                            style={{ width: 140 }}
                          />
                        </div>
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title settings-row-title-row">
                              Line spacing
                              <span className="settings-val-badge">{lyricLineGap.toFixed(2)}×</span>
                            </div>
                            <div className="settings-row-desc">Space between lines.</div>
                          </div>
                          <NiceSlider
                            min={0.1}
                            max={1.0}
                            step={0.05}
                            value={lyricLineGap}
                            defaultValue={0.42}
                            onChange={setLyricLineGap}
                            style={{ width: 140 }}
                          />
                        </div>
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title settings-row-title-row">
                              Blur inactive
                              <span className="settings-val-badge">{lyricInactiveBlur}px</span>
                            </div>
                            <div className="settings-row-desc">
                              Blur on past and upcoming lines.
                            </div>
                          </div>
                          <NiceSlider
                            min={0}
                            max={10}
                            step={1}
                            value={lyricInactiveBlur}
                            defaultValue={3}
                            onChange={setLyricInactiveBlur}
                            style={{ width: 140 }}
                          />
                        </div>
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title settings-row-title-row">
                              Dim inactive
                              <span className="settings-val-badge">
                                {Math.round(lyricDimLevel * 100)}%
                              </span>
                            </div>
                            <div className="settings-row-desc">
                              Brightness of past and upcoming lines.
                            </div>
                          </div>
                          <NiceSlider
                            min={0.1}
                            max={0.9}
                            step={0.05}
                            value={lyricDimLevel}
                            defaultValue={0.32}
                            onChange={setLyricDimLevel}
                            style={{ width: 140 }}
                          />
                        </div>
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title">Uppercase lyrics</div>
                            <div className="settings-row-desc">
                              Display all lyric lines in capitals.
                            </div>
                          </div>
                          <button
                            className="switch-label"
                            onClick={() => setLyricUppercase((v) => !v)}
                          >
                            <span className="switch-track" data-active={lyricUppercase}>
                              <span className="switch-knob" />
                            </span>
                            {lyricUppercase ? 'On' : 'Off'}
                          </button>
                        </div>
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title">Smaller background vocals</div>
                            <div className="settings-row-desc">
                              Shrink text inside (parentheses).
                            </div>
                          </div>
                          <button
                            className="switch-label"
                            onClick={() => setLyricBracketsSmall((v) => !v)}
                          >
                            <span className="switch-track" data-active={lyricBracketsSmall}>
                              <span className="switch-knob" />
                            </span>
                            {lyricBracketsSmall ? 'On' : 'Off'}
                          </button>
                        </div>
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title">Auto-fetch lyrics</div>
                            <div className="settings-row-desc">
                              Automatically look up missing lyrics online.
                            </div>
                          </div>
                          <button
                            className="switch-label"
                            onClick={() => setAutoFetchLyrics((v) => !v)}
                          >
                            <span className="switch-track" data-active={autoFetchLyrics}>
                              <span className="switch-knob" />
                            </span>
                          </button>
                        </div>
                        <div className="toggle-row" style={{ marginTop: 12 }}>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 13 }}>
                              Now Playing lyrics preview
                            </div>
                            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                              Show a live sliding lyrics card in the Now Playing side panel.
                            </div>
                          </div>
                          <button
                            className="switch-label"
                            onClick={() => setShowLyricsPreview((v) => !v)}
                          >
                            <span className="switch-track" data-active={showLyricsPreview}>
                              <span className="switch-knob" />
                            </span>
                          </button>
                        </div>
                        {/* Live preview */}
                        <div style={{ marginTop: 16 }}>
                          <label className="lbl-caps">Preview</label>
                          <div
                            className="lyrics-preview-box"
                            style={{
                              textAlign: lyricAlignment,
                              textTransform: lyricUppercase ? 'uppercase' : 'none'
                            }}
                          >
                            {[
                              {
                                text: 'I found a love for me',
                                scale: 0.96,
                                blur: lyricInactiveBlur * 0.7,
                                opacity: lyricDimLevel * 0.7,
                                weight: 800
                              },
                              {
                                text: 'Darling, just dive right in and follow my lead',
                                scale: lyricActiveScale,
                                blur: 0,
                                opacity: 1,
                                weight: 900
                              },
                              {
                                text: 'Well, I found a (beautiful) girl',
                                scale: 0.96,
                                blur: lyricInactiveBlur,
                                opacity: lyricDimLevel,
                                weight: 800
                              }
                            ].map((l, i) => (
                              <div
                                key={i}
                                style={{
                                  fontSize: lyricFontSize,
                                  padding: `${lyricFontSize * lyricLineGap * 0.5}px 0`,
                                  color: i === 1 ? 'var(--text-primary)' : 'var(--text-secondary)',
                                  filter: `blur(${l.blur}px)`,
                                  opacity: l.opacity,
                                  transform: `scale(${l.scale})`,
                                  transformOrigin:
                                    lyricAlignment === 'left'
                                      ? 'left center'
                                      : lyricAlignment === 'right'
                                        ? 'right center'
                                        : 'center',
                                  fontWeight: l.weight,
                                  overflowWrap: 'anywhere',
                                  // Same scale-aware width budget as the real lyric views:
                                  // the scaled preview line can never clip the card.
                                  maxWidth: `${100 / lyricActiveScale}%`
                                }}
                              >
                                {i === 1
                                  ? (
                                      previewWordTokens(l.text) ?? [
                                        { text: l.text, state: 'sung' as const }
                                      ]
                                    ).map((w, wi) => (
                                      <span
                                        key={wi}
                                        style={{
                                          color:
                                            w.state === 'active'
                                              ? 'var(--accent)'
                                              : w.state === 'upcoming'
                                                ? 'var(--text-secondary)'
                                                : 'var(--text-primary)',
                                          // Mirror the real karaoke pill (just static here).
                                          ...(w.state === 'active'
                                            ? {
                                                background:
                                                  'color-mix(in srgb, var(--accent) 18%, transparent)',
                                                borderRadius: '0.4em',
                                                padding: '0 0.12em'
                                              }
                                            : {})
                                        }}
                                      >
                                        {w.text}
                                      </span>
                                    ))
                                  : lyricBracketsSmall
                                    ? l.text.split(/\(([^)]*)\)/g).map((part, pi) =>
                                        pi % 2 === 1 ? (
                                          <span key={`br-${pi}`} className="lyric-bracket">
                                            {`(${part})`}
                                          </span>
                                        ) : (
                                          <span key={`tx-${pi}`}>{part}</span>
                                        )
                                      )
                                    : l.text}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </section>

                    <section
                      id="settings-audio"
                      className={`settings-cat${activeSettingsCat === 'audio' ? ' active-cat' : ''}`}
                    >
                      <p className="eyebrow">Audio</p>
                      <div className="settings-section">
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title">Equalizer</div>
                            <div className="settings-row-desc">
                              Shape bass, vocals, and treble across 10 frequency bands (Shortcut:
                              E).
                            </div>
                          </div>
                          <button className="btn btn-ghost" onClick={() => setIsEqOpen(true)}>
                            <Sliders size={14} /> Open Full EQ
                          </button>
                        </div>

                        {/* Preset chips */}
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title">Presets</div>
                            <div className="settings-row-desc">One-tap EQ styles.</div>
                          </div>
                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns: 'repeat(3, 1fr)',
                              gap: 6,
                              maxWidth: 360
                            }}
                          >
                            {EQ_PRESETS.map((preset) => (
                              <button
                                key={preset.id}
                                className="pl-opt-chip"
                                data-active={currentEQPreset === preset.id}
                                onClick={() => applyEQPreset(preset.id)}
                                style={{ fontSize: 11, padding: '5px 8px' }}
                              >
                                {preset.name}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Preamp + Balance */}
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title settings-row-title-row">
                              Preamp
                              <span className="settings-val-badge">
                                {eqPreamp > 0 ? `+${eqPreamp.toFixed(1)}` : eqPreamp.toFixed(1)} dB
                              </span>
                            </div>
                            <div className="settings-row-desc">
                              Overall boost or cut before EQ — lower it if boosted bands sound
                              distorted.
                            </div>
                          </div>
                          <NiceSlider
                            min={-6}
                            max={6}
                            step={0.5}
                            value={eqPreamp}
                            defaultValue={0}
                            onChange={setPreampGain}
                            formatValue={(v) => `${v > 0 ? '+' : ''}${v}`}
                            className="eq-range"
                            style={{ width: 160 }}
                          />
                        </div>
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title settings-row-title-row">
                              Balance
                              <span className="settings-val-badge">
                                {balance < 0
                                  ? `L ${Math.round(-balance * 100)}%`
                                  : balance > 0
                                    ? `R ${Math.round(balance * 100)}%`
                                    : 'Center'}
                              </span>
                            </div>
                            <div className="settings-row-desc">Left / right output.</div>
                          </div>
                          <NiceSlider
                            min={-1}
                            max={1}
                            step={0.05}
                            value={balance}
                            defaultValue={0}
                            onChange={setBalance}
                            formatValue={(v) =>
                              v < 0
                                ? `L${Math.round(-v * 100)}`
                                : v > 0
                                  ? `R${Math.round(v * 100)}`
                                  : '0'
                            }
                            className="eq-range"
                            style={{ width: 160 }}
                          />
                        </div>

                        {/* 10-band mini sliders */}
                        <div style={{ marginTop: 8 }}>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              marginBottom: 10
                            }}
                          >
                            <label className="lbl-caps" style={{ marginBottom: 0 }}>
                              Bands
                            </label>
                            {(currentEQPreset !== 'flat' || eqPreamp !== 0) && (
                              <button
                                type="button"
                                className="btn-plain btn-xs"
                                onClick={() => applyEQPreset('flat')}
                              >
                                Reset EQ
                              </button>
                            )}
                          </div>
                          <div className="eq-bands-grid" style={{ minWidth: 0 }}>
                            {eqBands.map((band, idx) => (
                              <div key={band.freq} className="eq-band-cell">
                                <span className="eq-band-val">
                                  {band.gain > 0
                                    ? `+${band.gain.toFixed(0)}`
                                    : band.gain.toFixed(0)}{' '}
                                  dB
                                </span>
                                <NiceSlider
                                  min={-12}
                                  max={12}
                                  step={0.5}
                                  value={band.gain}
                                  defaultValue={0}
                                  onChange={(gain) => setEQBandGain(idx, gain)}
                                  formatValue={(v) => `${v > 0 ? '+' : ''}${v}`}
                                  className="eq-range-vert"
                                  style={{ height: 84 }}
                                />
                                <span className="eq-band-label">{band.label}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      <p className="eyebrow">Visualizer</p>
                      <div className="settings-section">
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title">Visualizer</div>
                            <div className="settings-row-desc">
                              Bars, wave, or radial — shown in the player bar and fullscreen.
                            </div>
                          </div>
                          <div className="seg">
                            <button
                              data-active={visualizerMode === 'bars'}
                              onClick={() => setVisualizerMode('bars')}
                            >
                              Bars
                            </button>
                            <button
                              data-active={visualizerMode === 'wave'}
                              onClick={() => setVisualizerMode('wave')}
                            >
                              Wave
                            </button>
                            <button
                              data-active={visualizerMode === 'radial'}
                              onClick={() => setVisualizerMode('radial')}
                            >
                              Radial
                            </button>
                            <button
                              data-active={visualizerMode === 'off'}
                              onClick={() => setVisualizerMode('off')}
                            >
                              Off
                            </button>
                          </div>
                        </div>
                      </div>
                    </section>

                    <section
                      id="settings-nowplaying"
                      className={`settings-cat${activeSettingsCat === 'nowplaying' ? ' active-cat' : ''}`}
                    >
                      <p className="eyebrow">Fullscreen View</p>
                      <div className="settings-section">
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title">Layout</div>
                            <div className="settings-row-desc">
                              Choose Standard side-by-side, Blended edge-to-edge art, or Cover only.
                            </div>
                          </div>
                          <div className="seg">
                            <button
                              data-active={fullscreenMode === 'normal'}
                              onClick={() => setFullscreenMode('normal')}
                            >
                              Standard
                            </button>
                            <button
                              data-active={fullscreenMode === 'blended'}
                              onClick={() => setFullscreenMode('blended')}
                            >
                              Blended
                            </button>
                            <button
                              data-active={fullscreenMode === 'cover'}
                              onClick={() => setFullscreenMode('cover')}
                            >
                              Cover only
                            </button>
                          </div>
                        </div>
                        <div
                          className="omus-collapse"
                          data-open={fullscreenMode === 'blended'}
                          aria-hidden={fullscreenMode !== 'blended'}
                        >
                          <div className="omus-collapse-inner">
                            <div className="settings-row">
                              <div className="settings-row-text">
                                <div className="settings-row-title">Track info badge</div>
                                <div className="settings-row-desc">
                                  Show the song title and artist badge at the top-left, bottom-left,
                                  or hide it in Blended mode.
                                </div>
                              </div>
                              <div className="seg">
                                <button
                                  data-active={fullscreenBlendedMetaPos === 'top'}
                                  onClick={() => setFullscreenBlendedMetaPos('top')}
                                >
                                  Top
                                </button>
                                <button
                                  data-active={fullscreenBlendedMetaPos === 'bottom'}
                                  onClick={() => setFullscreenBlendedMetaPos('bottom')}
                                >
                                  Bottom
                                </button>
                                <button
                                  data-active={fullscreenBlendedMetaPos === 'off'}
                                  onClick={() => setFullscreenBlendedMetaPos('off')}
                                >
                                  Off
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title">Fullscreen ambience</div>
                            <div className="settings-row-desc">
                              Use the ambient background behind Fullscreen View too (when ambience
                              is enabled below).
                            </div>
                          </div>
                          <button
                            className="switch-label"
                            onClick={() => setFullscreenAmbience((v) => !v)}
                          >
                            <span className="switch-track" data-active={fullscreenAmbience}>
                              <span className="switch-knob" />
                            </span>
                            {fullscreenAmbience ? 'On' : 'Off'}
                          </button>
                        </div>
                      </div>

                      <p className="eyebrow">Ambient background</p>
                      <div className="settings-section">
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title">Enable ambience</div>
                            <div className="settings-row-desc">
                              Softly tint the app background using colors from the current cover.
                            </div>
                          </div>
                          <button
                            className="switch-label"
                            onClick={() => setFluidBgEnabled((v) => !v)}
                          >
                            <span className="switch-track" data-active={fluidBgEnabled}>
                              <span className="switch-knob" />
                            </span>
                            {fluidBgEnabled ? 'On' : 'Off'}
                          </button>
                        </div>
                        <div
                          className="omus-collapse"
                          data-open={fluidBgEnabled}
                          aria-hidden={!fluidBgEnabled}
                        >
                          <div className="omus-collapse-inner">
                            <div className="settings-row">
                              <div className="settings-row-text">
                                <div className="settings-row-title">Style</div>
                                <div className="settings-row-desc">Change the ambience style.</div>
                              </div>
                              <div className="seg">
                                <button
                                  data-active={fluidBgMode === 'aurora'}
                                  onClick={() => setFluidBgMode('aurora')}
                                >
                                  Aurora
                                </button>
                                <button
                                  data-active={fluidBgMode === 'waves'}
                                  onClick={() => setFluidBgMode('waves')}
                                >
                                  Waves
                                </button>
                                <button
                                  data-active={fluidBgMode === 'prism'}
                                  onClick={() => setFluidBgMode('prism')}
                                >
                                  Prism
                                </button>
                                <button
                                  data-active={fluidBgMode === 'nebula'}
                                  onClick={() => setFluidBgMode('nebula')}
                                >
                                  Nebula
                                </button>
                              </div>
                            </div>
                            <div className="settings-row">
                              <div className="settings-row-text">
                                <div className="settings-row-title settings-row-title-row">
                                  Blur
                                  <span className="settings-val-badge">{fluidBgBlur}px</span>
                                </div>
                                <div className="settings-row-desc">Softness of the background.</div>
                              </div>
                              <NiceSlider
                                min={10}
                                max={48}
                                step={5}
                                value={fluidBgBlur}
                                defaultValue={35}
                                onChange={setFluidBgBlur}
                                style={{ width: 140 }}
                              />
                            </div>
                            <div className="settings-row">
                              <div className="settings-row-text">
                                <div className="settings-row-title settings-row-title-row">
                                  Intensity
                                  <span className="settings-val-badge">
                                    {Math.round(fluidBgOpacity * 100)}%
                                  </span>
                                </div>
                                <div className="settings-row-desc">
                                  How visible the ambient background glow appears.
                                </div>
                              </div>
                              <NiceSlider
                                min={0.05}
                                max={0.7}
                                step={0.05}
                                value={fluidBgOpacity}
                                defaultValue={0.45}
                                onChange={setFluidBgOpacity}
                                style={{ width: 140 }}
                              />
                            </div>
                            <div className="settings-row">
                              <div className="settings-row-text">
                                <div className="settings-row-title">Speed</div>
                                <div className="settings-row-desc">
                                  How fast the background moves.
                                </div>
                              </div>
                              <div className="seg">
                                <button
                                  data-active={fluidBgSpeed === 'calm'}
                                  onClick={() => setFluidBgSpeed('calm')}
                                >
                                  Calm
                                </button>
                                <button
                                  data-active={fluidBgSpeed === 'smooth'}
                                  onClick={() => setFluidBgSpeed('smooth')}
                                >
                                  Smooth
                                </button>
                                <button
                                  data-active={fluidBgSpeed === 'dynamic'}
                                  onClick={() => setFluidBgSpeed('dynamic')}
                                >
                                  Dynamic
                                </button>
                              </div>
                            </div>
                            <div className="settings-row">
                              <div className="settings-row-text">
                                <div className="settings-row-title settings-row-title-row">
                                  Saturation
                                  <span className="settings-val-badge">{fluidBgSaturation}%</span>
                                </div>
                                <div className="settings-row-desc">
                                  How vivid and colorful the ambient background looks.
                                </div>
                              </div>
                              <NiceSlider
                                min={100}
                                max={200}
                                step={10}
                                value={fluidBgSaturation}
                                defaultValue={155}
                                onChange={setFluidBgSaturation}
                                style={{ width: 140 }}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </section>

                    <section
                      id="settings-integrations"
                      className={`settings-cat${activeSettingsCat === 'integrations' ? ' active-cat' : ''}`}
                    >
                      <p className="eyebrow">Integrations</p>
                      <div className="settings-section">
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title">Discord</div>
                            <div className="settings-row-desc">
                              Show the current track on your Discord profile.
                            </div>
                          </div>
                          <button
                            className="switch-label"
                            onClick={() => setDiscordEnabled((v) => !v)}
                          >
                            <span className="switch-track" data-active={discordEnabled}>
                              <span className="switch-knob" />
                            </span>
                            {discordEnabled ? 'On' : 'Off'}
                          </button>
                        </div>
                        <div
                          className="omus-collapse"
                          data-open={discordEnabled}
                          aria-hidden={!discordEnabled}
                        >
                          <div className="omus-collapse-inner">
                            <div className="settings-row">
                              <div className="settings-row-text">
                                <div className="settings-row-desc">
                                  Needs the <strong>Discord</strong> desktop app to be running.
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title">Minimize to system tray</div>
                            <div className="settings-row-desc">
                              Keep playing in the background tray when closing the window.
                            </div>
                          </div>
                          <button
                            className="switch-label"
                            onClick={() => setMinimizeToTray((v) => !v)}
                          >
                            <span className="switch-track" data-active={minimizeToTray}>
                              <span className="switch-knob" />
                            </span>
                            {minimizeToTray ? 'On' : 'Off'}
                          </button>
                        </div>

                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title">Updates</div>
                            <div className="settings-row-desc">
                              omus checks for new versions at launch.
                              {updateStatus?.message && (
                                <span
                                  style={{
                                    display: 'block',
                                    marginTop: 4,
                                    color:
                                      updateStatus.stage === 'error'
                                        ? 'var(--danger)'
                                        : 'var(--accent)',
                                    fontWeight: 600
                                  }}
                                >
                                  {updateStatus.message}
                                </span>
                              )}
                            </div>
                          </div>
                          <button
                            className="btn btn-ghost"
                            disabled={
                              updateStatus?.stage === 'checking' ||
                              updateStatus?.stage === 'downloading'
                            }
                            onClick={() => window.api?.checkForUpdates?.()}
                            style={{ fontSize: 12, padding: '8px 14px' }}
                          >
                            {updateStatus?.stage === 'checking'
                              ? 'Checking…'
                              : updateStatus?.stage === 'downloading'
                                ? 'Downloading…'
                                : 'Check now'}
                          </button>
                        </div>
                      </div>
                    </section>

                    <section
                      id="settings-appearance"
                      className={`settings-cat${activeSettingsCat === 'appearance' ? ' active-cat' : ''}`}
                    >
                      <p className="eyebrow">Appearance</p>
                      <div className="settings-section">
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title">Search bar</div>
                            <div className="settings-row-desc">
                              Show search in the title bar (Ctrl + K).
                            </div>
                          </div>
                          <button
                            className="switch-label"
                            onClick={() => setGlobalSearchEnabled((v) => !v)}
                          >
                            <span className="switch-track" data-active={globalSearchEnabled}>
                              <span className="switch-knob" />
                            </span>
                          </button>
                        </div>
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div
                              className="settings-row-title"
                              style={{ display: 'flex', alignItems: 'center', gap: 8 }}
                            >
                              <span>3D tactile buttons</span>
                              <span className="settings-override-badge">Experimental</span>
                            </div>
                            <div className="settings-row-desc">
                              Give buttons across omus a raised physical edge that pushes down when
                              clicked.
                            </div>
                          </div>
                          <button
                            type="button"
                            className="switch-label"
                            onClick={() => setExperimental3dButtons((v) => !v)}
                          >
                            <span className="switch-track" data-active={experimental3dButtons}>
                              <span className="switch-knob" />
                            </span>
                          </button>
                        </div>
                      </div>
                      <div className="settings-section">
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 8,
                            marginBottom: 12
                          }}
                        >
                          <label className="lbl-caps" style={{ fontSize: 12, marginBottom: 0 }}>
                            Theme
                          </label>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <button
                              type="button"
                              className="btn btn-ghost"
                              style={{
                                fontSize: 12,
                                padding: '6px 12px',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 6
                              }}
                              onClick={async () => {
                                const res = await window.api?.importThemeOmth?.()
                                if (!res) return
                                if (res === 'invalid') {
                                  addToast('Invalid .omth theme file', undefined, 'error')
                                  return
                                }
                                installImportedTheme(res)
                              }}
                            >
                              <Upload size={13} /> Import Theme
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost"
                              style={{
                                fontSize: 12,
                                padding: '6px 12px',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 6
                              }}
                              onClick={() => {
                                setEditingTheme(null)
                                setThemeEditorOpen(true)
                              }}
                            >
                              <Plus size={13} /> New Theme
                            </button>
                          </div>
                        </div>
                        <div className="theme-grid">
                          {PRESET_THEMES.map((theme) => (
                            <button
                              key={theme.id}
                              className="theme-card"
                              onClick={() =>
                                setCurrentTheme({
                                  ...theme,
                                  customCss: currentTheme.customCss || ''
                                })
                              }
                              style={{
                                background: theme.cardBg,
                                borderColor:
                                  currentTheme.id === theme.id
                                    ? theme.accent
                                    : 'rgba(128,128,128,0.16)',
                                borderWidth: currentTheme.id === theme.id ? 2 : 1
                              }}
                            >
                              <div
                                style={{ fontSize: 13, fontWeight: 700, color: theme.textPrimary }}
                              >
                                {theme.name}
                              </div>
                              <div className="theme-dots">
                                <div className="theme-dot" style={{ background: theme.bg }} />
                                <div
                                  className="theme-dot"
                                  style={{ background: theme.sidebarBg }}
                                />
                                <div className="theme-dot" style={{ background: theme.accent }} />
                              </div>
                            </button>
                          ))}
                          {customThemes.map((theme) => (
                            <div key={theme.id} className="theme-card-wrap">
                              <button
                                className="theme-card"
                                onClick={() => setCurrentTheme(theme)}
                                style={{
                                  background: theme.cardBg,
                                  borderColor:
                                    currentTheme.id === theme.id
                                      ? theme.accent
                                      : 'rgba(128,128,128,0.16)',
                                  borderWidth: currentTheme.id === theme.id ? 2 : 1
                                }}
                              >
                                <div
                                  style={{
                                    fontSize: 13,
                                    fontWeight: 700,
                                    color: theme.textPrimary,
                                    paddingRight: 5,
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis'
                                  }}
                                  title={theme.name}
                                >
                                  {theme.name}
                                </div>
                                <div
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: 8,
                                    marginTop: 10
                                  }}
                                >
                                  <div className="theme-dots" style={{ marginTop: 0 }}>
                                    <div className="theme-dot" style={{ background: theme.bg }} />
                                    <div
                                      className="theme-dot"
                                      style={{ background: theme.sidebarBg }}
                                    />
                                    <div
                                      className="theme-dot"
                                      style={{ background: theme.accent }}
                                    />
                                  </div>
                                  <span
                                    style={{
                                      fontSize: 10.5,
                                      fontWeight: 600,
                                      color: theme.textSecondary,
                                      opacity: 0.8,
                                      whiteSpace: 'nowrap',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis'
                                    }}
                                  >
                                    {theme.author?.trim() ? `by ${theme.author.trim()}` : 'Custom'}
                                  </span>
                                </div>
                              </button>
                              <div className="theme-card-actions">
                                <button
                                  type="button"
                                  className="theme-card-act"
                                  title="Export .omth"
                                  onClick={async (e) => {
                                    e.stopPropagation()
                                    const res = await window.api?.exportThemeOmth?.(theme)
                                    if (res === true)
                                      addToast('Theme exported', `${theme.name}.omth`, 'success')
                                    else if (res === false)
                                      addToast('Export failed', undefined, 'error')
                                  }}
                                >
                                  <Download size={12} />
                                </button>
                                <button
                                  type="button"
                                  className="theme-card-act"
                                  title="Edit theme"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    setEditingTheme(theme)
                                    setThemeEditorOpen(true)
                                  }}
                                >
                                  <Pencil size={12} />
                                </button>
                                <button
                                  type="button"
                                  className="theme-card-act danger"
                                  title={
                                    confirmDeleteThemeId === theme.id
                                      ? 'Click again to permanently delete theme'
                                      : 'Delete theme'
                                  }
                                  style={
                                    confirmDeleteThemeId === theme.id
                                      ? {
                                          background: 'var(--danger)',
                                          color: '#fff',
                                          borderColor: 'var(--danger)'
                                        }
                                      : undefined
                                  }
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    if (confirmDeleteThemeId !== theme.id) {
                                      setConfirmDeleteThemeId(theme.id)
                                      return
                                    }
                                    setConfirmDeleteThemeId(null)
                                    setCustomThemes((prev) => prev.filter((t) => t.id !== theme.id))
                                    if (currentTheme.id === theme.id) {
                                      setCurrentTheme(PRESET_THEMES[0])
                                    }
                                  }}
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            </div>
                          ))}
                          <button
                            type="button"
                            className="theme-card-add"
                            onClick={() => {
                              setEditingTheme(null)
                              setThemeEditorOpen(true)
                            }}
                          >
                            <Plus size={18} />
                            <span style={{ fontSize: 12.5, fontWeight: 700 }}>Create Theme</span>
                          </button>
                        </div>
                      </div>
                      <div className="settings-section">
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 8,
                            flexWrap: 'wrap',
                            marginBottom: 4
                          }}
                        >
                          <label className="lbl-caps" style={{ fontSize: 12, marginBottom: 0 }}>
                            Accent Color
                          </label>
                          {isCustomTheme && (
                            <span className="settings-override-badge">
                              Overridden by custom theme
                            </span>
                          )}
                        </div>
                        <span
                          style={{
                            fontSize: 11,
                            color: 'var(--text-secondary)',
                            display: 'block',
                            marginBottom: 12
                          }}
                        >
                          {isCustomTheme
                            ? `Using "${currentTheme.name}" accent color.`
                            : "Match the playing track's cover art, keep your theme's default, or pick a custom color."}
                        </span>
                        <div className={isCustomTheme ? 'settings-disabled-block' : undefined}>
                          <div className="seg" style={{ maxWidth: 420 }}>
                            {(
                              [
                                { id: 'auto', label: 'Auto (Cover)' },
                                { id: 'theme', label: 'Theme Default' },
                                { id: 'custom', label: 'Custom' }
                              ] as const
                            ).map((opt) => (
                              <button
                                key={opt.id}
                                disabled={isCustomTheme}
                                data-active={
                                  isCustomTheme ? opt.id === 'theme' : accentMode === opt.id
                                }
                                onClick={() => setAccentMode(opt.id)}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                          {!isCustomTheme && accentMode === 'custom' && (
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                flexWrap: 'wrap',
                                gap: 10,
                                marginTop: 14
                              }}
                            >
                              {[
                                '#ffffff',
                                '#a78bfa',
                                '#38bdf8',
                                '#34d399',
                                '#fb7185',
                                '#fbbf24',
                                '#fb923c'
                              ].map((hex) => (
                                <button
                                  key={hex}
                                  type="button"
                                  title={hex}
                                  onClick={() => setCustomAccentColor(hex)}
                                  style={{
                                    width: 26,
                                    height: 26,
                                    borderRadius: '50%',
                                    background: hex,
                                    border:
                                      customAccentColor.toLowerCase() === hex
                                        ? '2px solid var(--text-primary)'
                                        : '1px solid rgba(255,255,255,0.22)',
                                    boxShadow:
                                      customAccentColor.toLowerCase() === hex
                                        ? '0 0 0 2px var(--bg)'
                                        : 'none',
                                    cursor: 'pointer',
                                    padding: 0
                                  }}
                                />
                              ))}
                              <label
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 8,
                                  padding: '4px 10px',
                                  borderRadius: 999,
                                  background: 'var(--glass-bg)',
                                  border: '1px solid var(--hairline)',
                                  fontSize: 12,
                                  fontWeight: 600,
                                  cursor: 'pointer'
                                }}
                              >
                                <input
                                  type="color"
                                  value={customAccentColor}
                                  onChange={(e) => setCustomAccentColor(e.target.value)}
                                  style={{
                                    width: 18,
                                    height: 18,
                                    border: 'none',
                                    padding: 0,
                                    background: 'transparent',
                                    cursor: 'pointer'
                                  }}
                                />
                                <span>{customAccentColor.toUpperCase()}</span>
                              </label>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="settings-section">
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: 12
                          }}
                        >
                          <label className="lbl-caps" style={{ fontSize: 12, marginBottom: 0 }}>
                            Animations
                          </label>
                          <button
                            className="switch-label"
                            onClick={() => setAnimId(animOff ? 'modern' : 'off')}
                          >
                            <span className="switch-track" data-active={!animOff}>
                              <span className="switch-knob" />
                            </span>
                            {animOff ? 'Off' : 'On'}
                          </button>
                        </div>
                        <div className={`anim-grid${animOff ? ' settings-disabled-block' : ''}`}>
                          {PRESET_ANIMATIONS.filter((a) => a.id !== 'off').map((anim) => (
                            <button
                              key={anim.id}
                              className="opt-card"
                              data-active={currentAnim.id === anim.id}
                              onClick={() => setAnimId(anim.id)}
                            >
                              <div style={{ fontSize: 13, fontWeight: 700 }}>{anim.name}</div>
                              <div style={{ fontSize: 10, marginTop: 4, opacity: 0.75 }}>
                                {anim.tagline}
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="settings-section">
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 8,
                            marginBottom: 12
                          }}
                        >
                          <div>
                            <label className="lbl-caps" style={{ fontSize: 12, marginBottom: 2 }}>
                              Launch animation
                            </label>
                            <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                              Plays smoothly when opening omus.
                            </div>
                          </div>
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs"
                            disabled={launchAnim === 'off'}
                            title={
                              launchAnim === 'off'
                                ? 'Select a launch animation style below to preview'
                                : 'Preview launch animation'
                            }
                            onClick={() => {
                              setLaunchSplashKey((k) => k + 1)
                              setShowLaunchSplash(true)
                            }}
                          >
                            <Play size={12} /> Preview
                          </button>
                        </div>
                        <div className={`anim-grid${animOff ? ' settings-disabled-block' : ''}`}>
                          {LAUNCH_ANIM_OPTIONS.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              className="opt-card"
                              data-active={launchAnim === opt.id}
                              onClick={() => setLaunchAnim(opt.id)}
                            >
                              <div style={{ fontSize: 13, fontWeight: 700 }}>{opt.name}</div>
                              <div style={{ fontSize: 10, marginTop: 4, opacity: 0.75 }}>
                                {opt.tagline}
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="settings-section">
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title">Tooltip shortcuts</div>
                            <div className="settings-row-desc">
                              Show keyboard shortcut badges inside tooltips
                            </div>
                          </div>
                          <button
                            type="button"
                            className="switch-label"
                            onClick={() => setShowTooltipShortcuts((v) => !v)}
                            aria-label="Toggle tooltip shortcuts"
                          >
                            <span className="switch-track" data-active={showTooltipShortcuts}>
                              <span className="switch-knob" />
                            </span>
                          </button>
                        </div>
                      </div>
                      <div className="settings-section">
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title">Textbox typing effects</div>
                            <div className="settings-row-desc">
                              Animate typed, deleted, and cleared characters in textboxes
                            </div>
                          </div>
                          <button
                            type="button"
                            className="switch-label"
                            onClick={() => setNiceTyping((v) => !v)}
                            aria-label="Toggle textbox typing effects"
                          >
                            <span className="switch-track" data-active={niceTyping}>
                              <span className="switch-knob" />
                            </span>
                          </button>
                        </div>
                        {niceTyping && (
                          <div className="settings-row" style={{ marginTop: 12 }}>
                            <div className="settings-row-text">
                              <div className="settings-row-title">Typing effect intensity</div>
                              <div className="settings-row-desc">
                                How pronounced the character pop and fall animations look
                              </div>
                            </div>
                            <div className="seg">
                              {(['subtle', 'normal', 'playful'] as const).map((level) => (
                                <button
                                  key={level}
                                  type="button"
                                  data-active={niceTypingIntensity === level}
                                  onClick={() => setNiceTypingIntensity(level)}
                                >
                                  {level === 'subtle'
                                    ? 'Subtle'
                                    : level === 'normal'
                                      ? 'Normal'
                                      : 'Playful'}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                      <div className="settings-section">
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title">Cascade openings</div>
                            <div className="settings-row-desc">
                              Stagger views, sections, modals, and cards with a subtle entrance
                              offset
                            </div>
                          </div>
                          <button
                            type="button"
                            className="switch-label"
                            onClick={() => setCascadeOpenings((v) => !v)}
                            aria-label="Toggle cascade openings"
                          >
                            <span className="switch-track" data-active={cascadeOpenings}>
                              <span className="switch-knob" />
                            </span>
                          </button>
                        </div>
                      </div>
                      <div className="settings-section">
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 8,
                            marginBottom: 12
                          }}
                        >
                          <div>
                            <label className="lbl-caps" style={{ fontSize: 12, marginBottom: 2 }}>
                              Tab switching animation
                            </label>
                            <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                              Transition when switching between workspace tabs.
                            </div>
                          </div>
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs"
                            disabled={tabAnim === 'off'}
                            title={
                              tabAnim === 'off'
                                ? 'Select a tab transition style below to preview'
                                : 'Preview tab animation'
                            }
                            onClick={() => {
                              setTabSwitchDir((d) => (d === 'right' ? 'left' : 'right'))
                              setTabAnimKey((k) => k + 1)
                            }}
                          >
                            <Play size={12} /> Preview
                          </button>
                        </div>
                        <div className={`anim-grid${animOff ? ' settings-disabled-block' : ''}`}>
                          {TAB_ANIM_OPTIONS.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              className="opt-card"
                              data-active={tabAnim === opt.id}
                              onClick={() => setTabAnim(opt.id)}
                            >
                              <div style={{ fontSize: 13, fontWeight: 700 }}>{opt.name}</div>
                              <div style={{ fontSize: 10, marginTop: 4, opacity: 0.75 }}>
                                {opt.tagline}
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="settings-section">
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 8,
                            flexWrap: 'wrap',
                            marginBottom: isCustomThemeFont ? 4 : 12
                          }}
                        >
                          <label className="lbl-caps" style={{ fontSize: 12, marginBottom: 0 }}>
                            Font
                          </label>
                          {isCustomThemeFont && (
                            <span className="settings-override-badge">
                              Overridden by custom theme
                            </span>
                          )}
                        </div>
                        {isCustomThemeFont && (
                          <span
                            style={{
                              fontSize: 11,
                              color: 'var(--text-secondary)',
                              display: 'block',
                              marginBottom: 12
                            }}
                          >
                            Using &quot;{currentTheme.fontName}&quot; from &quot;{currentTheme.name}
                            &quot;.
                          </span>
                        )}
                        <div
                          className={`font-grid${isCustomThemeFont ? ' settings-disabled-block' : ''}`}
                        >
                          {PRESET_FONTS.map((font) => (
                            <button
                              key={font.name}
                              disabled={isCustomThemeFont}
                              className="opt-card"
                              data-active={effectiveFontName === font.name}
                              onClick={() => setCurrentFont(font.name)}
                              style={{
                                fontFamily: `"${font.family}", sans-serif`,
                                fontSize: 13,
                                fontWeight: 600
                              }}
                            >
                              {font.name}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="settings-section">
                        <label className="lbl-caps" style={{ fontSize: 12, marginBottom: 4 }}>
                          Zoom
                        </label>
                        <span
                          style={{
                            fontSize: 11,
                            color: 'var(--text-secondary)',
                            display: 'block',
                            marginBottom: 12
                          }}
                        >
                          Resize the whole interface. Hold <b>Ctrl</b> and scroll anywhere for quick
                          zoom.
                        </span>
                        <div className="settings-row" style={{ paddingTop: 0 }}>
                          <div className="settings-row-text">
                            <div className="settings-row-title">Interface zoom</div>
                            <div className="settings-row-desc">70% – 160%</div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <button
                              className="btn-plain"
                              title="Zoom out"
                              style={{
                                width: 30,
                                height: 30,
                                borderRadius: 15,
                                fontSize: 18,
                                lineHeight: 1
                              }}
                              onClick={() => changeUiScale(-0.05)}
                            >
                              −
                            </button>
                            <span
                              style={{
                                minWidth: 48,
                                fontWeight: 800,
                                textAlign: 'center',
                                fontSize: 13
                              }}
                            >
                              {Math.round((zoomDraft ?? uiScale) * 100)}%
                            </span>
                            <button
                              className="btn-plain"
                              title="Zoom in"
                              style={{
                                width: 30,
                                height: 30,
                                borderRadius: 15,
                                fontSize: 18,
                                lineHeight: 1
                              }}
                              onClick={() => changeUiScale(0.05)}
                            >
                              +
                            </button>
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <div
                            onPointerUp={commitZoomDraft}
                            onPointerCancel={commitZoomDraft}
                            onLostPointerCapture={commitZoomDraft}
                            onAuxClick={(e) => {
                              if (e.button === 1) {
                                zoomDraftRef.current = null
                                setZoomDraft(null)
                                setUiScale(1)
                              }
                            }}
                          >
                            <NiceSlider
                              min={0.7}
                              max={1.6}
                              step={0.01}
                              className="sp-vol-slider"
                              style={{ width: 160 }}
                              value={zoomDraft ?? uiScale}
                              defaultValue={1}
                              formatValue={(v) => `${Math.round(v * 100)}%`}
                              onChange={(v) => {
                                const next = clampUiScale(v)
                                zoomDraftRef.current = next
                                setZoomDraft(next)
                              }}
                            />
                          </div>
                          <div style={{ display: 'flex', gap: 6 }}>
                            {[0.8, 1, 1.25, 1.5].map((preset) => (
                              <button
                                key={preset}
                                className="opt-card"
                                data-active={Math.abs(uiScale - preset) < 0.011}
                                onClick={() => setUiScale(preset)}
                                style={{ fontSize: 11, padding: '6px 10px' }}
                              >
                                {Math.round(preset * 100)}%
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                      <div className="settings-section">
                        <div className="settings-row" style={{ marginBottom: 12 }}>
                          <div className="settings-row-text">
                            <div className="settings-row-title settings-row-title-row">
                              Panel spacing
                              <span className="settings-val-badge">{frameGap}px</span>
                            </div>
                            <div className="settings-row-desc">
                              Gap between the sidebar, main area, and right panel.
                            </div>
                          </div>
                        </div>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 12,
                            flexWrap: 'wrap'
                          }}
                        >
                          <NiceSlider
                            min={0}
                            max={20}
                            step={1}
                            style={{ width: 160 }}
                            value={frameGap}
                            defaultValue={8}
                            formatValue={(v) => `${v}px`}
                            onChange={(v) => setFrameGap(clampFrameGap(v))}
                          />
                          <div style={{ display: 'flex', gap: 6 }}>
                            {[
                              { label: 'None', val: 0 },
                              { label: 'Tight', val: 4 },
                              { label: 'Default', val: 8 },
                              { label: 'Airy', val: 10 }
                            ].map((preset) => (
                              <button
                                key={preset.val}
                                className="opt-card"
                                data-active={frameGap === preset.val}
                                onClick={() => setFrameGap(preset.val)}
                                style={{ fontSize: 11, padding: '6px 10px' }}
                              >
                                {preset.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                      <div className="settings-section">
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title">Restore opened tabs on launch</div>
                            <div className="settings-row-desc">
                              Reopen your workspace tabs and active tab when starting omus.
                            </div>
                          </div>
                          <button
                            type="button"
                            className="switch-label"
                            onClick={() => setRestoreTabs((v) => !v)}
                          >
                            <span className="switch-track" data-active={restoreTabs}>
                              <span className="switch-knob" />
                            </span>
                          </button>
                        </div>
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title">
                              Show playlists in expanded sidebar
                            </div>
                            <div className="settings-row-desc">
                              Display quick playlist shortcuts when the left sidebar is widened.
                            </div>
                          </div>
                          <button
                            type="button"
                            className="switch-label"
                            onClick={() => setShowSidebarPlaylists((v) => !v)}
                          >
                            <span className="switch-track" data-active={showSidebarPlaylists}>
                              <span className="switch-knob" />
                            </span>
                          </button>
                        </div>
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title">Compact track rows</div>
                            <div className="settings-row-desc">
                              Use tighter spacing across Home, playlists, and track lists to fit
                              more songs on screen.
                            </div>
                          </div>
                          <button
                            type="button"
                            className="switch-label"
                            onClick={() => setCompactTrackRows((v) => !v)}
                          >
                            <span className="switch-track" data-active={compactTrackRows}>
                              <span className="switch-knob" />
                            </span>
                          </button>
                        </div>
                        <div
                          className="settings-row"
                          style={{ flexDirection: 'column', alignItems: 'stretch', gap: 12 }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 12
                            }}
                          >
                            <div className="settings-row-text">
                              <div className="settings-row-title">Sidebar navigation order</div>
                              <div className="settings-row-desc">
                                Reorder or hide items in the left navigation rail.
                              </div>
                            </div>
                            <button
                              type="button"
                              className="btn btn-ghost"
                              style={{ padding: '6px 12px', fontSize: 12 }}
                              onClick={() => {
                                setSidebarOrder([...DEFAULT_SIDEBAR_ORDER])
                                setSidebarHidden([...DEFAULT_SIDEBAR_HIDDEN])
                              }}
                            >
                              Reset sidebar
                            </button>
                          </div>
                          <div className="sidebar-order-list">
                            {sidebarOrder.map((id, idx) => {
                              const labelMap: Record<string, string> = {
                                home: 'Home',
                                library: 'Library',
                                playlists: 'Playlists',
                                lyrics: 'Lyrics',
                                liked: 'Liked',
                                albums: 'Albums',
                                discover: 'Discover',
                                queue: 'Queue',
                                settings: 'Settings'
                              }
                              const isHidden = sidebarHidden.includes(id)
                              const isProtected = id === 'home'
                              return (
                                <div key={id} className="sidebar-order-item" data-hidden={isHidden}>
                                  <span className="sidebar-order-label">{labelMap[id] ?? id}</span>
                                  <div className="sidebar-order-actions">
                                    <button
                                      type="button"
                                      className="icon-btn xs"
                                      disabled={idx === 0}
                                      title="Move up"
                                      onClick={() =>
                                        setSidebarOrder((prev) => {
                                          if (idx <= 0) return prev
                                          const next = [...prev]
                                          ;[next[idx - 1], next[idx]] = [next[idx], next[idx - 1]]
                                          return next
                                        })
                                      }
                                    >
                                      <ChevronUp size={14} />
                                    </button>
                                    <button
                                      type="button"
                                      className="icon-btn xs"
                                      disabled={idx === sidebarOrder.length - 1}
                                      title="Move down"
                                      onClick={() =>
                                        setSidebarOrder((prev) => {
                                          if (idx >= prev.length - 1) return prev
                                          const next = [...prev]
                                          ;[next[idx], next[idx + 1]] = [next[idx + 1], next[idx]]
                                          return next
                                        })
                                      }
                                    >
                                      <ChevronDown size={14} />
                                    </button>
                                    {isProtected ? (
                                      <span
                                        style={{
                                          fontSize: 11,
                                          color: 'var(--text-secondary)',
                                          minWidth: 54,
                                          textAlign: 'center'
                                        }}
                                        title="Home is always visible"
                                      >
                                        Pinned
                                      </span>
                                    ) : (
                                      <button
                                        type="button"
                                        className="btn btn-ghost"
                                        style={{
                                          padding: '4px 10px',
                                          fontSize: 11.5,
                                          minWidth: 54
                                        }}
                                        onClick={() =>
                                          setSidebarHidden((prev) =>
                                            prev.includes(id)
                                              ? prev.filter((x) => x !== id)
                                              : [...prev, id]
                                          )
                                        }
                                      >
                                        {isHidden ? 'Show' : 'Hide'}
                                      </button>
                                    )}
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      </div>
                    </section>

                    <section
                      id="settings-playback"
                      className={`settings-cat${activeSettingsCat === 'playback' ? ' active-cat' : ''}`}
                    >
                      <p className="eyebrow">Playback</p>
                      <div className="settings-section">
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title">Shuffle</div>
                            <div className="settings-row-desc">Play in random order.</div>
                          </div>
                          <button className="switch-label" onClick={() => setShuffleOn((v) => !v)}>
                            <span className="switch-track" data-active={shuffleOn}>
                              <span className="switch-knob" />
                            </span>
                          </button>
                        </div>
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title">Repeat</div>
                            <div className="settings-row-desc">Off, all, or one track.</div>
                          </div>
                          <div className="seg">
                            <button
                              data-active={repeatMode === 'off'}
                              onClick={() => setRepeatMode('off')}
                              title="Repeat off"
                            >
                              Off
                            </button>
                            <button
                              data-active={repeatMode === 'all'}
                              onClick={() => setRepeatMode('all')}
                              title="Repeat all songs"
                            >
                              <Repeat size={13} /> All
                            </button>
                            <button
                              data-active={repeatMode === 'one'}
                              onClick={() => setRepeatMode('one')}
                              title="Repeat current song"
                            >
                              <Repeat1 size={13} /> One
                            </button>
                          </div>
                        </div>
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title">Resume on launch</div>
                            <div className="settings-row-desc">
                              Reload the last track and position on start.
                            </div>
                          </div>
                          <button
                            className="switch-label"
                            onClick={() => setResumePlayback((v) => !v)}
                          >
                            <span className="switch-track" data-active={resumePlayback}>
                              <span className="switch-knob" />
                            </span>
                          </button>
                        </div>
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title">Gapless playback</div>
                            <div className="settings-row-desc">
                              Removes the brief pause between back-to-back tracks — ideal for live
                              albums and mixes.
                            </div>
                          </div>
                          <button
                            className="switch-label"
                            onClick={() => setGaplessEnabled((v) => !v)}
                          >
                            <span className="switch-track" data-active={gaplessEnabled}>
                              <span className="switch-knob" />
                            </span>
                          </button>
                        </div>
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title">Auto-Continue radio</div>
                            <div className="settings-row-desc">
                              Queue similar tracks from your library when the queue ends.
                            </div>
                          </div>
                          <button
                            className="switch-label"
                            onClick={() => setAutoContinue((v) => !v)}
                          >
                            <span className="switch-track" data-active={autoContinue}>
                              <span className="switch-knob" />
                            </span>
                          </button>
                        </div>
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title">Crossfade</div>
                            <div className="settings-row-desc">
                              Fade the end of a track into the next.
                            </div>
                          </div>
                          <button
                            className="switch-label"
                            onClick={() => setSongTransitionEnabled((v) => !v)}
                          >
                            <span className="switch-track" data-active={songTransitionEnabled}>
                              <span className="switch-knob" />
                            </span>
                          </button>
                        </div>
                        <div
                          className="omus-collapse"
                          data-open={songTransitionEnabled}
                          aria-hidden={!songTransitionEnabled}
                        >
                          <div className="omus-collapse-inner">
                            <div className="settings-row">
                              <div className="settings-row-text">
                                <div className="settings-row-title settings-row-title-row">
                                  Crossfade length
                                  <span className="settings-val-badge">
                                    {songTransitionDuration}s
                                  </span>
                                </div>
                                <div className="settings-row-desc">
                                  How long the fade between songs lasts.
                                </div>
                              </div>
                              <div className="seg">
                                {[1, 2, 3, 4, 5].map((d) => (
                                  <button
                                    key={d}
                                    data-active={songTransitionDuration === d}
                                    onClick={() => setSongTransitionDuration(d)}
                                  >
                                    {d}s
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title settings-row-title-row">
                              Speed
                              <span className="settings-val-badge">
                                {Number(playbackRateDisplay.toFixed(2))}×
                              </span>
                            </div>
                            <div className="settings-row-desc">Playback speed multiplier.</div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <NiceSlider
                              variant="blocky"
                              min={0.5}
                              max={2.0}
                              step={0.05}
                              defaultValue={1}
                              snapPoints={[0.5, 0.75, 1.0, 1.25, 1.5, 2.0]}
                              snapThreshold={0.04}
                              ticks={6}
                              value={playbackRateDisplay}
                              onChange={(r) => {
                                setPlaybackRateDisplay(r)
                                handlePlaybackRateChange(r)
                              }}
                              formatValue={(v) => `${Number(v.toFixed(2))}×`}
                              ariaLabel="Playback speed"
                            />
                          </div>
                        </div>
                      </div>
                    </section>

                    <section
                      id="settings-library"
                      className={`settings-cat${activeSettingsCat === 'library' ? ' active-cat' : ''}`}
                    >
                      <p className="eyebrow">Library</p>
                      <div className="settings-section">
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title">Default view</div>
                            <div className="settings-row-desc">How the library opens.</div>
                          </div>
                          <div className="seg">
                            <button
                              data-active={libraryLayout === 'table'}
                              onClick={() => setLibraryLayout('table')}
                            >
                              <LayoutList size={13} /> List
                            </button>
                            <button
                              data-active={libraryLayout === 'grid'}
                              onClick={() => setLibraryLayout('grid')}
                            >
                              <LayoutGrid size={13} /> Grid
                            </button>
                            <button
                              data-active={libraryLayout === 'group'}
                              onClick={() => setLibraryLayout('group')}
                            >
                              <Rows3 size={13} /> Albums
                            </button>
                          </div>
                        </div>
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title">Library table density</div>
                            <div className="settings-row-desc">
                              Choose row spacing for the Library table view.
                            </div>
                          </div>
                          <div className="seg">
                            <button
                              data-active={libraryDensity === 'comfortable'}
                              onClick={() => setLibraryDensity('comfortable')}
                              title="Comfortable spacing"
                            >
                              <Rows2 size={13} /> Comfortable
                            </button>
                            <button
                              data-active={libraryDensity === 'compact'}
                              onClick={() => setLibraryDensity('compact')}
                              title="Compact spacing"
                            >
                              <Rows3 size={13} /> Compact
                            </button>
                          </div>
                        </div>
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title">Confirm deletions</div>
                            <div className="settings-row-desc">
                              Ask before removing tracks or playlists.
                            </div>
                          </div>
                          <button
                            className="switch-label"
                            onClick={() => setConfirmBeforeDelete((v) => !v)}
                          >
                            <span className="switch-track" data-active={confirmBeforeDelete}>
                              <span className="switch-knob" />
                            </span>
                          </button>
                        </div>
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title">Music folders</div>
                            <div className="settings-row-desc">
                              Automatically import new songs from these folders on launch.
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                            {watchedFolders.length > 0 && (
                              <button
                                className="btn btn-secondary btn-sm"
                                disabled={isSyncingFolders}
                                onClick={() => void handleSyncWatchedFolders()}
                              >
                                <RefreshCw
                                  size={13}
                                  style={
                                    isSyncingFolders
                                      ? { animation: 'spin 1s linear infinite' }
                                      : undefined
                                  }
                                />
                                {isSyncingFolders ? 'Syncing…' : 'Sync now'}
                              </button>
                            )}
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={() => void handleAddWatchedFolder()}
                            >
                              <FolderPlus size={13} />
                              Add folder
                            </button>
                          </div>
                        </div>
                        {watchedFolders.length > 0 ? (
                          <div className="watched-folder-list">
                            {watchedFolders.map((folder) => (
                              <div key={folder} className="watched-folder-item">
                                <span className="watched-folder-path" title={folder}>
                                  {folder}
                                </span>
                                <button
                                  type="button"
                                  className="icon-btn xs"
                                  title="Stop watching folder"
                                  aria-label="Remove watched folder"
                                  onClick={() => handleRemoveWatchedFolder(folder)}
                                >
                                  <X size={13} />
                                </button>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="watched-folder-empty">
                            No folders watched yet — add your Music folder to auto-import new
                            tracks.
                          </div>
                        )}
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title">Refresh metadata &amp; covers</div>
                            <div className="settings-row-desc">
                              Find missing lyrics, square album covers, or artist and album tags.
                            </div>
                          </div>
                          <button
                            className="btn btn-secondary btn-sm"
                            disabled={library.length === 0}
                            title={
                              library.length === 0
                                ? 'Add songs to your library first'
                                : 'Fetch missing covers, lyrics, and song details'
                            }
                            onClick={() => setIsLibraryRefreshOpen(true)}
                          >
                            <Sparkles size={13} />
                            Refresh songs
                          </button>
                        </div>
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title">Missing files</div>
                            <div className="settings-row-desc">
                              Remove tracks whose audio files were moved or deleted from disk.
                            </div>
                          </div>
                          <button
                            className="btn btn-secondary btn-sm"
                            disabled={isPruningLibrary || library.length === 0}
                            title={
                              library.length === 0
                                ? 'Add songs to your library first'
                                : 'Scan for missing audio files'
                            }
                            onClick={() => void handlePruneMissingTracks()}
                          >
                            {isPruningLibrary ? 'Scanning…' : 'Clean up'}
                          </button>
                        </div>
                      </div>
                    </section>

                    <section
                      id="settings-shortcuts"
                      className={`settings-cat${activeSettingsCat === 'shortcuts' ? ' active-cat' : ''}`}
                    >
                      <p className="eyebrow">Shortcuts</p>
                      <div className="settings-section">
                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: '1fr 1fr',
                            gap: 10,
                            fontSize: 12
                          }}
                        >
                          {[
                            ['Space', 'Play / pause'],
                            ['L', 'Lyrics'],
                            ['← / →', 'Seek ±5s'],
                            ['J / K', 'Seek -10s / +10s'],
                            ['H', 'Like current track'],
                            ['Shift + ← / →', 'Previous / next'],
                            ['Q', 'Queue'],
                            ['M', 'Mute'],
                            ['F', 'Fullscreen'],
                            ['E', 'Equalizer'],
                            ['S', 'Settings'],
                            ['Esc', 'Close overlay'],
                            ['Ctrl + Scroll', 'Zoom'],
                            ['Ctrl + K', 'Search'],
                            ['Double / Middle click', 'Reset slider']
                          ].map(([key, label]) => (
                            <div key={key}>
                              <kbd
                                style={{
                                  background: 'color-mix(in srgb, var(--card-bg) 87%, transparent)',
                                  padding: '2px 7px',
                                  borderRadius: 4,
                                  border: '1px solid rgba(128,128,128,0.3)',
                                  fontFamily: 'ui-monospace, monospace'
                                }}
                              >
                                {key}
                              </kbd>{' '}
                              {label}
                            </div>
                          ))}
                        </div>
                      </div>
                    </section>

                    <section
                      id="settings-advanced"
                      className={`settings-cat${activeSettingsCat === 'advanced' ? ' active-cat' : ''}`}
                    >
                      <p className="eyebrow">Advanced</p>
                      <div className="settings-section">
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title">Anonymous usage analytics</div>
                            <div className="settings-row-desc">
                              Helps improve omus with completely anonymous, only basic app usage
                              data. No IP address, no music library, and no personal data is ever
                              shared.
                            </div>
                          </div>
                          <button
                            className="switch-label"
                            aria-label="Toggle anonymous usage analytics"
                            onClick={() =>
                              setAnalyticsEnabled((prev) => {
                                const next = !prev
                                window.api?.setAnalyticsEnabled?.(next)
                                return next
                              })
                            }
                          >
                            <span className="switch-track" data-active={analyticsEnabled}>
                              <span className="switch-knob" />
                            </span>
                          </button>
                        </div>
                      </div>
                      <div className="settings-section">
                        <label className="lbl-caps" style={{ fontSize: 12, marginBottom: 4 }}>
                          Backup &amp; Share Settings (.ocfg)
                        </label>
                        <span
                          style={{
                            fontSize: 11,
                            color: 'var(--text-secondary)',
                            display: 'block',
                            marginBottom: 12
                          }}
                        >
                          Save your theme, equalizer, layout, and preferences into a single .ocfg
                          file to back up or share.
                        </span>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          <button
                            className="btn btn-ghost"
                            onClick={handleExportConfig}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
                          >
                            <Download size={14} /> Export settings
                          </button>
                          <button
                            className="btn btn-ghost"
                            onClick={handleImportConfig}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
                          >
                            <Upload size={14} /> Import settings
                          </button>
                        </div>
                      </div>
                      <div className="settings-section">
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 8,
                            marginBottom: 4
                          }}
                        >
                          <label className="lbl-caps" style={{ fontSize: 12, marginBottom: 0 }}>
                            Custom CSS
                          </label>
                          {customCssInput.trim() && (
                            <button
                              type="button"
                              className="btn-plain btn-xs"
                              onClick={() => {
                                setCustomCssInput('')
                                setCurrentTheme((prev) => ({ ...prev, customCss: '' }))
                              }}
                            >
                              Clear CSS
                            </button>
                          )}
                        </div>
                        <span
                          style={{
                            fontSize: 11,
                            color: 'var(--text-secondary)',
                            display: 'block',
                            marginBottom: 12
                          }}
                        >
                          For advanced users — add your own CSS rules. Clear this box anytime if a
                          rule breaks the layout.
                        </span>
                        <textarea
                          className="field"
                          style={{
                            height: 84,
                            fontFamily: 'ui-monospace, monospace',
                            fontSize: 12
                          }}
                          value={customCssInput}
                          onChange={(e) => {
                            setCustomCssInput(e.target.value)
                            setCurrentTheme((prev) => ({ ...prev, customCss: e.target.value }))
                          }}
                          placeholder="/* Add custom styles here */&#10;.cssname { border-top: 1px solid var(--accent); }"
                        />
                      </div>

                      <div className="settings-section">
                        <div className="settings-row">
                          <div className="settings-row-text">
                            <div className="settings-row-title">Reset all settings</div>
                            <div className="settings-row-desc">
                              Restore appearance, audio, and playback preferences to defaults. Your
                              library and listening history are kept.
                            </div>
                          </div>
                          <button
                            type="button"
                            className={
                              confirmResetSettings ? 'btn btn-danger btn-sm' : 'btn btn-ghost'
                            }
                            onClick={() => {
                              if (!confirmResetSettings) {
                                setConfirmResetSettings(true)
                                return
                              }
                              setConfirmResetSettings(false)
                              handleResetSettings()
                            }}
                          >
                            <RotateCcw size={14} />{' '}
                            {confirmResetSettings ? 'Click again to confirm' : 'Reset to defaults'}
                          </button>
                        </div>
                        <span
                          style={{
                            display: 'block',
                            marginTop: 14,
                            fontSize: 11,
                            color: 'var(--text-secondary)'
                          }}
                        >
                          {appVersion ? `omus v${appVersion}` : ''}
                        </span>
                      </div>
                    </section>
                  </div>
                </div>
              )}
            </div>
          </main>

          <div
            className={`dock-shell${dockResizing ? ' dock-resizing' : ''}`}
            data-open={dockOpen}
            style={{ width: dockWidth }}
            aria-hidden={!dockOpen}
          >
            <DockPanel
              panel={dockPanel}
              width={dockWidth}
              isResizing={dockResizing}
              onResizeStart={handleDockResizeStart}
              onChangePanel={setDockPanel}
              onClose={handleDockClose}
              onPopOutToTab={handleDockPopOut}
              currentTrack={currentTrack}
              isPlaying={isPlaying}
              queue={queue}
              currentIndex={currentIndex}
              likedTracks={homeLikedTracks}
              isCurrentLiked={Boolean(currentTrack && likedTrackIds.includes(currentTrack.id))}
              albumColor={artAccent}
              visualizerMode={visualizerMode}
              analyserNode={analyserNode}
              parsedLyrics={parsedLyrics}
              activeLyricIndex={activeLyricIndex}
              activeWordState={activeWordState}
              isSyncedLyrics={isSyncedLyrics}
              isFetchingLyrics={isFetchingCurrentLyrics}
              showLyricsPreview={showLyricsPreview && !(view === 'lyrics' && !selectedArtist)}
              lyricSettings={lyricSettings}
              onTogglePlay={handleTogglePlayCb}
              onToggleLike={toggleLikeTrack}
              onLoadQueueIndex={handleDockLoadQueueIndex}
              onRemoveFromQueue={handleRemoveFromQueue}
              onReorderQueue={handleReorderQueue}
              onShuffleQueue={handleShuffleQueue}
              onShuffleLibrary={library.length > 0 ? handleShuffleLibrary : undefined}
              onClearQueue={handleClearQueue}
              onSeek={handleSeekCb}
              onFetchLyrics={handleFetchCurrentLyrics}
              onOpenEQ={handleOpenEq}
              onOpenSleepTimer={handleOpenSleepTimer}
              onOpenFullscreen={toggleFullscreen}
              onOpenLyricsPage={toggleLyricsView}
              onOpenArtist={openArtistPage}
              onOpenAlbum={openAlbumPage}
              onTrackContextMenu={handleDockTrackContextMenu}
            />
          </div>
        </div>
      </div>

      {/* GLOBAL DOWNLOAD QUEUE (toggled from bottom-bar Downloads icon) */}
      {hasDownloadActivity && dlQueueOpen && !isFullscreenCover && (
        <div className="dl-queue-widget">
          <div className="dl-queue-head">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Download size={13} style={{ color: 'var(--accent)' }} />
              Downloads
              <span className="dl-queue-count">
                {activeDownloadCount > 0
                  ? activeDownloadCount
                  : Math.max(1, (playlistImportJob?.total ?? 0) - (playlistImportJob?.done ?? 0))}
              </span>
            </span>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <button
                type="button"
                className="btn-plain btn-xs"
                onClick={handleCancelAllDownloads}
                title="Cancel all active downloads"
              >
                Cancel all
              </button>
              <button
                type="button"
                className="icon-btn xs"
                onClick={() => setDlQueueOpen(false)}
                title="Hide downloads queue"
                aria-label="Hide downloads queue"
              >
                <X size={13} />
              </button>
            </div>
          </div>
          <div className="dl-queue-list">
            {playlistImportJob?.running && (
              <div className="dl-queue-batch">
                <div className="dl-queue-batch-top">
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="dock-track-title" title={playlistImportJob.playlistName}>
                      {playlistImportJob.playlistName}
                    </div>
                    <div className="dl-queue-meta">
                      Importing · {playlistImportJob.done}/{playlistImportJob.total} tracks
                    </div>
                  </div>
                  <div className="dl-queue-batch-actions">
                    <button
                      type="button"
                      className="btn btn-xs btn-ghost"
                      onClick={() => setIsPlaylistMigrateOpen(true)}
                    >
                      View
                    </button>
                    <button
                      type="button"
                      className="btn-plain btn-xs"
                      onClick={() => playlistImportCancelRef.current?.()}
                    >
                      Stop
                    </button>
                  </div>
                </div>
                <div className="dl-queue-progress">
                  <div
                    className="dl-queue-progress-fill"
                    style={{
                      transform: `scaleX(${
                        playlistImportJob.total > 0
                          ? Math.min(1, playlistImportJob.done / playlistImportJob.total)
                          : 0
                      })`
                    }}
                  />
                </div>
              </div>
            )}
            {Object.values(activeDownloads).map(({ item, progress }) => {
              const pct = progress.stage === 'resolving' ? 12 : Math.max(4, progress.percent)
              return (
                <div key={item.id} className="dl-queue-item">
                  <div className="dl-queue-thumb">
                    {item.artworkUrl ? <img src={item.artworkUrl} alt="" /> : <Music size={13} />}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="dock-track-title" title={item.title}>
                      {item.title}
                    </div>
                    <div className="dl-queue-progress" style={{ marginTop: 5 }}>
                      <div
                        className="dl-queue-progress-fill"
                        style={{ transform: `scaleX(${pct / 100})` }}
                      />
                    </div>
                  </div>
                  <span className="dl-queue-meta" style={{ minWidth: 34, textAlign: 'right' }}>
                    {progress.stage === 'downloading'
                      ? `${progress.percent}%`
                      : progress.stage === 'importing'
                        ? 'Save'
                        : '…'}
                  </span>
                  <button
                    type="button"
                    className="icon-btn xs"
                    title="Cancel download"
                    aria-label="Cancel download"
                    onClick={() => cancelDownload(item.id)}
                  >
                    <X size={12} />
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* BOTTOM PLAYER BAR */}
      <footer className="spotify-player">
        {/* Left: Track info */}
        <div
          className="sp-left"
          onContextMenu={(e) => currentTrack && openTrackMenu(e, currentTrack, () => togglePlay())}
        >
          {currentTrack ? (
            <>
              <div
                className="sp-cover-wrap"
                title="Open Fullscreen (F)"
                style={{ cursor: 'pointer' }}
                onClick={toggleFullscreen}
              >
                {currentTrack.cover ? (
                  <img src={currentTrack.cover} alt="" />
                ) : (
                  <div
                    style={{
                      display: 'flex',
                      width: '100%',
                      height: '100%',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <Music size={22} opacity={0.4} />
                  </div>
                )}
                <div className="sp-cover-hover-icon">
                  <Maximize2 size={16} />
                </div>
              </div>
              <div className="sp-info" key={currentTrack.id} data-slide={trackSlideDir}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                  {isVideoTrack && (
                    <span
                      className="sp-video-badge"
                      title="Music video — open fullscreen (F) to watch"
                    >
                      <Video size={12} />
                    </span>
                  )}
                  <div
                    className="sp-title"
                    title={`${currentTrack.title} — Open Fullscreen (F)`}
                    style={{ cursor: 'pointer' }}
                    onClick={toggleFullscreen}
                  >
                    {currentTrack.title}
                  </div>
                </div>
                <div className="sp-artist" title={currentTrack.artist || 'Unknown Artist'}>
                  <span
                    className={currentTrack.artist ? 'artist-link' : undefined}
                    onClick={() => {
                      if (currentTrack.artist) {
                        openArtistPage(currentTrack.artist)
                      }
                    }}
                  >
                    {currentTrack.artist || 'Unknown Artist'}
                  </span>
                </div>
              </div>
              <div className="sp-actions-left">
                <button
                  className={`sp-heart-btn ${isCurrentLiked ? 'liked' : ''}`}
                  onClick={() => toggleLikeTrack(currentTrack.id)}
                  title={isCurrentLiked ? 'Liked' : 'Like'}
                >
                  <MorphHeart liked={isCurrentLiked} size={16} />
                </button>
                {isPlaying && (
                  <div className="eq" title="Playing" style={{ marginLeft: 4 }}>
                    <span />
                    <span />
                    <span />
                  </div>
                )}
                {isLoading && <div className="sp-loading-dot" />}
              </div>
            </>
          ) : (
            <div
              style={{
                fontSize: 12,
                color: 'var(--text-secondary)',
                display: 'flex',
                alignItems: 'center',
                gap: 8
              }}
            >
              <Music size={18} opacity={0.5} />
              <span>No track selected</span>
            </div>
          )}
        </div>

        {/* Center: Controls + Scrubber */}
        <div className="sp-center">
          <div className="sp-controls">
            <button
              className="sp-btn-icon"
              data-active={shuffleOn}
              onClick={() => setShuffleOn((v) => !v)}
              title="Shuffle"
            >
              <MorphShuffle active={shuffleOn} size={16} />
            </button>
            <button
              className="sp-btn-icon"
              onClick={handlePrev}
              disabled={!currentTrack}
              title="Previous Track (Shift+←)"
            >
              <SkipBack size={20} />
            </button>
            <button
              className="sp-play-btn"
              onClick={togglePlay}
              disabled={!currentTrack && library.length === 0}
              title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
            >
              <MorphPlayPause playing={isPlaying} size={20} />
            </button>
            <button
              className="sp-btn-icon"
              onClick={handleNext}
              disabled={!currentTrack}
              title="Next Track (Shift+→)"
            >
              <SkipForward size={20} />
            </button>
            <button
              className="sp-btn-icon"
              data-active={repeatMode !== 'off'}
              onClick={() =>
                setRepeatMode((m) => (m === 'off' ? 'all' : m === 'all' ? 'one' : 'off'))
              }
              title={
                repeatMode === 'off'
                  ? 'Repeat: Off'
                  : repeatMode === 'all'
                    ? 'Repeat: All'
                    : 'Repeat: One'
              }
            >
              <MorphRepeat mode={repeatMode} size={16} />
            </button>
          </div>

          <div className="sp-timeline">
            <span className="sp-time">{formatTime(currentTime)}</span>
            <div
              ref={progressBarRef}
              className="sp-scrub-track"
              onClick={handleSeekAt}
              onMouseMove={handleProgressMouseMove}
              onMouseLeave={handleProgressMouseLeave}
            >
              <div className="sp-scrub-bg">
                <div className="sp-scrub-fill" style={{ transform: `scaleX(${progress})` }} />
              </div>
              <div
                className="sp-scrub-thumb-rail"
                style={{ transform: `translateX(${progress * 100}%)` }}
              >
                <div className="sp-scrub-thumb" />
              </div>
              {hoverSeekPercent !== null && hoverSeekSecs !== null && (
                <div className="sp-scrub-tooltip" style={{ left: `${hoverSeekPercent * 100}%` }}>
                  {formatTime(hoverSeekSecs)}
                </div>
              )}
            </div>
            <span
              className="sp-time"
              onClick={() => setShowRemaining((v) => !v)}
              title={
                showRemaining
                  ? 'Show total duration (click for total)'
                  : 'Show time remaining (click for remaining)'
              }
              style={{ cursor: 'pointer', userSelect: 'none' }}
            >
              {showRemaining
                ? `-${formatTime(Math.max(0, duration - currentTime))}`
                : formatTime(duration)}
            </span>
          </div>
        </div>

        {/* Right: Actions + Volume */}
        <div className="sp-right">
          {/* Mini Visualizer — hidden on compact windows via [data-compact-hide]
              so the player bar's right side never overflows into the scrubber. */}
          {visualizerMode !== 'off' && (
            <div data-compact-hide>
              <AudioVisualizer
                analyserNode={analyserNode}
                isPlaying={isPlaying}
                mode={visualizerMode}
                accentColor="var(--accent)"
                width={52}
                height={28}
                barCount={10}
              />
            </div>
          )}

          <button
            className="sp-btn-lyrics"
            data-active={view === 'lyrics'}
            onClick={toggleLyricsView}
            title="Lyrics (L)"
          >
            <Mic2 size={15} />
            <span className="lbl">Lyrics</span>
          </button>
          <button
            className="sp-btn-icon"
            data-active={view === 'queue'}
            onClick={() => navigateView(view === 'queue' ? previousView : 'queue')}
            title="Queue (Q)"
          >
            <ListOrdered size={18} />
          </button>
          {hasDownloadActivity && (
            <button
              type="button"
              className="sp-btn-icon sp-dl-btn"
              data-active={dlQueueOpen}
              onClick={() => setDlQueueOpen((v) => !v)}
              title={dlQueueOpen ? 'Hide downloads queue' : 'Show downloads queue'}
              aria-label="Downloads queue"
            >
              <Download size={17} />
              <span className="sp-dl-badge">
                {activeDownloadCount > 0
                  ? activeDownloadCount
                  : Math.max(1, (playlistImportJob?.total ?? 0) - (playlistImportJob?.done ?? 0))}
              </span>
            </button>
          )}
          <button
            className="sp-btn-icon"
            data-active={fluidBgEnabled}
            data-compact-soft-hide
            onClick={() => setFluidBgEnabled((v) => !v)}
            title={fluidBgEnabled ? 'Disable Fluid Background' : 'Enable Fluid Background'}
          >
            <Sparkles size={18} />
          </button>
          <button
            className="sp-btn-icon"
            onClick={() => setIsSleepTimerOpen(true)}
            data-compact-soft-hide
            title={
              sleepTimer.active
                ? sleepTimer.mode === 'end_of_track'
                  ? 'Sleep timer: End of track'
                  : `Sleep timer: ${Math.floor(sleepTimer.remainingSeconds / 60)}:${(sleepTimer.remainingSeconds % 60).toString().padStart(2, '0')}`
                : 'Sleep Timer'
            }
            data-active={sleepTimer.active}
          >
            <Moon size={17} />
          </button>
          <div className="sp-vol-group">
            <button
              className="sp-btn-icon"
              onClick={toggleMute}
              title={isMuted ? 'Unmute (M)' : 'Mute (M)'}
              style={{ padding: 4 }}
            >
              <MorphVolume level={sliderVal} muted={isMuted} size={18} />
            </button>
            <NiceSlider
              min={0}
              max={1}
              step={0.01}
              className="sp-vol-slider"
              value={volumeToSliderPos(isMuted ? 0 : sliderVal)}
              onChange={(p) => handleVolumeChange(sliderPosToVolume(p))}
              formatValue={() => `${Math.round((isMuted ? 0 : sliderVal) * 100)}%`}
              title={`Volume: ${Math.round((isMuted ? 0 : sliderVal) * 100)}%`}
            />
          </div>
          <button
            className="sp-btn-icon"
            onClick={toggleFullscreen}
            disabled={!currentTrack}
            title="Fullscreen View (F)"
          >
            <Maximize2 size={17} />
          </button>
          <button
            className="sp-btn-icon"
            onClick={handleToggleMini}
            title="Mini player"
            aria-label="Dock as mini player"
          >
            <PictureInPicture2 size={17} />
          </button>
        </div>
      </footer>

      {/* FULLSCREEN VIEW */}
      {isFullscreenCover && currentTrack && (
        <div
          className={`fullscreen-visualizer${fsUiVisible ? ' fs-ui-visible' : ''}${fullscreenMode === 'cover' ? ' fs-cover-only' : ''}${fullscreenMode === 'blended' ? ' fs-blended' : ''}${fullscreenAmbience && fluidBgEnabled ? ' fs-ambience' : ''}${isFullscreenClosing ? ' is-closing' : ''}`}
          onMouseMove={wakeFsControls}
          onClick={() => {
            if (fsLayoutMenuOpen) setFsLayoutMenuOpen(false)
          }}
        >
          {fullscreenAmbience && fluidBgEnabled && (
            <FluidBackgroundLayer
              cover={currentTrack.cover}
              opacity={
                currentTrack.cover
                  ? fluidBgOpacity * (fullscreenMode === 'blended' ? 0.56 : 0.4)
                  : fluidBgOpacity
              }
              blur={fluidBgBlur}
              saturation={fluidBgSaturation}
              duration={fluidAnimDuration}
              mode={fluidBgMode}
              paused={!isPlaying}
              softScrim
            />
          )}
          {fullscreenMode === 'blended' && (
            <>
              <div className="fs-blended-backdrop" aria-hidden="true">
                {!isVideoTrack && (
                  <div
                    className="fs-blended-art-pane"
                    data-nolyrics={parsedLyrics.length === 0 ? 'true' : undefined}
                  >
                    {currentTrack.cover ? (
                      <CrossfadeArt
                        trackKey={currentTrack.id}
                        cover={currentTrack.cover}
                        slideDir={trackSlideDir}
                      />
                    ) : (
                      <div className="fs-cover-layer fs-cover-placeholder">
                        <Music size={110} opacity={0.22} />
                      </div>
                    )}
                  </div>
                )}
                <div className="fs-blended-scrim" />
              </div>
              {fullscreenBlendedMetaPos !== 'off' && (
                <div className="fs-blended-badge" data-pos={fullscreenBlendedMetaPos}>
                  <div className="fs-blended-badge-title">{currentTrack.title}</div>
                  <div className="fs-blended-badge-sub">
                    <span
                      className={currentTrack.artist ? 'artist-link' : undefined}
                      onClick={() => openArtistPage(currentTrack.artist)}
                    >
                      {currentTrack.artist || 'Unknown Artist'}
                    </span>
                    {currentTrack.album ? ` · ${currentTrack.album}` : ''}
                  </div>
                </div>
              )}
            </>
          )}
          <div
            className="fs-chrome fs-chrome-top"
            onMouseEnter={holdFsControls}
            onMouseLeave={releaseFsControls}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 12
            }}
          >
            <div className="fs-layout-menu-wrap" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="icon-btn fs-layout-toggle"
                aria-expanded={fsLayoutMenuOpen}
                aria-haspopup="menu"
                aria-label="Fullscreen layout options"
                title="Layout options"
                onClick={() => {
                  setFsLayoutMenuOpen((open) => {
                    const next = !open
                    if (next) holdFsControls()
                    return next
                  })
                }}
              >
                <Settings2 size={16} />
              </button>
              {fsLayoutMenuOpen && (
                <div className="fs-layout-popover" role="menu" aria-label="Fullscreen layout">
                  <div className="fs-layout-popover-group">
                    <div className="fs-layout-popover-label">Layout</div>
                    <div className="seg" role="group" aria-label="Fullscreen layout">
                      <button
                        type="button"
                        data-active={fullscreenMode === 'normal'}
                        onClick={() => setFullscreenMode('normal')}
                        title="Show cover art and lyrics side by side"
                      >
                        Standard
                      </button>
                      <button
                        type="button"
                        data-active={fullscreenMode === 'blended'}
                        onClick={() => setFullscreenMode('blended')}
                        title="Blend artwork into the ambient lyrics backdrop"
                      >
                        Blended
                      </button>
                      <button
                        type="button"
                        data-active={fullscreenMode === 'cover'}
                        onClick={() => setFullscreenMode('cover')}
                        title="Show cover art only"
                      >
                        Cover
                      </button>
                    </div>
                  </div>
                  <div
                    className="omus-collapse"
                    data-open={fullscreenMode === 'blended'}
                    aria-hidden={fullscreenMode !== 'blended'}
                  >
                    <div className="omus-collapse-inner">
                      <div className="fs-layout-popover-group" style={{ paddingTop: 2 }}>
                        <div className="fs-layout-popover-label">Track badge</div>
                        <div className="seg" role="group" aria-label="Track info position">
                          <button
                            type="button"
                            data-active={fullscreenBlendedMetaPos === 'top'}
                            onClick={() => setFullscreenBlendedMetaPos('top')}
                            title="Pin track badge to top-left corner"
                          >
                            Top
                          </button>
                          <button
                            type="button"
                            data-active={fullscreenBlendedMetaPos === 'bottom'}
                            onClick={() => setFullscreenBlendedMetaPos('bottom')}
                            title="Pin track badge to bottom-left corner"
                          >
                            Bottom
                          </button>
                          <button
                            type="button"
                            data-active={fullscreenBlendedMetaPos === 'off'}
                            onClick={() => setFullscreenBlendedMetaPos('off')}
                            title="Hide track badge"
                          >
                            Off
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <button
              className="icon-btn"
              onClick={() => {
                setFsLayoutMenuOpen(false)
                closeFullscreen()
              }}
              title="Exit Fullscreen (F / Esc)"
            >
              <Minimize2 size={19} />
            </button>
          </div>

          <div
            className={
              fullscreenMode === 'blended'
                ? 'fullscreen-body fs-blended-body'
                : fullscreenMode === 'cover'
                  ? 'fullscreen-body fullscreen-body-nolyrics'
                  : parsedLyrics.length > 0
                    ? 'fullscreen-body'
                    : 'fullscreen-body fullscreen-body-nolyrics'
            }
          >
            {fullscreenMode === 'blended' ? (
              <div className="fs-blended-spacer">
                {isVideoTrack && (
                  <div
                    key={currentTrack.id}
                    className="fullscreen-video-wrap now-playing-enter"
                    data-slide={trackSlideDir}
                  >
                    <video
                      ref={videoRef}
                      src={videoSrc || undefined}
                      muted
                      playsInline
                      preload="auto"
                      onClick={togglePlay}
                    />
                  </div>
                )}
              </div>
            ) : (
              <div className="fullscreen-cover-side">
                {isVideoTrack ? (
                  <div
                    key={currentTrack.id}
                    className="fullscreen-video-wrap now-playing-enter"
                    data-slide={trackSlideDir}
                  >
                    <video
                      ref={videoRef}
                      src={videoSrc || undefined}
                      muted
                      playsInline
                      preload="auto"
                      onClick={togglePlay}
                    />
                  </div>
                ) : (
                  <div className="fullscreen-cover-wrap">
                    <CrossfadeArt
                      trackKey={currentTrack.id}
                      cover={currentTrack.cover}
                      slideDir={trackSlideDir}
                    />
                  </div>
                )}
                {fullscreenMode === 'normal' && (
                  <>
                    <div
                      key={currentTrack.id}
                      className="fullscreen-track-meta"
                      data-slide={trackSlideDir}
                    >
                      <h2
                        style={{
                          fontSize: 28,
                          fontWeight: 900,
                          textAlign: 'center',
                          margin: '0 0 6px',
                          letterSpacing: '-0.5px'
                        }}
                      >
                        {currentTrack.title}
                      </h2>
                      <p
                        style={{
                          fontSize: 16,
                          color: 'var(--text-secondary)',
                          margin: 0,
                          fontWeight: 600
                        }}
                      >
                        <span
                          className={currentTrack.artist ? 'artist-link' : undefined}
                          onClick={() => openArtistPage(currentTrack.artist)}
                        >
                          {currentTrack.artist || 'Unknown Artist'}
                        </span>
                      </p>
                    </div>
                    {/* Fullscreen visualizer */}
                    {visualizerMode !== 'off' && (
                      <div
                        className="fs-chrome fs-chrome-fade"
                        style={{ marginTop: 16, width: '100%', maxWidth: 420 }}
                      >
                        <AudioVisualizer
                          analyserNode={analyserNode}
                          isPlaying={isPlaying}
                          mode={visualizerMode}
                          accentColor="var(--accent)"
                          width={420}
                          height={60}
                          barCount={40}
                        />
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Synced Lyrics side — rendered in Standard and Blended fullscreen styles (when the track has lyrics). */}
            {(fullscreenMode === 'normal' || fullscreenMode === 'blended') &&
              parsedLyrics.length > 0 && (
                <div
                  ref={fullscreenLyricsRef}
                  className="fullscreen-lyrics-scroll"
                  style={
                    {
                      textAlign: lyricAlignment,
                      '--lyric-active-scale': lyricActiveScale
                    } as React.CSSProperties
                  }
                >
                  <div key={currentTrack.id} className="fs-lyrics-enter" data-slide={trackSlideDir}>
                    <div ref={fullscreenLyricsTrackRef} className="lyrics-track">
                      {parsedLyrics.map((line, i) => (
                        <LyricLine
                          key={i}
                          line={line}
                          isActive={isSyncedLyrics && i === activeLyricIndex}
                          isPast={isSyncedLyrics && i < activeLyricIndex}
                          lyricAnimation={lyricAnimation}
                          lyricAlignment={lyricAlignment}
                          lyricFontSize={lyricFontSize}
                          lyricLineGap={lyricLineGap}
                          lyricInactiveBlur={isSyncedLyrics ? lyricInactiveBlur : 0}
                          lyricDimLevel={isSyncedLyrics ? lyricDimLevel : 0.9}
                          lyricActiveScale={lyricActiveScale}
                          lyricUppercase={lyricUppercase}
                          lyricBracketsSmall={lyricBracketsSmall}
                          wordSyncMode={lyricWordSync}
                          wordState={
                            isSyncedLyrics && i === activeLyricIndex ? activeWordState : null
                          }
                          variant="fullscreen"
                          onSeek={seek}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}
          </div>

          {/* Fullscreen Controls Bar — part of the auto-hiding chrome: it slides
              in while the cursor is moving and fades away a few seconds after rest. */}
          <div
            className="fullscreen-controls-bar fs-chrome fs-chrome-bottom"
            onMouseEnter={holdFsControls}
            onMouseLeave={releaseFsControls}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <button
                className={`sp-heart-btn ${isCurrentLiked ? 'liked' : ''}`}
                onClick={() => toggleLikeTrack(currentTrack.id)}
                title={isCurrentLiked ? 'Remove from Liked' : 'Like Track'}
              >
                <MorphHeart liked={isCurrentLiked} size={18} />
              </button>
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                flex: 1,
                maxWidth: 640
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 6 }}>
                <button
                  className="sp-btn-icon"
                  data-active={shuffleOn}
                  onClick={() => setShuffleOn((v) => !v)}
                  title={shuffleOn ? 'Shuffle: On' : 'Shuffle: Off'}
                >
                  <MorphShuffle active={shuffleOn} size={16} />
                </button>
                <button
                  className="sp-btn-icon"
                  onClick={handlePrev}
                  title="Previous Track (Shift+←)"
                >
                  <SkipBack size={20} />
                </button>
                <button
                  className="sp-play-btn"
                  onClick={togglePlay}
                  title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
                >
                  <MorphPlayPause playing={isPlaying} size={20} />
                </button>
                <button className="sp-btn-icon" onClick={handleNext} title="Next Track (Shift+→)">
                  <SkipForward size={20} />
                </button>
                <button
                  className="sp-btn-icon"
                  data-active={repeatMode !== 'off'}
                  onClick={() =>
                    setRepeatMode((m) => (m === 'off' ? 'all' : m === 'all' ? 'one' : 'off'))
                  }
                  title={
                    repeatMode === 'off'
                      ? 'Repeat: Off'
                      : repeatMode === 'all'
                        ? 'Repeat: All'
                        : 'Repeat: One'
                  }
                >
                  <MorphRepeat mode={repeatMode} size={16} />
                </button>
              </div>
              <div className="sp-timeline" style={{ width: '100%' }}>
                <span className="sp-time">{formatTime(currentTime)}</span>
                <div
                  ref={fullscreenProgressRef}
                  className="sp-scrub-track"
                  onClick={(e) => handleSeekAt(e, fullscreenProgressRef)}
                  onMouseMove={(e) => handleProgressMouseMove(e, fullscreenProgressRef)}
                  onMouseLeave={handleProgressMouseLeave}
                >
                  <div className="sp-scrub-bg">
                    <div className="sp-scrub-fill" style={{ transform: `scaleX(${progress})` }} />
                  </div>
                  <div
                    className="sp-scrub-thumb-rail"
                    style={{ transform: `translateX(${progress * 100}%)` }}
                  >
                    <div className="sp-scrub-thumb" />
                  </div>
                  {hoverSeekPercent !== null && hoverSeekSecs !== null && (
                    <div
                      className="sp-scrub-tooltip"
                      style={{ left: `${hoverSeekPercent * 100}%` }}
                    >
                      {formatTime(hoverSeekSecs)}
                    </div>
                  )}
                </div>
                <span
                  className="sp-time"
                  onClick={() => setShowRemaining((v) => !v)}
                  title={
                    showRemaining
                      ? 'Show total duration (click for total)'
                      : 'Show time remaining (click for remaining)'
                  }
                  style={{ cursor: 'pointer', userSelect: 'none' }}
                >
                  {showRemaining
                    ? `-${formatTime(Math.max(0, duration - currentTime))}`
                    : formatTime(duration)}
                </span>
              </div>
            </div>
            <div className="sp-vol-group">
              <button
                className="sp-btn-icon"
                onClick={toggleMute}
                title={isMuted ? 'Unmute (M)' : 'Mute (M)'}
              >
                <MorphVolume level={sliderVal} muted={isMuted} size={18} />
              </button>
              <NiceSlider
                min={0}
                max={1}
                step={0.01}
                className="sp-vol-slider"
                value={volumeToSliderPos(isMuted ? 0 : sliderVal)}
                onChange={(p) => handleVolumeChange(sliderPosToVolume(p))}
                formatValue={() => `${Math.round((isMuted ? 0 : sliderVal) * 100)}%`}
              />
            </div>
          </div>
        </div>
      )}

      {/* UPLOAD / IMPORT MODAL */}
      {isUploadModalOpen && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 720 }}>
            <div className="modal-head">
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>
                Add Music
                {isParsing
                  ? ' — scanning…'
                  : pendingUploads.length > 0
                    ? ` (${pendingUploads.length} ready)`
                    : ''}
              </h3>
              <button className="btn-plain" onClick={() => setIsUploadModalOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">
              <div style={{ gridColumn: '1 / -1', padding: 20, overflowY: 'auto' }}>
                {pendingUploads.length === 0 && (
                  <button
                    type="button"
                    className="add-online-card"
                    onClick={() => {
                      setIsUploadModalOpen(false)
                      navigateView('discover')
                    }}
                  >
                    <div className="add-online-ico">
                      <Download size={18} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
                      <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--text-primary)' }}>
                        omus Discovery
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                        Search for songs online and save them, with everything ready.
                      </div>
                    </div>
                    <span className="btn btn-primary btn-xs">Open</span>
                  </button>
                )}

                <div
                  style={{
                    border: `2px dashed ${isDragOver ? 'var(--accent)' : 'rgba(128,128,128,0.35)'}`,
                    borderRadius: 12,
                    padding: '24px 20px',
                    textAlign: 'center',
                    marginBottom: pendingUploads.length > 0 ? 20 : 0,
                    background: isDragOver ? 'rgba(128,128,128,0.12)' : 'transparent',
                    transition: 'border-color .2s, background .2s'
                  }}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                >
                  <p style={{ margin: '0 0 6px', fontWeight: 800, fontSize: 14 }}>
                    {isDragOver ? 'Drop to import songs' : 'Import from computer'}
                  </p>
                  <p style={{ margin: '0 0 14px', fontSize: 12, color: 'var(--text-secondary)' }}>
                    Drop audio files or a folder here · MP3, FLAC, WAV, M4A, OGG, AAC, AIFF
                  </p>
                  <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
                    <button
                      className={
                        pendingUploads.length > 0 ? 'btn btn-secondary' : 'btn btn-primary'
                      }
                      onClick={handleFileSelect}
                      disabled={isParsing}
                    >
                      <Plus size={14} /> Select Files
                    </button>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={handleFolderSelect}
                      disabled={isParsing}
                    >
                      <FolderPlus size={14} /> Select Folder
                    </button>
                  </div>
                  {isParsing && (
                    <div style={{ marginTop: 12, fontSize: 12, color: 'var(--text-secondary)' }}>
                      Parsing audio metadata…
                    </div>
                  )}
                </div>

                {pendingUploads.length > 0 && (
                  <>
                    <div
                      className="modal-list"
                      style={{
                        border: '1px solid rgba(128,128,128,0.1)',
                        borderRadius: 10,
                        marginBottom: 16,
                        maxHeight: 180,
                        overflowY: 'auto',
                        padding: 8
                      }}
                    >
                      {pendingUploads.map((t, i) => (
                        <div
                          key={i}
                          className="modal-list-item"
                          data-active={editingIndex === i}
                          onClick={() => setEditingIndex(i)}
                        >
                          <span
                            style={{
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis'
                            }}
                          >
                            {t.title || t.filename}
                          </span>
                          <button
                            className="btn-plain"
                            style={{ padding: 2 }}
                            onClick={(e) => {
                              e.stopPropagation()
                              removePendingTrack(i)
                            }}
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                    <div style={{ display: 'flex', gap: 20, marginBottom: 16 }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div
                          style={{
                            width: 120,
                            height: 120,
                            background: 'var(--card-bg)',
                            borderRadius: 10,
                            overflow: 'hidden'
                          }}
                        >
                          {pendingUploads[editingIndex]?.cover ? (
                            <img
                              src={pendingUploads[editingIndex].cover}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                              alt=""
                            />
                          ) : (
                            <div
                              style={{
                                display: 'flex',
                                height: '100%',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: 'var(--text-secondary)',
                                fontSize: 11
                              }}
                            >
                              NO ART
                            </div>
                          )}
                        </div>
                        <button
                          className="btn btn-ghost btn-sm"
                          style={{ padding: '6px 10px', fontSize: 10 }}
                          onClick={handleSelectCover}
                        >
                          CHANGE ART
                        </button>
                      </div>
                      <div style={{ flex: 1 }}>
                        <label className="lbl-caps">Title</label>
                        <input
                          className="field"
                          style={{ marginBottom: 12 }}
                          value={pendingUploads[editingIndex]?.title || ''}
                          onChange={(e) =>
                            updatePendingTrack(editingIndex, 'title', e.target.value)
                          }
                        />
                        <label className="lbl-caps">Artist</label>
                        <input
                          className="field"
                          style={{ marginBottom: 12 }}
                          value={pendingUploads[editingIndex]?.artist || ''}
                          onChange={(e) =>
                            updatePendingTrack(editingIndex, 'artist', e.target.value)
                          }
                        />
                        <label className="lbl-caps">Album</label>
                        <input
                          className="field"
                          value={pendingUploads[editingIndex]?.album || ''}
                          onChange={(e) =>
                            updatePendingTrack(editingIndex, 'album', e.target.value)
                          }
                        />
                      </div>
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 8
                      }}
                    >
                      <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                        {lyricStatus}
                      </span>
                      <button
                        className="btn btn-ghost btn-sm"
                        style={{ padding: '4px 10px', fontSize: 11 }}
                        disabled={isFetchingLyrics}
                        onClick={() => fetchLyricsApi(pendingUploads[editingIndex])}
                      >
                        {isFetchingLyrics ? 'Fetching...' : 'Fetch Metadata & Lyrics'}
                      </button>
                    </div>
                    <textarea
                      className="field"
                      style={{
                        height: 120,
                        resize: 'none',
                        fontFamily: 'ui-monospace, monospace',
                        fontSize: 11
                      }}
                      value={pendingUploads[editingIndex]?.lyrics || ''}
                      onChange={(e) => updatePendingTrack(editingIndex, 'lyrics', e.target.value)}
                      placeholder="[00:00.00] Synced LRC lyrics..."
                    />
                  </>
                )}
              </div>
            </div>
            <div className="modal-foot">
              <button className="btn-plain" onClick={() => setIsUploadModalOpen(false)}>
                {pendingUploads.length > 0 ? 'Cancel' : 'Close'}
              </button>
              {pendingUploads.length > 0 && (
                <button
                  className="btn btn-primary"
                  data-primary-action="true"
                  onClick={handleSaveUploads}
                >
                  <Check size={14} /> Add {pendingUploads.length}{' '}
                  {pendingUploads.length > 1 ? 'songs' : 'song'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ADD TRACKS TO PLAYLIST MODAL */}
      {isAddTracksOpen && selectedPlaylist && (
        <div className="modal-overlay" onClick={() => setIsAddTracksOpen(false)}>
          <div className="modal" style={{ maxWidth: 640 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>
                Add tracks to &ldquo;{selectedPlaylist.name}&rdquo;
              </h3>
              <button className="btn-plain" onClick={() => setIsAddTracksOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <div style={{ padding: 16, borderBottom: '1px solid rgba(128,128,128,0.1)' }}>
              <div className="search-pill" style={{ maxWidth: '100%' }}>
                <Search size={15} />
                <input
                  autoFocus
                  type="text"
                  placeholder="Search your library..."
                  value={addSearch}
                  onChange={(e) => setAddSearch(e.target.value)}
                />
                {addSearch && (
                  <button
                    type="button"
                    className="icon-btn xs"
                    title="Clear search"
                    aria-label="Clear search"
                    onClick={() => setAddSearch('')}
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            </div>
            <div style={{ overflowY: 'auto', padding: 10, maxHeight: 420 }}>
              {filteredAddCandidates.length === 0 ? (
                <div
                  className="pl-empty"
                  style={{
                    border: 'none',
                    padding: 30,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 10
                  }}
                >
                  <div>
                    {library.length === 0
                      ? 'Your library has no songs yet.'
                      : addSearch.trim()
                        ? `No songs matching "${addSearch.trim()}".`
                        : 'All songs in your library are already in this playlist.'}
                  </div>
                  {addSearch.trim() && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-xs"
                      onClick={() => setAddSearch('')}
                    >
                      Clear search
                    </button>
                  )}
                </div>
              ) : (
                filteredAddCandidates.map((track) => {
                  const on = addSelection.has(track.id)
                  return (
                    <div
                      key={track.id}
                      className="add-grid"
                      data-active={on}
                      onClick={() => toggleAddSelection(track.id)}
                    >
                      <div className={`add-check ${on ? 'on' : ''}`}>
                        {on && <Check size={12} />}
                      </div>
                      <div className="t-title">
                        <div className="art-thumb">
                          {track.cover && <img src={track.cover} alt="" />}
                        </div>
                        <span>{track.title}</span>
                      </div>
                      <div className="t-sub">{track.artist || '—'}</div>
                      <div className="t-sub">{track.album || '—'}</div>
                    </div>
                  )
                })
              )}
            </div>
            <div className="modal-foot">
              <span style={{ fontSize: 12, color: 'var(--text-secondary)', marginRight: 'auto' }}>
                {addSelection.size} selected
              </span>
              <button className="btn-plain" onClick={() => setIsAddTracksOpen(false)}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                disabled={addSelection.size === 0}
                onClick={handleConfirmAddTracks}
              >
                Add {addSelection.size > 0 ? `(${addSelection.size})` : ''}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EQUALIZER MODAL */}
      <EqualizerModal
        isOpen={isEqOpen}
        onClose={() => setIsEqOpen(false)}
        eqBands={eqBands}
        eqPreamp={eqPreamp}
        currentPreset={currentEQPreset}
        onBandChange={setEQBandGain}
        onPreampChange={setPreampGain}
        onPresetSelect={(presetId) => {
          applyEQPreset(presetId)
          addToast(
            `EQ preset: ${EQ_PRESETS.find((p) => p.id === presetId)?.name}`,
            undefined,
            'info'
          )
        }}
      />

      {/* SLEEP TIMER MODAL */}
      <SleepTimerModal
        isOpen={isSleepTimerOpen}
        onClose={() => setIsSleepTimerOpen(false)}
        sleepTimer={sleepTimer}
        onStartTimer={(mins, mode, fade) => {
          startSleepTimer(mins, mode, fade)
          addToast(
            `Sleep timer started`,
            mode === 'end_of_track' ? 'Stops at end of track' : `Stops in ${mins} minutes`,
            'info'
          )
        }}
        onCancelTimer={cancelSleepTimer}
      />

      {/* TAG EDITOR MODAL */}
      {tagEditorTrack && (
        <Suspense fallback={null}>
          <TagEditorModal
            track={tagEditorTrack}
            isOpen={true}
            onClose={() => setTagEditorTrack(null)}
            onSave={handleSaveTagEdit}
            onRevealInExplorer={(fp) =>
              window.api?.revealInExplorer && window.api.revealInExplorer(fp)
            }
          />
        </Suspense>
      )}

      {/* MANUAL LYRICS MODAL */}
      {isManualLyricsOpen && (
        <Suspense fallback={null}>
          <ManualLyricsModal
            track={currentTrack}
            isOpen={true}
            onClose={() => setIsManualLyricsOpen(false)}
            onApplyLyrics={(lrc) => {
              if (currentTrack) persistLyrics(currentTrack, lrc)
              addToast('Lyrics applied', undefined, 'success')
            }}
          />
        </Suspense>
      )}

      {/* LIVE LYRICS SHARE CARD MODAL */}
      {isLyricsShareOpen && (
        <Suspense fallback={null}>
          <LyricsShareModal
            isOpen={true}
            onClose={() => setIsLyricsShareOpen(false)}
            track={currentTrack}
            lines={lyricShareLines}
            activeIndex={activeLyricIndex}
            addToast={addToast}
          />
        </Suspense>
      )}

      {/* TIMED LYRICS EDITOR MODAL */}
      {isLyricsSyncOpen && (
        <Suspense fallback={null}>
          <LyricsSyncModal
            isOpen={true}
            onClose={() => setIsLyricsSyncOpen(false)}
            library={library}
            initialTrack={currentTrack}
            appVolume={isMuted ? 0 : sliderVal}
            onPauseMain={() => {
              if (isPlaying) void togglePlay()
            }}
            onSaveLyrics={(track, lrc) => {
              persistLyrics(track, lrc)
              addToast('Timed lyrics saved', undefined, 'success')
            }}
          />
        </Suspense>
      )}

      {/* BATCH LIBRARY REFRESH MODAL */}
      {isLibraryRefreshOpen && (
        <Suspense fallback={null}>
          <LibraryRefreshModal
            isOpen={true}
            onClose={() => setIsLibraryRefreshOpen(false)}
            library={library}
            onFetchLyrics={fetchLyricsFromOnline}
            onUpdateTrack={handleSaveTagEdit}
            onToast={addToast}
          />
        </Suspense>
      )}

      {/* PLAYLIST MIGRATION & IMPORTER MODAL (stays mounted while running in background) */}
      {(isPlaylistMigrateOpen || playlistImportJob?.running) && (
        <Suspense fallback={null}>
          <PlaylistMigrateModal
            isOpen={isPlaylistMigrateOpen}
            onClose={() => setIsPlaylistMigrateOpen(false)}
            library={library}
            activeDownloads={activeDownloads}
            onDownloadTrack={(item) => downloadDiscoverTrack(item, true)}
            onCancelDownload={cancelDownload}
            isDownloadCancelled={isDownloadCancelled}
            onImportM3u={async () => {
              const ok = await handleImportPlaylist()
              if (ok) setIsPlaylistMigrateOpen(false)
            }}
            onPlaylistCreated={(pl, openIt) => {
              setPlaylists((prev) => (prev.some((p) => p.id === pl.id) ? prev : [pl, ...prev]))
              refreshPlaylistCovers()
              if (openIt) {
                setSelectedPlaylistId(pl.id)
                void window.api.getPlaylistTracks(pl.id).then(setPlaylistTracks)
              }
            }}
            onToast={addToast}
            onImportJobChange={setPlaylistImportJob}
            registerCancelHandler={(fn) => {
              playlistImportCancelRef.current = fn
            }}
          />
        </Suspense>
      )}

      {/* ALBUM CONTEXT MENU */}
      {albumContextMenu && (
        <ContextMenu
          x={albumContextMenu.x}
          y={albumContextMenu.y}
          onClose={() => setAlbumContextMenu(null)}
          options={[
            {
              label: 'Play Album',
              icon: <Play size={14} />,
              onClick: () => {
                if (albumContextMenu.tracks.length > 0) {
                  void loadAndPlayIndex(0, albumContextMenu.tracks)
                }
              }
            },
            {
              label: 'Add Album to Queue',
              icon: <ListPlus size={14} />,
              onClick: () => {
                setQueue((prev) => [...prev, ...albumContextMenu.tracks])
                addToast(
                  `Added ${albumContextMenu.tracks.length} tracks to queue`,
                  undefined,
                  'success'
                )
              }
            },
            {
              label: 'Edit Album Info',
              icon: <Pencil size={14} />,
              onClick: () => {
                const firstCover = albumContextMenu.tracks.find((t) => t.cover)?.cover || ''
                setAlbumEditName(
                  albumContextMenu.album === 'Unknown Album' ? '' : albumContextMenu.album
                )
                setAlbumEditArtist(
                  albumContextMenu.artist === 'Various Artists' ? '' : albumContextMenu.artist
                )
                setAlbumEditCover(firstCover)
                setAlbumEditTarget({
                  album: albumContextMenu.album,
                  artist: albumContextMenu.artist,
                  tracks: albumContextMenu.tracks
                })
              }
            },
            {
              label: 'Create Playlist from Album',
              icon: <FolderPlus size={14} />,
              onClick: async () => {
                const name = albumContextMenu.album || 'New Playlist'
                const created = await window.api?.createPlaylist?.(name)
                if (created) {
                  for (const t of albumContextMenu.tracks) {
                    await window.api?.addTrackToPlaylist?.(created.id, t.id)
                  }
                  setPlaylists((prev) => [created, ...prev])
                  addToast(`Created playlist "${name}"`, undefined, 'success')
                }
              }
            },
            {
              label: 'Open Album',
              icon: <ChevronRight size={14} />,
              onClick: () => setSelectedLibraryAlbumKey(albumContextMenu.key)
            },
            {
              label: 'Delete Album from Library',
              icon: <Trash2 size={14} />,
              danger: true,
              onClick: () => {
                const targetAlbum = albumContextMenu.album
                const targetTracks = albumContextMenu.tracks
                setConfirmDialog({
                  title: 'Delete Album',
                  message: `Remove "${targetAlbum}" (${targetTracks.length} tracks) from your library?`,
                  confirmLabel: 'Delete Album',
                  onConfirm: async () => {
                    const ids = new Set(targetTracks.map((t) => t.id))
                    for (const id of ids) {
                      await window.api?.deleteTrack?.(id)
                    }
                    setLibrary((prev) => prev.filter((t) => !ids.has(t.id)))
                    const activeId =
                      currentIndexRef.current !== null
                        ? queueRef.current[currentIndexRef.current]?.id
                        : null
                    const nextQueue = queueRef.current.filter((t) => !ids.has(t.id))
                    setQueue(nextQueue)
                    if (activeId) {
                      const nextIdx = nextQueue.findIndex((t) => t.id === activeId)
                      setCurrentIndex(nextIdx >= 0 ? nextIdx : null)
                    }
                    setPlaylistTracks((prev) => prev.filter((t) => !ids.has(t.id)))
                    refreshPlaylistCovers()
                    addToast(`Removed "${targetAlbum}"`, undefined, 'info')
                  }
                })
              }
            }
          ]}
        />
      )}

      {/* EDIT ALBUM MODAL */}
      {albumEditTarget && (
        <div className="modal-overlay" onClick={() => setAlbumEditTarget(null)}>
          <div className="modal" style={{ maxWidth: 500 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>
                Edit Album ({albumEditTarget.tracks.length}{' '}
                {albumEditTarget.tracks.length === 1 ? 'track' : 'tracks'})
              </h3>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setAlbumEditTarget(null)}
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>
            <div style={{ padding: 24 }}>
              <div style={{ display: 'flex', gap: 18, marginBottom: 18, alignItems: 'center' }}>
                <div
                  style={{
                    width: 88,
                    height: 88,
                    borderRadius: 10,
                    overflow: 'hidden',
                    background: 'var(--card-bg)',
                    border: '1px solid rgba(128,128,128,0.2)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}
                >
                  {albumEditCover ? (
                    <img
                      src={albumEditCover}
                      alt=""
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <Music size={24} opacity={0.4} />
                  )}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={async () => {
                      const b64 = await window.api?.selectCover?.()
                      if (b64) setAlbumEditCover(b64)
                    }}
                  >
                    <ImagePlus size={13} /> Change Cover
                  </button>
                  {albumEditCover && (
                    <button
                      type="button"
                      className="btn-plain btn-xs"
                      style={{ color: '#f87171', textAlign: 'left' }}
                      onClick={() => setAlbumEditCover('')}
                    >
                      Remove Cover
                    </button>
                  )}
                </div>
              </div>

              <label className="lbl-caps">Album Name</label>
              <input
                className="field"
                style={{ marginBottom: 12 }}
                value={albumEditName}
                onChange={(e) => setAlbumEditName(e.target.value)}
                placeholder="Album name..."
              />

              <label className="lbl-caps">
                Artist (leave blank to keep each track&apos;s artist)
              </label>
              <input
                className="field"
                value={albumEditArtist}
                onChange={(e) => setAlbumEditArtist(e.target.value)}
                placeholder="Keep existing track artists..."
              />
            </div>
            <div className="modal-foot">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setAlbumEditTarget(null)}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                disabled={albumEditSaving}
                onClick={async () => {
                  setAlbumEditSaving(true)
                  try {
                    const nextAlbum = albumEditName.trim()
                    const nextArtist = albumEditArtist.trim()
                    const ids = new Set(albumEditTarget.tracks.map((t) => t.id))
                    for (const t of albumEditTarget.tracks) {
                      await window.api?.updateTrackMetadata?.({
                        id: t.id,
                        title: t.title,
                        artist: nextArtist || t.artist,
                        album: nextAlbum,
                        cover: albumEditCover,
                        lyrics: t.lyrics
                      })
                    }
                    const patch = (list: Track[]) =>
                      list.map((t) =>
                        ids.has(t.id)
                          ? {
                              ...t,
                              album: nextAlbum,
                              artist: nextArtist || t.artist,
                              cover: albumEditCover
                            }
                          : t
                      )
                    setLibrary(patch)
                    setQueue(patch)
                    setPlaylistTracks(patch)
                    addToast('Album updated', undefined, 'success')
                    setAlbumEditTarget(null)
                  } finally {
                    setAlbumEditSaving(false)
                  }
                }}
              >
                <Check size={14} /> {albumEditSaving ? 'Saving...' : 'Save Album'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* IN-APP CONFIRMATION MODAL (avoids native window.confirm focus bugs on Windows) */}
      {confirmDialog && (
        <div className="modal-overlay" onClick={() => setConfirmDialog(null)}>
          <div className="modal modal-compact" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>{confirmDialog.title}</h3>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setConfirmDialog(null)}
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>
            <div className="modal-compact-body">{confirmDialog.message}</div>
            <div className="modal-foot">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setConfirmDialog(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={async () => {
                  const fn = confirmDialog.onConfirm
                  setConfirmDialog(null)
                  await fn()
                }}
              >
                {confirmDialog.confirmLabel || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ABOUT OMUS MODAL */}
      {isAboutOpen && (
        <Suspense fallback={null}>
          <AboutModal
            isOpen={true}
            onClose={() => setIsAboutOpen(false)}
            openExternal={(url) => window.api?.openExternal && window.api.openExternal(url)}
            stats={{
              tracks: library.length,
              liked: likedTrackIds.length,
              playlists: playlists.length,
              themes: customThemes.length
            }}
          />
        </Suspense>
      )}

      {/* THEME CREATOR / EDITOR MODAL */}
      {themeEditorOpen && (
        <Suspense fallback={null}>
          <ThemeCreatorModal
            isOpen={true}
            initialTheme={editingTheme}
            activeTheme={currentTheme}
            onClose={() => {
              setThemeEditorOpen(false)
              setEditingTheme(null)
            }}
            onSave={(savedTheme) => {
              const withCss = { ...savedTheme, customCss: savedTheme.customCss || '' }
              setCustomThemes((prev) => {
                const exists = prev.some((t) => t.id === withCss.id)
                return exists
                  ? prev.map((t) => (t.id === withCss.id ? withCss : t))
                  : [...prev, withCss]
              })
              setCurrentTheme(withCss)
              setThemeEditorOpen(false)
              setEditingTheme(null)
              addToast('Theme saved', savedTheme.name, 'success')
            }}
          />
        </Suspense>
      )}

      {/* AUTO-UPDATE PROGRESS OVERLAY — visible while a new version downloads */}
      {updateStatus &&
        (updateStatus.stage === 'downloading' || updateStatus.stage === 'downloaded') && (
          <div
            style={{
              position: 'fixed',
              bottom: 24,
              right: 24,
              zIndex: 9998,
              background: 'color-mix(in srgb, var(--card-bg) 87%, transparent)',
              border: '1px solid color-mix(in srgb, var(--text-primary) 14%, transparent)',
              boxShadow: '0 12px 32px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255,255,255,0.06)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              borderRadius: 12,
              padding: '12px 16px',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              minWidth: 280,
              maxWidth: 380,
              color: 'var(--text-primary)',
              pointerEvents: 'none'
            }}
          >
            <Download size={18} color="var(--accent)" style={{ flexShrink: 0 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 800 }}>{updateStatus.message}</div>
              {typeof updateStatus.percent === 'number' && updateStatus.stage === 'downloading' && (
                <div
                  style={{
                    height: 4,
                    marginTop: 6,
                    background: 'rgba(128, 128, 128, 0.2)',
                    borderRadius: 2,
                    overflow: 'hidden'
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      width: `${Math.max(2, Math.min(100, updateStatus.percent))}%`,
                      background: 'var(--accent)',
                      transition: 'width 0.3s linear'
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        )}

      {/* VIDEO DOWNLOAD CHOICE MODAL */}
      {videoDownloadPrompt && (
        <div
          className="modal-overlay"
          onClick={() => !videoDownloadPrompt.converting && setVideoDownloadPrompt(null)}
        >
          <div
            className="modal modal-compact"
            style={{ maxWidth: 450 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-head">
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>Video track downloaded</h3>
              <button
                type="button"
                className="icon-btn"
                disabled={videoDownloadPrompt.converting}
                onClick={() => setVideoDownloadPrompt(null)}
                title="Close"
              >
                <X size={16} />
              </button>
            </div>
            <div
              className="modal-compact-body"
              style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
            >
              <div>
                <strong style={{ color: 'var(--text-primary)' }}>
                  {videoDownloadPrompt.track.title}
                </strong>{' '}
                only had a combined video + audio stream, so the file is larger than audio-only. You
                can keep it and play right away, or strip the video to save space.
              </div>
              {videoDownloadPrompt.error && (
                <div style={{ fontSize: 12, color: '#f87171', fontWeight: 600 }}>
                  {videoDownloadPrompt.error}
                </div>
              )}
            </div>
            <div className="modal-foot">
              <button
                type="button"
                className="btn btn-ghost"
                disabled={videoDownloadPrompt.converting}
                onClick={() => {
                  const target = videoDownloadPrompt.track
                  setVideoDownloadPrompt(null)
                  void loadAndPlayIndex(0, [target])
                }}
              >
                Keep video & play
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={videoDownloadPrompt.converting}
                onClick={async () => {
                  const target = videoDownloadPrompt.track
                  setVideoDownloadPrompt((prev) =>
                    prev ? { ...prev, converting: true, error: undefined } : null
                  )
                  try {
                    const res = await window.api?.discoverConvertToAudio?.(target.filepath)
                    if (res?.ok && res.filepath) {
                      const updatedPath = res.filepath
                      setLibrary((prev) =>
                        prev.map((t) => (t.id === target.id ? { ...t, filepath: updatedPath } : t))
                      )
                      setVideoDownloadPrompt(null)
                      addToast('Converted to audio', `${target.title} saved as .m4a`, 'success')
                    } else {
                      setVideoDownloadPrompt((prev) =>
                        prev
                          ? {
                              ...prev,
                              converting: false,
                              error: res?.error || 'Could not convert this file.'
                            }
                          : null
                      )
                    }
                  } catch {
                    setVideoDownloadPrompt((prev) =>
                      prev
                        ? { ...prev, converting: false, error: 'Could not convert this file.' }
                        : null
                    )
                  }
                }}
              >
                {videoDownloadPrompt.converting ? 'Converting...' : 'Convert to audio only'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TOAST NOTIFICATIONS */}
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      {/* FIRST-RUN ONBOARDING — only shown for brand-new users */}
      {showOnboarding && (
        <Suspense fallback={null}>
          <Onboarding
            currentThemeId={currentTheme.id}
            onThemeChange={(t) => setCurrentTheme(t)}
            uiScale={uiScale}
            onScaleChange={(v) => setUiScale(clampUiScale(v))}
            onComplete={completeOnboarding}
            onStartImportLocal={() => setIsUploadModalOpen(true)}
            onStartDiscover={() => navigateView('discover')}
            onStartImportPlaylist={() => setIsPlaylistMigrateOpen(true)}
          />
        </Suspense>
      )}
      {/* LAUNCH SPLASH — plays smoothly once on open (or on Preview) */}
      {showLaunchSplash && !isMini && (
        <LaunchSplash key={launchSplashKey} mode={launchAnim} onDone={handleLaunchSplashDone} />
      )}
    </div>
  )
}
