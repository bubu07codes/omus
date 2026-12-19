// .omth — the omus portable theme container format.
//
// File layout: [ "OMUSTHM1" magic ][ gzip-9( compact theme JSON ) ]
//
// Self-identifying, compressed, and dependency-free (Node zlib only).
// decodeOmth() accepts OMUSTHM1+gzip, headerless gzip, or plain JSON fallbacks
// and validates every field before returning a theme object.
import { gzipSync, gunzipSync } from 'zlib'

export const OMTH_MAGIC = 'OMUSTHM1'
const HEX_COLOR_RE = /^#[0-9a-f]{6}$/i
const MAX_BG_IMAGE_CHARS = 1_500_000

export interface OmthTheme {
  name: string
  author?: string
  bg: string
  sidebarBg: string
  cardBg: string
  textPrimary: string
  textSecondary: string
  accent: string
  surfaceStyle?: 'glass' | 'solid' | 'minimal'
  cornerRadius?: 'sharp' | 'rounded' | 'pill'
  glassBlur?: number
  borderStyle?: 'none' | 'subtle' | 'crisp'
  bgPattern?: 'none' | 'radial' | 'diagonal'
  bgImage?: string
  bgImageOpacity?: number
  bgImageBlur?: number
  fontName?: string
  customCss?: string
}

function clampNum(v: unknown, min: number, max: number): number | undefined {
  if (typeof v !== 'number' || !Number.isFinite(v)) return undefined
  return Math.min(max, Math.max(min, v))
}

function sanitizeOmth(raw: unknown): OmthTheme | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const r = raw as Record<string, unknown>

  if (typeof r.name !== 'string') return null
  const name = r.name.trim().slice(0, 40)
  if (!name) return null

  const colorKeys = ['bg', 'sidebarBg', 'cardBg', 'textPrimary', 'textSecondary', 'accent'] as const
  for (const k of colorKeys) {
    if (typeof r[k] !== 'string' || !HEX_COLOR_RE.test(r[k] as string)) {
      return null
    }
  }

  const out: OmthTheme = {
    name,
    bg: r.bg as string,
    sidebarBg: r.sidebarBg as string,
    cardBg: r.cardBg as string,
    textPrimary: r.textPrimary as string,
    textSecondary: r.textSecondary as string,
    accent: r.accent as string
  }

  if (typeof r.author === 'string' && r.author.trim()) {
    out.author = r.author.trim().slice(0, 40)
  }
  if (r.surfaceStyle === 'glass' || r.surfaceStyle === 'solid' || r.surfaceStyle === 'minimal') {
    out.surfaceStyle = r.surfaceStyle
  }
  if (r.cornerRadius === 'sharp' || r.cornerRadius === 'rounded' || r.cornerRadius === 'pill') {
    out.cornerRadius = r.cornerRadius
  }
  const glassBlur = clampNum(r.glassBlur, 0, 40)
  if (glassBlur !== undefined) out.glassBlur = Math.round(glassBlur)

  if (r.borderStyle === 'none' || r.borderStyle === 'subtle' || r.borderStyle === 'crisp') {
    out.borderStyle = r.borderStyle
  }
  if (r.bgPattern === 'none' || r.bgPattern === 'radial' || r.bgPattern === 'diagonal') {
    out.bgPattern = r.bgPattern
  }
  if (
    typeof r.bgImage === 'string' &&
    r.bgImage.startsWith('data:image/') &&
    r.bgImage.length <= MAX_BG_IMAGE_CHARS
  ) {
    out.bgImage = r.bgImage
  }
  const bgImageOpacity = clampNum(r.bgImageOpacity, 0.04, 0.45)
  if (bgImageOpacity !== undefined) out.bgImageOpacity = Math.round(bgImageOpacity * 100) / 100

  const bgImageBlur = clampNum(r.bgImageBlur, 0, 40)
  if (bgImageBlur !== undefined) out.bgImageBlur = Math.round(bgImageBlur)

  if (typeof r.fontName === 'string' && r.fontName.trim()) {
    out.fontName = r.fontName.trim().slice(0, 40)
  }
  if (typeof r.customCss === 'string' && r.customCss.trim()) {
    out.customCss = r.customCss.slice(0, 16000)
  }

  return out
}

function parseThemeJson(body: Buffer): OmthTheme | null {
  try {
    return sanitizeOmth(JSON.parse(body.toString('utf-8')))
  } catch {
    return null
  }
}

/** Compress a theme into the optimized .omth container. */
export function encodeOmth(theme: OmthTheme): Buffer {
  const clean = sanitizeOmth(theme)
  if (!clean) {
    throw new Error('Cannot encode invalid theme')
  }
  // Omit default values to keep .omth files ultra-compact
  const compact: Record<string, unknown> = {
    name: clean.name,
    bg: clean.bg,
    sidebarBg: clean.sidebarBg,
    cardBg: clean.cardBg,
    textPrimary: clean.textPrimary,
    textSecondary: clean.textSecondary,
    accent: clean.accent
  }
  if (clean.author) compact.author = clean.author
  if (clean.surfaceStyle && clean.surfaceStyle !== 'glass')
    compact.surfaceStyle = clean.surfaceStyle
  if (clean.cornerRadius && clean.cornerRadius !== 'rounded')
    compact.cornerRadius = clean.cornerRadius
  if (clean.glassBlur !== undefined && clean.glassBlur !== 24) compact.glassBlur = clean.glassBlur
  if (clean.borderStyle && clean.borderStyle !== 'subtle') compact.borderStyle = clean.borderStyle
  if (clean.bgPattern && clean.bgPattern !== 'none') compact.bgPattern = clean.bgPattern
  if (clean.bgImage) {
    compact.bgImage = clean.bgImage
    if (clean.bgImageOpacity !== undefined && clean.bgImageOpacity !== 0.18) {
      compact.bgImageOpacity = clean.bgImageOpacity
    }
    if (clean.bgImageBlur !== undefined && clean.bgImageBlur !== 14) {
      compact.bgImageBlur = clean.bgImageBlur
    }
  }
  if (clean.fontName) compact.fontName = clean.fontName
  if (clean.customCss) compact.customCss = clean.customCss

  const json = Buffer.from(JSON.stringify(compact), 'utf-8')
  return Buffer.concat([Buffer.from(OMTH_MAGIC, 'utf-8'), gzipSync(json, { level: 9 })])
}

/**
 * Decode a .omth file (or headerless gzip / plain JSON fallback) into a validated theme.
 * Returns null if unreadable or invalid.
 */
export function decodeOmth(buf: Buffer): OmthTheme | null {
  if (
    buf.length > OMTH_MAGIC.length &&
    buf.subarray(0, OMTH_MAGIC.length).toString('utf-8') === OMTH_MAGIC
  ) {
    try {
      return parseThemeJson(gunzipSync(buf.subarray(OMTH_MAGIC.length)))
    } catch {
      return null
    }
  }

  try {
    const fromGzip = parseThemeJson(gunzipSync(buf))
    if (fromGzip) return fromGzip
  } catch {
    /* not gzip — try plain JSON */
  }

  return parseThemeJson(buf)
}
