import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  Dices,
  Download,
  Heart,
  Home,
  ImagePlus,
  Library,
  ListMusic,
  ListOrdered,
  Mic2,
  Palette,
  Pause,
  Play,
  Plus,
  Repeat,
  Search,
  Settings,
  Shuffle,
  SkipBack,
  SkipForward,
  Sparkles,
  Trash2,
  Volume2,
  X
} from 'lucide-react'
import { Theme } from '../../types'
import { PRESET_FONTS, PRESET_THEMES } from '../../constants/presets'
import { NiceSlider } from '../NiceSlider'

interface ThemeCreatorModalProps {
  isOpen: boolean
  initialTheme: Theme | null
  activeTheme: Theme
  onClose: () => void
  onSave: (theme: Theme) => void
}

type StudioStep = 'colors' | 'background' | 'style' | 'share'
type PreviewView = 'home' | 'library' | 'lyrics'

const STUDIO_STEPS: { id: StudioStep; title: string; subtitle: string }[] = [
  { id: 'colors', title: 'Colors', subtitle: 'Pick your color palette' },
  {
    id: 'background',
    title: 'Background',
    subtitle: 'Add a background photo or glow'
  },
  { id: 'style', title: 'Look & Feel', subtitle: 'Customize glass, corners, outlines and font' },
  { id: 'share', title: 'Name & Share', subtitle: 'Name your theme, export or import a .omth file' }
]

const SEED_PRESETS = ['dark', 'midnight', 'forest', 'gruvbox', 'dracula']
  .map((id) => PRESET_THEMES.find((t) => t.id === id))
  .filter((t): t is Theme => Boolean(t))
const PREVIEW_TRACKS = [
  {
    id: 0,
    title: 'Second Floor Rain',
    artist: 'Claire Lindholm',
    album: 'Northbound',
    duration: '3:24',
    tint: '#7c3aed'
  },
  {
    id: 1,
    title: 'Late Bus Home',
    artist: 'Devon Park',
    album: 'Daylight Savings',
    duration: '2:58',
    tint: '#0ea5e9'
  },
  {
    id: 2,
    title: 'Ferry Terminal',
    artist: 'Maren Okafor',
    album: 'Pier 4',
    duration: '4:11',
    tint: '#10b981'
  },
  {
    id: 3,
    title: 'Kettle On',
    artist: 'Tomasz Kowalski',
    album: 'Kitchen Radio',
    duration: '3:06',
    tint: '#f43f5e'
  }
]

const PREVIEW_LYRICS = [
  'Coat still damp by the door',
  'Hum of the fridge down the hall',
  'Streetlamps cut through the fog',
  'Wait till the kettle boils'
]

function normalizeThemeDraft(source: Theme, isEdit: boolean): Theme {
  return {
    id: isEdit ? source.id : `custom-${Date.now()}`,
    name: isEdit ? source.name : `${source.name} Custom`,
    author: source.author || '',
    bg: source.bg,
    sidebarBg: source.sidebarBg,
    cardBg: source.cardBg,
    textPrimary: source.textPrimary,
    textSecondary: source.textSecondary,
    accent: source.accent,
    customCss: source.customCss || '',
    isCustom: true,
    surfaceStyle: source.surfaceStyle || 'glass',
    cornerRadius: source.cornerRadius || 'rounded',
    glassBlur: typeof source.glassBlur === 'number' ? source.glassBlur : 24,
    borderStyle: source.borderStyle || 'subtle',
    bgPattern: source.bgPattern || 'none',
    bgImage: source.bgImage || '',
    bgImageOpacity: typeof source.bgImageOpacity === 'number' ? source.bgImageOpacity : 0.18,
    bgImageBlur: typeof source.bgImageBlur === 'number' ? source.bgImageBlur : 14,
    fontName: source.fontName || ''
  }
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '')
  return [
    parseInt(clean.slice(0, 2), 16) || 0,
    parseInt(clean.slice(2, 4), 16) || 0,
    parseInt(clean.slice(4, 6), 16) || 0
  ]
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function hexToHsl(hex: string): [number, number, number] {
  const [rRaw, gRaw, bRaw] = hexToRgb(hex)
  const r = rRaw / 255
  const g = gRaw / 255
  const b = bRaw / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  let h = 0
  let s = 0
  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6
    else if (max === g) h = ((b - r) / d + 2) / 6
    else h = ((r - g) / d + 4) / 6
  }
  return [h * 360, s * 100, l * 100]
}

function hslToHex(h: number, s: number, l: number): string {
  const hh = ((h % 360) + 360) % 360
  const ss = Math.max(0, Math.min(100, s)) / 100
  const ll = Math.max(0, Math.min(100, l)) / 100
  const f = (n: number) => {
    const k = (n + hh / 30) % 12
    const a = ss * Math.min(ll, 1 - ll)
    const c = ll - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))
    return Math.round(255 * c)
      .toString(16)
      .padStart(2, '0')
  }
  return `#${f(0)}${f(8)}${f(4)}`
}

async function compressDataUrl(dataUrl: string): Promise<string> {
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Failed to decode image'))
      el.src = dataUrl
    })
    const maxDim = 1280
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height))
    const w = Math.max(1, Math.round(img.width * scale))
    const h = Math.max(1, Math.round(img.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return dataUrl
    ctx.drawImage(img, 0, 0, w, h)
    return canvas.toDataURL('image/jpeg', 0.72)
  } catch {
    return dataUrl.length <= 1_450_000 ? dataUrl : ''
  }
}

export function ThemeCreatorModal({
  isOpen,
  initialTheme,
  activeTheme,
  onClose,
  onSave
}: ThemeCreatorModalProps) {
  const syncKey = isOpen ? `${initialTheme?.id ?? 'new'}:${activeTheme.id}` : 'closed'
  const [prevSyncKey, setPrevSyncKey] = useState<string>(syncKey)
  const [draft, setDraft] = useState<Theme>(() =>
    normalizeThemeDraft(initialTheme || activeTheme, Boolean(initialTheme))
  )
  const [step, setStep] = useState<StudioStep>('colors')
  const [previewView, setPreviewView] = useState<PreviewView>('home')
  const [previewTrackIdx, setPreviewTrackIdx] = useState<number>(0)
  const [previewPlaying, setPreviewPlaying] = useState<boolean>(true)
  const [previewProgress, setPreviewProgress] = useState<number>(0.42)
  const [previewLiked, setPreviewLiked] = useState<boolean>(true)
  const [previewLyricIdx, setPreviewLyricIdx] = useState<number>(1)
  const [showAdvancedCss, setShowAdvancedCss] = useState<boolean>(false)
  const [statusMsg, setStatusMsg] = useState<{ text: string; isError?: boolean } | null>(null)
  const [isBusy, setIsBusy] = useState<boolean>(false)

  if (prevSyncKey !== syncKey) {
    setPrevSyncKey(syncKey)
    if (isOpen) {
      setDraft(normalizeThemeDraft(initialTheme || activeTheme, Boolean(initialTheme)))
      setStep('colors')
      setPreviewView('home')
      setShowAdvancedCss(false)
      setStatusMsg(null)
    }
  }

  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, onClose])

  // Gentle live animation in the preview while playing (progress bar + lyrics line cycle)
  useEffect(() => {
    if (!isOpen || !previewPlaying) return
    const progTimer = setInterval(() => {
      setPreviewProgress((p) => (p >= 0.98 ? 0.04 : Math.round((p + 0.015) * 1000) / 1000))
    }, 400)
    const lyricTimer = setInterval(() => {
      setPreviewLyricIdx((i) => (i + 1) % PREVIEW_LYRICS.length)
    }, 2400)
    return () => {
      clearInterval(progTimer)
      clearInterval(lyricTimer)
    }
  }, [isOpen, previewPlaying])

  const estOmthKb = useMemo(() => {
    const rawBytes = JSON.stringify({
      name: draft.name,
      author: draft.author,
      bg: draft.bg,
      sidebarBg: draft.sidebarBg,
      cardBg: draft.cardBg,
      textPrimary: draft.textPrimary,
      textSecondary: draft.textSecondary,
      accent: draft.accent,
      bgImage: draft.bgImage,
      customCss: draft.customCss
    }).length
    return Math.max(0.4, Math.round((rawBytes * 0.75) / 102.4) / 10)
  }, [draft])

  const lowTextContrast = useMemo(() => {
    return Math.abs(relativeLuminance(draft.textPrimary) - relativeLuminance(draft.bg)) < 0.25
  }, [draft.textPrimary, draft.bg])

  if (!isOpen) return null

  const stepIndex = STUDIO_STEPS.findIndex((s) => s.id === step)
  const currentStepMeta = STUDIO_STEPS[stepIndex] || STUDIO_STEPS[0]

  const surface = draft.surfaceStyle || 'glass'
  const radiusMode = draft.cornerRadius || 'rounded'
  const borderMode = draft.borderStyle || 'subtle'
  const patternMode = draft.bgPattern || 'none'
  const blurPx = surface === 'solid' ? 0 : (draft.glassBlur ?? 24)
  const imgOpacity = draft.bgImageOpacity ?? 0.18
  const imgBlur = draft.bgImageBlur ?? 14

  const outerRadius = radiusMode === 'sharp' ? 6 : radiusMode === 'pill' ? 22 : 14
  const panelRadius = radiusMode === 'sharp' ? 5 : radiusMode === 'pill' ? 18 : 11
  const innerRadius = radiusMode === 'sharp' ? 4 : radiusMode === 'pill' ? 12 : 8

  const previewBorder =
    borderMode === 'none'
      ? '1px solid transparent'
      : borderMode === 'crisp'
        ? `1px solid ${draft.textPrimary}2b`
        : `1px solid ${draft.textPrimary}14`

  const shellBg =
    patternMode === 'radial'
      ? `radial-gradient(circle at 12% 0%, ${draft.accent}24 0%, transparent 54%), ${draft.bg}`
      : patternMode === 'diagonal'
        ? `linear-gradient(135deg, ${draft.bg} 0%, ${draft.sidebarBg} 55%, ${draft.cardBg} 100%)`
        : draft.bg

  const translucentAlpha = draft.bgImage ? '9c' : 'c2'
  const cardBg =
    surface === 'solid'
      ? draft.cardBg
      : surface === 'minimal'
        ? `${draft.cardBg}6e`
        : `${draft.cardBg}${translucentAlpha}`

  const selectedPresetFont = PRESET_FONTS.find((f) => f.name === draft.fontName)
  const previewFont = selectedPresetFont ? `"${selectedPresetFont.family}", sans-serif` : 'inherit'
  const activeTrack = PREVIEW_TRACKS[previewTrackIdx] || PREVIEW_TRACKS[0]

  const flashStatus = (text: string, isError = false) => {
    setStatusMsg({ text, isError })
    setTimeout(() => setStatusMsg(null), 2800)
  }

  const applySeed = (seed: Theme) => {
    setDraft((prev) => ({
      ...prev,
      bg: seed.bg,
      sidebarBg: seed.sidebarBg,
      cardBg: seed.cardBg,
      textPrimary: seed.textPrimary,
      textSecondary: seed.textSecondary,
      accent: seed.accent
    }))
  }

  const buildDarkFromAccent = (accentHex: string) => {
    const [h, s] = hexToHsl(accentHex)
    const sat = Math.min(48, Math.max(12, s * 0.55))
    return {
      bg: hslToHex(h, sat * 0.7, 6),
      sidebarBg: hslToHex(h, sat * 0.65, 3.8),
      cardBg: hslToHex(h, sat * 0.85, 11),
      textPrimary: hslToHex(h, 14, 96),
      textSecondary: hslToHex(h, Math.min(35, sat), 66)
    }
  }

  const handleHarmonizeFromAccent = () => {
    setDraft((prev) => ({ ...prev, ...buildDarkFromAccent(prev.accent) }))
    flashStatus('Colors matched to your accent')
  }

  const handleSurpriseMe = () => {
    const randHue = Math.floor(Math.random() * 360)
    const accent = hslToHex(randHue, 78, 66)
    setDraft((prev) => ({
      ...prev,
      accent,
      ...buildDarkFromAccent(accent)
    }))
    flashStatus('Generated a fresh palette')
  }

  const handleFixContrast = () => {
    const isBgLight = relativeLuminance(draft.bg) > 0.45
    setDraft((prev) => ({
      ...prev,
      textPrimary: isBgLight ? '#111115' : '#f4f4f5',
      textSecondary: isBgLight ? '#52525b' : '#a1a1aa'
    }))
    flashStatus('Fixed text contrast')
  }

  const handleChoosePhoto = async () => {
    if (!window.api?.selectCover) return
    setIsBusy(true)
    try {
      const rawUrl = await window.api.selectCover()
      if (!rawUrl) return
      const compressed = await compressDataUrl(rawUrl)
      if (!compressed) {
        flashStatus('Image is too large to embed', true)
        return
      }
      setDraft((prev) => ({ ...prev, bgImage: compressed }))
      flashStatus('Background photo added')
    } catch {
      flashStatus('Could not load photo', true)
    } finally {
      setIsBusy(false)
    }
  }

  const handleExportOmth = async () => {
    if (!window.api?.exportThemeOmth) return
    const res = await window.api.exportThemeOmth({
      name: draft.name.trim() || 'My Theme',
      author: draft.author?.trim() || undefined,
      bg: draft.bg,
      sidebarBg: draft.sidebarBg,
      cardBg: draft.cardBg,
      textPrimary: draft.textPrimary,
      textSecondary: draft.textSecondary,
      accent: draft.accent,
      surfaceStyle: surface,
      cornerRadius: radiusMode,
      glassBlur: draft.glassBlur ?? 24,
      borderStyle: borderMode,
      bgPattern: patternMode,
      bgImage: draft.bgImage || undefined,
      bgImageOpacity: draft.bgImage ? imgOpacity : undefined,
      bgImageBlur: draft.bgImage ? imgBlur : undefined,
      fontName: draft.fontName || undefined,
      customCss: draft.customCss || undefined
    })
    if (res === true) flashStatus('Saved .omth theme file')
    else if (res === false) flashStatus('Could not export file', true)
  }

  const handleSave = () => {
    onSave({
      ...draft,
      name: draft.name.trim() || 'My Theme',
      author: draft.author?.trim() || '',
      isCustom: true
    })
  }

  const colorFields: { key: keyof Theme; label: string }[] = [
    { key: 'bg', label: 'App Background' },
    { key: 'sidebarBg', label: 'Sidebar' },
    { key: 'cardBg', label: 'Cards' },
    { key: 'accent', label: 'Accent Color' },
    { key: 'textPrimary', label: 'Main Text' },
    { key: 'textSecondary', label: 'Secondary Text' }
  ]

  const previewTabTitle =
    previewView === 'home' ? 'Home' : previewView === 'library' ? 'Library' : 'Lyrics'

  return (
    <div className="theme-studio-screen">
      {/* FULL-WINDOW HEADER + STEPPER */}
      <div className="theme-studio-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button
            type="button"
            className="btn-plain"
            onClick={onClose}
            title="Exit Theme Studio (Esc)"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 12px',
              fontSize: 12.5
            }}
          >
            <X size={15} /> Close
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Palette size={17} color="var(--accent)" />
            <span style={{ fontSize: 15.5, fontWeight: 900, letterSpacing: '-0.2px' }}>
              {initialTheme ? `Editing: ${initialTheme.name}` : 'Theme Studio'}
            </span>
          </div>
        </div>

        <div className="studio-stepper" role="tablist" aria-label="Theme creation steps">
          {STUDIO_STEPS.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={step === s.id}
              className="studio-step-pill"
              data-active={step === s.id}
              onClick={() => setStep(s.id)}
            >
              <span className="studio-step-num">{idx + 1}</span>
              <span>{s.title}</span>
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {statusMsg && (
            <span
              className="view-fade"
              style={{
                fontSize: 12,
                fontWeight: 700,
                color: statusMsg.isError ? '#f87171' : 'var(--accent)'
              }}
            >
              {statusMsg.text}
            </span>
          )}
          <button type="button" className="btn btn-primary" onClick={handleSave}>
            <Check size={14} /> Save &amp; Apply
          </button>
        </div>
      </div>

      {/* SPLIT BODY: LEFT TRUE-TO-APP ANIMATED PREVIEW / RIGHT GUIDED STEP */}
      <div className="theme-studio-body">
        {/* LEFT HALF: TRUE-TO-APP LIVE PREVIEW */}
        <div className="theme-studio-left">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span className="lbl-caps" style={{ fontSize: 11, marginBottom: 0 }}>
              Live App Preview
            </span>
            <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
              Simplified omus app to test your beautiful theme.
            </span>
          </div>

          <div
            className="theme-live-shell"
            style={{
              background: shellBg,
              border: previewBorder,
              borderRadius: outerRadius,
              color: draft.textPrimary,
              fontFamily: previewFont
            }}
          >
            {/* Background Photo Overlay */}
            {draft.bgImage && (
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  inset: -20,
                  backgroundImage: `url("${draft.bgImage}")`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  opacity: imgOpacity,
                  filter: `blur(${imgBlur}px)`,
                  pointerEvents: 'none',
                  zIndex: 0
                }}
              />
            )}

            {/* Animated Glow Orb when background glow is enabled */}
            {patternMode !== 'none' && (
              <div
                className="studio-preview-orb"
                aria-hidden="true"
                style={{
                  width: 240,
                  height: 240,
                  top: -40,
                  left: '28%',
                  background: draft.accent
                }}
              />
            )}

            {/* Real omus Titlebar */}
            <div
              style={{
                position: 'relative',
                zIndex: 1,
                display: 'grid',
                gridTemplateColumns: '80px 1fr 80px',
                alignItems: 'center',
                padding: '8px 12px',
                borderBottom: previewBorder,
                background: `${draft.sidebarBg}cf`,
                backdropFilter: blurPx > 0 ? `blur(${blurPx}px)` : 'none'
              }}
            >
              <span style={{ fontSize: 12, fontWeight: 900, letterSpacing: '-0.4px' }}>omus</span>
              <div
                style={{
                  justifySelf: 'center',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  width: '78%',
                  maxWidth: 230,
                  padding: '4px 10px',
                  borderRadius: radiusMode === 'sharp' ? 4 : 999,
                  background: cardBg,
                  border: previewBorder,
                  fontSize: 10,
                  color: draft.textSecondary
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Search size={10} /> Search library...
                </span>
                <span
                  style={{
                    fontSize: 8.5,
                    fontWeight: 700,
                    padding: '1px 5px',
                    borderRadius: 4,
                    border: previewBorder
                  }}
                >
                  Ctrl K
                </span>
              </div>
              <div style={{ justifySelf: 'end', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Settings size={11} color={draft.textSecondary} />
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: `${draft.textPrimary}35`
                  }}
                />
              </div>
            </div>

            {/* Shell Middle: Compact Icon Rail + Workspace Column */}
            <div
              style={{
                position: 'relative',
                zIndex: 1,
                flex: 1,
                minHeight: 0,
                display: 'flex',
                gap: 7,
                padding: 7
              }}
            >
              {/* Compact Icon Rail (matches real .rail) */}
              <div
                style={{
                  width: 58,
                  flexShrink: 0,
                  background: `${draft.sidebarBg}d4`,
                  backdropFilter: blurPx > 0 ? `blur(${blurPx}px)` : 'none',
                  border: previewBorder,
                  borderRadius: panelRadius,
                  padding: '8px 5px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 3, width: '100%' }}>
                  {(
                    [
                      { id: 'home', label: 'Home', Icon: Home, target: 'home' as const },
                      {
                        id: 'library',
                        label: 'Library',
                        Icon: Library,
                        target: 'library' as const
                      },
                      {
                        id: 'playlists',
                        label: 'Playlists',
                        Icon: ListMusic,
                        target: 'library' as const
                      },
                      { id: 'lyrics', label: 'Lyrics', Icon: Mic2, target: 'lyrics' as const },
                      { id: 'liked', label: 'Liked', Icon: Heart, target: 'home' as const }
                    ] as const
                  ).map(({ id, label, Icon, target }) => {
                    const isAct =
                      (id === 'home' && previewView === 'home') ||
                      (id === 'library' && previewView === 'library') ||
                      (id === 'lyrics' && previewView === 'lyrics')
                    return (
                      <button
                        key={id}
                        type="button"
                        className="studio-preview-btn"
                        onClick={() => setPreviewView(target)}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: 3,
                          padding: '6px 2px',
                          borderRadius: innerRadius,
                          border: 'none',
                          cursor: 'pointer',
                          fontFamily: 'inherit',
                          fontSize: 8.5,
                          fontWeight: isAct ? 700 : 600,
                          background: isAct ? cardBg : 'transparent',
                          color: isAct ? draft.textPrimary : draft.textSecondary
                        }}
                      >
                        <Icon size={13} color={isAct ? draft.accent : 'currentColor'} />
                        <span>{label}</span>
                      </button>
                    )
                  })}
                </div>

                <div
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: '50%',
                    background: draft.accent,
                    color: draft.bg,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <Plus size={13} />
                </div>
              </div>

              {/* Workspace Column: Tabbar + Main Canvas */}
              <div
                style={{
                  flex: 1,
                  minWidth: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 7
                }}
              >
                {/* Workspace Tabbar (matches .ws-tabbar) */}
                <div
                  style={{
                    height: 30,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0 8px',
                    borderRadius: panelRadius,
                    border: previewBorder,
                    background: `${draft.sidebarBg}cf`,
                    backdropFilter: blurPx > 0 ? `blur(${blurPx}px)` : 'none'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        padding: '3px 9px',
                        borderRadius: innerRadius,
                        border: previewBorder,
                        background: cardBg,
                        fontSize: 10,
                        fontWeight: 700
                      }}
                    >
                      <span
                        style={{
                          width: 5,
                          height: 5,
                          borderRadius: '50%',
                          background: draft.accent
                        }}
                      />
                      {previewTabTitle}
                    </div>
                    <Plus size={11} color={draft.textSecondary} />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <Mic2
                      size={11}
                      color={previewView === 'lyrics' ? draft.accent : draft.textSecondary}
                    />
                    <ListOrdered size={11} color={draft.textSecondary} />
                  </div>
                </div>

                {/* Main Canvas (matches .content) */}
                <div
                  style={{
                    flex: 1,
                    minHeight: 0,
                    background: cardBg,
                    backdropFilter: blurPx > 0 ? `blur(${blurPx}px)` : 'none',
                    border: previewBorder,
                    borderRadius: panelRadius,
                    padding: 13,
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden'
                  }}
                >
                  <div
                    key={previewView}
                    className="view-fade"
                    style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 11 }}
                  >
                    {previewView === 'home' && (
                      <>
                        {/* Continue Listening Hero */}
                        <div
                          style={{
                            padding: 10,
                            borderRadius: innerRadius,
                            border: previewBorder,
                            background: `linear-gradient(125deg, ${draft.accent}20, transparent 70%)`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 10
                          }}
                        >
                          <div
                            style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}
                          >
                            <div
                              style={{
                                width: 38,
                                height: 38,
                                borderRadius: innerRadius,
                                background: `linear-gradient(135deg, ${activeTrack.tint}, ${draft.accent})`,
                                flexShrink: 0
                              }}
                            />
                            <div style={{ minWidth: 0 }}>
                              <div
                                style={{
                                  fontSize: 8.5,
                                  fontWeight: 800,
                                  letterSpacing: 0.6,
                                  color: draft.accent,
                                  textTransform: 'uppercase'
                                }}
                              >
                                Continue Listening
                              </div>
                              <div style={{ fontSize: 12.5, fontWeight: 800 }}>
                                {activeTrack.title}
                              </div>
                              <div style={{ fontSize: 10, color: draft.textSecondary }}>
                                {activeTrack.artist} • {activeTrack.album}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            className="studio-preview-btn"
                            onClick={() => setPreviewPlaying((v) => !v)}
                            style={{
                              width: 30,
                              height: 30,
                              border: 'none',
                              borderRadius: radiusMode === 'sharp' ? 4 : '50%',
                              background: draft.accent,
                              color: draft.bg,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer',
                              flexShrink: 0,
                              padding: 0
                            }}
                          >
                            {previewPlaying ? (
                              <Pause size={12} fill="currentColor" />
                            ) : (
                              <Play size={12} fill="currentColor" style={{ marginLeft: 1 }} />
                            )}
                          </button>
                        </div>

                        {/* Recently Added 3-col grid */}
                        <div>
                          <div
                            style={{
                              fontSize: 10,
                              fontWeight: 800,
                              color: draft.textSecondary,
                              marginBottom: 7
                            }}
                          >
                            Recently Added
                          </div>
                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns: 'repeat(3, 1fr)',
                              gap: 8
                            }}
                          >
                            {PREVIEW_TRACKS.slice(0, 3).map((t) => {
                              const isCur = t.id === previewTrackIdx
                              return (
                                <button
                                  key={t.id}
                                  type="button"
                                  className="studio-preview-card"
                                  onClick={() => setPreviewTrackIdx(t.id)}
                                  style={{
                                    textAlign: 'left',
                                    cursor: 'pointer',
                                    fontFamily: 'inherit',
                                    padding: 7,
                                    borderRadius: innerRadius,
                                    border: isCur ? `1px solid ${draft.accent}` : previewBorder,
                                    background: isCur ? `${draft.accent}18` : `${draft.bg}62`,
                                    color: draft.textPrimary
                                  }}
                                >
                                  <div
                                    style={{
                                      aspectRatio: '1 / 1',
                                      borderRadius: Math.max(3, innerRadius - 2),
                                      background: `linear-gradient(135deg, ${t.tint}bb, ${draft.sidebarBg})`,
                                      marginBottom: 6
                                    }}
                                  />
                                  <div
                                    style={{
                                      fontSize: 10,
                                      fontWeight: 700,
                                      color: isCur ? draft.accent : draft.textPrimary,
                                      whiteSpace: 'nowrap',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis'
                                    }}
                                  >
                                    {t.title}
                                  </div>
                                  <div
                                    style={{
                                      fontSize: 9,
                                      color: draft.textSecondary,
                                      whiteSpace: 'nowrap',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis'
                                    }}
                                  >
                                    {t.artist}
                                  </div>
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      </>
                    )}

                    {previewView === 'library' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            marginBottom: 4
                          }}
                        >
                          <span style={{ fontSize: 12, fontWeight: 800 }}>Library</span>
                          <span style={{ fontSize: 9.5, color: draft.textSecondary }}>
                            4 tracks
                          </span>
                        </div>
                        {PREVIEW_TRACKS.map((t, rowIdx) => {
                          const isCur = t.id === previewTrackIdx
                          return (
                            <button
                              key={t.id}
                              type="button"
                              className="studio-preview-row"
                              onClick={() => setPreviewTrackIdx(t.id)}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '6px 9px',
                                borderRadius: innerRadius,
                                border: previewBorder,
                                background: isCur ? `${draft.accent}1c` : 'transparent',
                                boxShadow: isCur ? `inset 3px 0 0 ${draft.accent}` : 'none',
                                color: draft.textPrimary,
                                cursor: 'pointer',
                                fontFamily: 'inherit',
                                textAlign: 'left'
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                                {isCur && previewPlaying ? (
                                  <div className="studio-eq" aria-hidden="true">
                                    <span style={{ background: draft.accent }} />
                                    <span style={{ background: draft.accent }} />
                                    <span style={{ background: draft.accent }} />
                                  </div>
                                ) : (
                                  <span
                                    style={{
                                      width: 11,
                                      fontSize: 9.5,
                                      color: draft.textSecondary,
                                      textAlign: 'center'
                                    }}
                                  >
                                    {rowIdx + 1}
                                  </span>
                                )}
                                <div
                                  style={{
                                    width: 22,
                                    height: 22,
                                    borderRadius: Math.max(3, innerRadius - 3),
                                    background: `linear-gradient(135deg, ${t.tint}, ${draft.sidebarBg})`
                                  }}
                                />
                                <div>
                                  <div
                                    style={{
                                      fontSize: 10.5,
                                      fontWeight: 700,
                                      color: isCur ? draft.accent : draft.textPrimary
                                    }}
                                  >
                                    {t.title}
                                  </div>
                                  <div style={{ fontSize: 9, color: draft.textSecondary }}>
                                    {t.artist}
                                  </div>
                                </div>
                              </div>
                              <span style={{ fontSize: 9.5, color: draft.textSecondary }}>
                                {t.duration}
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    )}

                    {previewView === 'lyrics' && (
                      <div
                        style={{
                          flex: 1,
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'center',
                          gap: 11,
                          padding: '4px 10px'
                        }}
                      >
                        {PREVIEW_LYRICS.map((line, i) => {
                          const isAct = i === previewLyricIdx
                          return (
                            <button
                              key={line}
                              type="button"
                              onClick={() => setPreviewLyricIdx(i)}
                              className="studio-lyric-line"
                              style={{
                                background: 'transparent',
                                border: 'none',
                                padding: 0,
                                textAlign: 'left',
                                cursor: 'pointer',
                                fontFamily: 'inherit',
                                fontSize: isAct ? 15.5 : 12.5,
                                fontWeight: isAct ? 800 : 600,
                                color: isAct ? draft.textPrimary : draft.textSecondary,
                                opacity: isAct ? 1 : 0.42,
                                filter: isAct ? 'none' : 'blur(0.7px)',
                                transform: isAct ? 'scale(1.03)' : 'scale(1)',
                                transformOrigin: 'left center',
                                textShadow: isAct ? `0 0 22px ${draft.accent}55` : 'none'
                              }}
                            >
                              {line}
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Real 3-Column Bottom Transport Bar */}
            <div
              style={{
                position: 'relative',
                zIndex: 1,
                padding: '8px 14px',
                borderTop: previewBorder,
                background: `${draft.sidebarBg}e0`,
                backdropFilter: blurPx > 0 ? `blur(${blurPx}px)` : 'none',
                display: 'grid',
                gridTemplateColumns: '1fr 1.3fr 0.8fr',
                alignItems: 'center',
                gap: 10
              }}
            >
              {/* Left: Cover + Track + Animated Heart */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                <div
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: innerRadius,
                    background: `linear-gradient(135deg, ${activeTrack.tint}, ${draft.accent})`,
                    flexShrink: 0
                  }}
                />
                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: 10.5,
                      fontWeight: 800,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}
                  >
                    {activeTrack.title}
                  </div>
                  <div
                    style={{
                      fontSize: 9.5,
                      color: draft.textSecondary,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}
                  >
                    {activeTrack.artist}
                  </div>
                </div>
                <button
                  type="button"
                  className={`studio-preview-heart${previewLiked ? ' liked' : ''}`}
                  onClick={() => setPreviewLiked((v) => !v)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    padding: 2,
                    color: previewLiked ? draft.accent : draft.textSecondary
                  }}
                >
                  <Heart size={12} fill={previewLiked ? 'currentColor' : 'none'} />
                </button>
              </div>

              {/* Center: Controls + Live Progress Bar */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 5
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Shuffle size={10} color={draft.textSecondary} />
                  <button
                    type="button"
                    className="studio-preview-btn"
                    onClick={() =>
                      setPreviewTrackIdx(
                        (i) => (i - 1 + PREVIEW_TRACKS.length) % PREVIEW_TRACKS.length
                      )
                    }
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: draft.textSecondary,
                      cursor: 'pointer',
                      padding: 0,
                      display: 'flex'
                    }}
                  >
                    <SkipBack size={12} />
                  </button>
                  <button
                    type="button"
                    className="studio-preview-btn"
                    onClick={() => setPreviewPlaying((v) => !v)}
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: '50%',
                      border: 'none',
                      background: draft.accent,
                      color: draft.bg,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      padding: 0
                    }}
                  >
                    {previewPlaying ? (
                      <Pause size={11} fill="currentColor" />
                    ) : (
                      <Play size={11} fill="currentColor" style={{ marginLeft: 1 }} />
                    )}
                  </button>
                  <button
                    type="button"
                    className="studio-preview-btn"
                    onClick={() => setPreviewTrackIdx((i) => (i + 1) % PREVIEW_TRACKS.length)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: draft.textSecondary,
                      cursor: 'pointer',
                      padding: 0,
                      display: 'flex'
                    }}
                  >
                    <SkipForward size={12} />
                  </button>
                  <Repeat size={10} color={draft.accent} />
                </div>
                <div
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect()
                    setPreviewProgress(
                      Math.max(0.04, Math.min(1, (e.clientX - rect.left) / rect.width))
                    )
                  }}
                  style={{
                    width: '100%',
                    height: 4,
                    borderRadius: 999,
                    background: `${draft.textPrimary}24`,
                    cursor: 'pointer',
                    overflow: 'hidden'
                  }}
                >
                  <div
                    style={{
                      width: `${Math.round(previewProgress * 100)}%`,
                      height: '100%',
                      background: draft.accent,
                      transition: 'width 0.35s linear'
                    }}
                  />
                </div>
              </div>

              {/* Right: Lyrics pill + Volume */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  gap: 8
                }}
              >
                <button
                  type="button"
                  className="studio-preview-btn"
                  onClick={() => setPreviewView((v) => (v === 'lyrics' ? 'home' : 'lyrics'))}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    padding: '3px 8px',
                    borderRadius: 999,
                    border: previewBorder,
                    background: previewView === 'lyrics' ? draft.accent : cardBg,
                    color: previewView === 'lyrics' ? draft.bg : draft.textSecondary,
                    fontSize: 9.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                    fontFamily: 'inherit'
                  }}
                >
                  <Mic2 size={10} /> Lyrics
                </button>
                <Volume2 size={12} color={draft.textSecondary} />
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: 11.5,
              color: 'var(--text-secondary)'
            }}
          >
            <span>Estimated file size ~{estOmthKb} KB</span>
          </div>
        </div>

        {/* RIGHT HALF: GUIDED 4-STEP EDITOR */}
        <div className="theme-studio-right">
          <div key={step} className="theme-studio-step-scroll view-fade">
            <div style={{ marginBottom: 18 }}>
              <div style={{ fontSize: 17, fontWeight: 900, letterSpacing: '-0.2px' }}>
                Step {stepIndex + 1}: {currentStepMeta.title}
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 3 }}>
                {currentStepMeta.subtitle}
              </div>
            </div>

            {step === 'colors' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      marginBottom: 8,
                      flexWrap: 'wrap'
                    }}
                  >
                    <label className="lbl-caps" style={{ fontSize: 11, marginBottom: 0 }}>
                      Quick Start
                    </label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <button
                        type="button"
                        className="btn-plain"
                        onClick={handleHarmonizeFromAccent}
                        style={{
                          fontSize: 11.5,
                          padding: '5px 11px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6
                        }}
                      >
                        <Sparkles size={12} /> Match to Accent
                      </button>
                      <button
                        type="button"
                        className="btn-plain"
                        onClick={handleSurpriseMe}
                        style={{
                          fontSize: 11.5,
                          padding: '5px 11px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6
                        }}
                      >
                        <Dices size={12} /> Surprise Me
                      </button>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                    <button
                      type="button"
                      className="btn-plain"
                      style={{ fontSize: 11.5, padding: '6px 12px' }}
                      onClick={() => applySeed(activeTheme)}
                    >
                      Current Theme
                    </button>
                    {SEED_PRESETS.map((seed) => (
                      <button
                        key={seed.id}
                        type="button"
                        className="btn-plain"
                        style={{
                          fontSize: 11.5,
                          padding: '6px 12px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6
                        }}
                        onClick={() => applySeed(seed)}
                      >
                        <span
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            background: seed.accent
                          }}
                        />
                        {seed.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="lbl-caps" style={{ fontSize: 11, marginBottom: 8 }}>
                    Theme Colors
                  </label>
                  <div className="theme-color-grid">
                    {colorFields.map(({ key, label }) => {
                      const val = String(draft[key] || '#000000')
                      return (
                        <label key={key} className="theme-color-cell">
                          <input
                            type="color"
                            value={val}
                            onChange={(e) =>
                              setDraft((prev) => ({ ...prev, [key]: e.target.value }))
                            }
                          />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: 12, fontWeight: 700 }}>{label}</div>
                            <div
                              style={{
                                fontSize: 10.5,
                                color: 'var(--text-secondary)',
                                fontFamily: 'monospace'
                              }}
                            >
                              {val.toUpperCase()}
                            </div>
                          </div>
                        </label>
                      )
                    })}
                  </div>
                </div>

                {lowTextContrast && (
                  <div
                    className="view-fade"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      padding: '10px 12px',
                      borderRadius: 11,
                      background: 'rgba(245, 158, 11, 0.12)',
                      border: '1px solid rgba(245, 158, 11, 0.35)'
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        fontSize: 12,
                        color: '#fbbf24'
                      }}
                    >
                      <AlertTriangle size={14} />
                      <span>Main text may be hard to read on this background.</span>
                    </div>
                    <button
                      type="button"
                      className="btn-plain"
                      onClick={handleFixContrast}
                      style={{ fontSize: 11.5, padding: '5px 10px', flexShrink: 0 }}
                    >
                      Fix text contrast
                    </button>
                  </div>
                )}
              </div>
            )}

            {step === 'background' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                <div>
                  <label className="lbl-caps" style={{ fontSize: 11, marginBottom: 8 }}>
                    Background Photo
                  </label>
                  {draft.bgImage ? (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        padding: 12,
                        borderRadius: 12,
                        background: 'var(--glass-bg)',
                        border: '1px solid var(--hairline)'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <img
                          src={draft.bgImage}
                          alt=""
                          style={{
                            width: 52,
                            height: 52,
                            borderRadius: 9,
                            objectFit: 'cover'
                          }}
                        />
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 700 }}>Photo loaded</div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                            Included inside your theme
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          type="button"
                          className="btn-plain"
                          style={{ fontSize: 12, padding: '6px 12px' }}
                          onClick={() => void handleChoosePhoto()}
                          disabled={isBusy}
                        >
                          Change
                        </button>
                        <button
                          type="button"
                          className="btn-plain"
                          style={{ fontSize: 12, padding: '6px 10px', color: '#f87171' }}
                          onClick={() => setDraft((prev) => ({ ...prev, bgImage: '' }))}
                          title="Remove photo"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="theme-dropzone"
                      style={{ width: '100%', textAlign: 'left', color: 'var(--text-primary)' }}
                      onClick={() => void handleChoosePhoto()}
                      disabled={isBusy}
                    >
                      <ImagePlus size={22} color="var(--accent)" />
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 700 }}>
                          {isBusy ? 'Loading photo...' : 'Choose a photo from your computer'}
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                          Shown softly behind frosted glass panels (JPG, PNG, WebP)
                        </div>
                      </div>
                    </button>
                  )}
                </div>

                {draft.bgImage && (
                  <>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 16
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 700 }}>Photo Visibility</div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                          Keep subtle so text stays easy to read ({Math.round(imgOpacity * 100)}%)
                        </div>
                      </div>
                      <NiceSlider
                        min={0.04}
                        max={0.45}
                        step={0.02}
                        value={imgOpacity}
                        defaultValue={0.18}
                        onChange={(val) => setDraft((prev) => ({ ...prev, bgImageOpacity: val }))}
                        style={{ width: 160 }}
                      />
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 16
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 700 }}>Photo Blur</div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                          Soften photo details ({imgBlur}px)
                        </div>
                      </div>
                      <NiceSlider
                        min={0}
                        max={40}
                        step={2}
                        value={imgBlur}
                        defaultValue={14}
                        onChange={(val) => setDraft((prev) => ({ ...prev, bgImageBlur: val }))}
                        style={{ width: 160 }}
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="lbl-caps" style={{ fontSize: 11, marginBottom: 8 }}>
                    Background Glow
                  </label>
                  <div className="seg">
                    {(
                      [
                        { id: 'none', label: 'Off' },
                        { id: 'radial', label: 'Soft Glow' },
                        { id: 'diagonal', label: 'Gradient' }
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        data-active={patternMode === opt.id}
                        onClick={() => setDraft((prev) => ({ ...prev, bgPattern: opt.id }))}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {step === 'style' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                <div>
                  <label className="lbl-caps" style={{ fontSize: 11, marginBottom: 8 }}>
                    Card Style
                  </label>
                  <div className="seg">
                    {(
                      [
                        { id: 'glass', label: 'Frosted Glass' },
                        { id: 'solid', label: 'Solid' },
                        { id: 'minimal', label: 'Light Glass' }
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        data-active={surface === opt.id}
                        onClick={() => setDraft((prev) => ({ ...prev, surfaceStyle: opt.id }))}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {surface !== 'solid' && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 16
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700 }}>Frost Blur</div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                        Blur strength behind glass panels ({draft.glassBlur ?? 24}px)
                      </div>
                    </div>
                    <NiceSlider
                      min={0}
                      max={40}
                      step={2}
                      value={draft.glassBlur ?? 24}
                      defaultValue={24}
                      onChange={(val) => setDraft((prev) => ({ ...prev, glassBlur: val }))}
                      style={{ width: 160 }}
                    />
                  </div>
                )}

                <div>
                  <label className="lbl-caps" style={{ fontSize: 11, marginBottom: 8 }}>
                    Corners
                  </label>
                  <div className="seg">
                    {(
                      [
                        { id: 'sharp', label: 'Sharp' },
                        { id: 'rounded', label: 'Rounded' },
                        { id: 'pill', label: 'Extra Round' }
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        data-active={radiusMode === opt.id}
                        onClick={() => setDraft((prev) => ({ ...prev, cornerRadius: opt.id }))}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="lbl-caps" style={{ fontSize: 11, marginBottom: 8 }}>
                    Outlines
                  </label>
                  <div className="seg">
                    {(
                      [
                        { id: 'none', label: 'None' },
                        { id: 'subtle', label: 'Soft' },
                        { id: 'crisp', label: 'Strong' }
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        data-active={borderMode === opt.id}
                        onClick={() => setDraft((prev) => ({ ...prev, borderStyle: opt.id }))}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="lbl-caps" style={{ fontSize: 11, marginBottom: 8 }}>
                    Font
                  </label>
                  <div className="seg">
                    <button
                      type="button"
                      data-active={!draft.fontName}
                      onClick={() => setDraft((prev) => ({ ...prev, fontName: '' }))}
                    >
                      Default
                    </button>
                    {PRESET_FONTS.map((f) => (
                      <button
                        key={f.name}
                        type="button"
                        data-active={draft.fontName === f.name}
                        onClick={() => setDraft((prev) => ({ ...prev, fontName: f.name }))}
                      >
                        {f.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <button
                    type="button"
                    className="btn-plain"
                    onClick={() => setShowAdvancedCss((v) => !v)}
                    style={{
                      fontSize: 12,
                      padding: '6px 10px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6
                    }}
                  >
                    {showAdvancedCss ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                    Advanced: Custom CSS
                  </button>
                  {showAdvancedCss && (
                    <textarea
                      className="inp"
                      rows={4}
                      value={draft.customCss || ''}
                      onChange={(e) => setDraft((prev) => ({ ...prev, customCss: e.target.value }))}
                      placeholder="/* Optional per-theme CSS overrides bundled into .omth */"
                      style={{
                        marginTop: 10,
                        fontFamily: 'monospace',
                        fontSize: 11.5,
                        resize: 'vertical'
                      }}
                    />
                  )}
                </div>
              </div>
            )}

            {step === 'share' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 12 }}>
                  <div>
                    <label className="lbl-caps" style={{ fontSize: 11, marginBottom: 6 }}>
                      Theme Name
                    </label>
                    <input
                      type="text"
                      className="inp"
                      value={draft.name}
                      maxLength={40}
                      onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
                      placeholder="e.g. Midnight Berry"
                    />
                  </div>
                  <div>
                    <label className="lbl-caps" style={{ fontSize: 11, marginBottom: 6 }}>
                      Your Name (optional)
                    </label>
                    <input
                      type="text"
                      className="inp"
                      value={draft.author || ''}
                      maxLength={40}
                      onChange={(e) => setDraft((prev) => ({ ...prev, author: e.target.value }))}
                      placeholder="@yourname"
                    />
                  </div>
                </div>

                {/* Theme Summary Card */}
                <div
                  style={{
                    padding: 14,
                    borderRadius: 14,
                    background: 'var(--glass-bg)',
                    border: '1px solid var(--hairline)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    flexWrap: 'wrap'
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 800 }}>
                      {draft.name.trim() || 'My Theme'}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                      By: {draft.author} • File Size: {estOmthKb} KB
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    {[
                      draft.bg,
                      draft.sidebarBg,
                      draft.cardBg,
                      draft.accent,
                      draft.textPrimary,
                      draft.textSecondary
                    ].map((c, idx) => (
                      <span
                        key={idx}
                        style={{
                          width: 18,
                          height: 18,
                          borderRadius: '50%',
                          background: c,
                          border: '1px solid rgba(255,255,255,0.2)'
                        }}
                      />
                    ))}
                  </div>
                </div>

                <div
                  style={{
                    padding: 16,
                    borderRadius: 14,
                    background: 'var(--glass-bg)',
                    border: '1px solid var(--hairline)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10
                  }}
                >
                  <div style={{ fontSize: 13.5, fontWeight: 800 }}>Export theme file (.omth)</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                    Save your theme as a lightweight <b>.omth</b> file. <br /> Anyone with omus can
                    double-click the <b>.omth</b> file to import it and apply it.
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 4 }}>
                    <button
                      type="button"
                      className="btn-plain"
                      onClick={() => void handleExportOmth()}
                      style={{
                        fontSize: 12.5,
                        padding: '8px 14px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 7
                      }}
                    >
                      <Download size={14} /> Export Theme
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT PANE FOOTER: STEP NAVIGATION */}
          <div className="theme-studio-footer">
            <button
              type="button"
              className="btn-plain"
              disabled={stepIndex === 0}
              onClick={() => {
                if (stepIndex > 0) setStep(STUDIO_STEPS[stepIndex - 1].id)
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                opacity: stepIndex === 0 ? 0.45 : 1
              }}
            >
              <ArrowLeft size={14} /> Back
            </button>

            <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
              Step {stepIndex + 1} of {STUDIO_STEPS.length}
            </span>

            {stepIndex < STUDIO_STEPS.length - 1 ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setStep(STUDIO_STEPS[stepIndex + 1].id)}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                Next: {STUDIO_STEPS[stepIndex + 1].title} <ArrowRight size={14} />
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={handleSave}>
                <Check size={14} /> Finish &amp; Apply
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
