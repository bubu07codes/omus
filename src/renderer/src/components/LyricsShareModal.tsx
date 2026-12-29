import React, { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, Check, Copy, Download, X } from 'lucide-react'
import type { Track } from '../types'

type CardSwatchId = 'theme' | 'cover-tint' | 'cover-glow' | 'midnight' | 'light'

interface LyricsShareModalProps {
  isOpen: boolean
  onClose: () => void
  track: Track | null
  lines: string[]
  activeIndex: number
  addToast: (title: string, msg?: string, type?: 'success' | 'error' | 'info') => void
}

interface RGB {
  r: number
  g: number
  b: number
}

// Exact vector path from src/renderer/public/logo.svg (viewBox 0 0 58.975715 14.49565)
const OMUS_LOGO_PATH =
  'm 48.716268,139.02493 q -1.715913,0 -3.115737,-0.8128 -1.399823,-0.83538 -2.235202,-2.25778 -0.812801,-1.44498 -0.812801,-3.27378 0,-1.80622 0.812801,-3.22863 0.812801,-1.4224 2.190047,-2.2352 1.399823,-0.83538 3.160892,-0.83538 1.761068,0 3.138314,0.8128 1.399824,0.8128 2.190047,2.23521 0.812801,1.4224 0.812801,3.2512 0,1.85138 -0.835379,3.29636 -0.835379,1.4224 -2.235202,2.2352 -1.377246,0.8128 -3.070581,0.8128 z m 0,-1.69333 q 1.219201,0 2.190046,-0.6096 0.993424,-0.6096 1.557869,-1.67076 0.587022,-1.06116 0.587022,-2.37067 0,-1.30951 -0.587022,-2.34809 -0.564445,-1.03858 -1.557869,-1.64818 -0.970845,-0.6096 -2.190046,-0.6096 -1.219202,0 -2.212625,0.6096 -0.970845,0.6096 -1.557868,1.64818 -0.587023,1.03858 -0.587023,2.34809 0,1.30951 0.587023,2.37067 0.587023,1.06116 1.557868,1.67076 0.993423,0.6096 2.212625,0.6096 z m 9.084405,1.4224 v -12.1017 h 1.693335 v 2.30293 l -0.270933,-0.33866 q 0.496711,-1.06116 1.467557,-1.64818 0.993423,-0.58703 2.167468,-0.58703 1.399824,0 2.528714,0.79023 1.12889,0.79022 1.603024,2.05458 l -0.474134,0.0226 q 0.451556,-1.39982 1.557868,-2.12231 1.12889,-0.74507 2.483559,-0.74507 1.219201,0 2.235202,0.58703 1.038579,0.58702 1.648179,1.6256 0.632179,1.016 0.632179,2.30293 v 7.85708 h -1.693335 v -7.20232 q 0,-1.10631 -0.406401,-1.87396 -0.383822,-0.76764 -1.061156,-1.17404 -0.677334,-0.42898 -1.557869,-0.42898 -0.857956,0 -1.557868,0.42898 -0.699912,0.4064 -1.106312,1.19662 -0.406401,0.76764 -0.406401,1.85138 v 7.20232 h -1.693335 v -7.20232 q 0,-1.10631 -0.4064,-1.87396 -0.383823,-0.76764 -1.061157,-1.17404 -0.677334,-0.42898 -1.557868,-0.42898 -0.880534,0 -1.580446,0.42898 -0.677334,0.4064 -1.083734,1.19662 -0.406401,0.76764 -0.406401,1.85138 v 7.20232 z m 24.753402,0.27093 q -1.264356,0 -2.302935,-0.58702 -1.038579,-0.6096 -1.64818,-1.67076 -0.587023,-1.08373 -0.587023,-2.48356 v -7.63129 h 1.693336 v 7.42809 q 0,0.97085 0.383822,1.71592 0.406401,0.72249 1.106312,1.12889 0.72249,0.4064 1.64818,0.4064 0.92569,0 1.648179,-0.4064 0.72249,-0.42898 1.12889,-1.19663 0.406401,-0.79022 0.406401,-1.87395 v -7.20232 h 1.693335 v 12.1017 h -1.693335 v -2.34809 l 0.383822,0.0903 q -0.428978,1.17404 -1.467557,1.85138 -1.038579,0.67733 -2.393247,0.67733 z m 12.809729,0 q -1.738491,0 -3.048003,-0.88053 -1.309513,-0.88054 -1.896535,-2.39325 l 1.422401,-0.67733 q 0.519289,1.10631 1.444979,1.76106 0.948268,0.65476 2.077158,0.65476 1.083734,0 1.828802,-0.51929 0.745067,-0.54187 0.745067,-1.39982 0,-0.63218 -0.361245,-0.99343 -0.361244,-0.38382 -0.835378,-0.58702 -0.474134,-0.2032 -0.835379,-0.29351 l -1.738491,-0.49671 q -1.670757,-0.47413 -2.415824,-1.33209 -0.745068,-0.85796 -0.745068,-1.98685 0,-1.06115 0.541868,-1.85138 0.541867,-0.79022 1.467557,-1.2192 0.925689,-0.42898 2.054579,-0.42898 1.535291,0 2.77707,0.8128 1.264357,0.79023 1.783646,2.21263 l -1.444979,0.67733 q -0.451556,-1.016 -1.309512,-1.58044 -0.835379,-0.58703 -1.873958,-0.58703 -1.016001,0 -1.625602,0.51929 -0.6096,0.51929 -0.6096,1.30952 0,0.6096 0.316089,0.97084 0.316089,0.36125 0.72249,0.54187 0.428978,0.18062 0.745067,0.27093 l 2.009424,0.58702 q 1.467557,0.42898 2.280358,1.33209 0.835379,0.90312 0.835379,2.12232 0,0.99342 -0.564445,1.78364 -0.541867,0.79023 -1.512713,1.24178 -0.970845,0.42898 -2.235202,0.42898 z'

function extractCoverColor(img: HTMLImageElement): RGB {
  try {
    const c = document.createElement('canvas')
    c.width = 24
    c.height = 24
    const ctx = c.getContext('2d')
    if (!ctx) return { r: 72, g: 138, b: 148 }
    ctx.drawImage(img, 0, 0, 24, 24)
    const data = ctx.getImageData(0, 0, 24, 24).data
    let rSum = 0
    let gSum = 0
    let bSum = 0
    let weightSum = 0
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i]
      const g = data[i + 1]
      const b = data[i + 2]
      const max = Math.max(r, g, b)
      const min = Math.min(r, g, b)
      const sat = max === 0 ? 0 : (max - min) / max
      const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255
      const lumaWeight = luma > 0.14 && luma < 0.86 ? 1 : 0.2
      const weight = (0.35 + sat * 1.65) * lumaWeight
      rSum += r * weight
      gSum += g * weight
      bSum += b * weight
      weightSum += weight
    }
    if (weightSum <= 0) return { r: 72, g: 138, b: 148 }
    return {
      r: Math.round(rSum / weightSum),
      g: Math.round(gSum / weightSum),
      b: Math.round(bSum / weightSum)
    }
  } catch {
    return { r: 72, g: 138, b: 148 }
  }
}

function rgbStr(c: RGB, alpha = 1): string {
  return alpha >= 1 ? `rgb(${c.r}, ${c.g}, ${c.b})` : `rgba(${c.r}, ${c.g}, ${c.b}, ${alpha})`
}

function mixRgb(a: RGB, b: RGB, t: number): RGB {
  return {
    r: Math.round(a.r + (b.r - a.r) * t),
    g: Math.round(a.g + (b.g - a.g) * t),
    b: Math.round(a.b + (b.b - a.b) * t)
  }
}

function relativeLuminance(c: RGB): number {
  return (0.299 * c.r + 0.587 * c.g + 0.114 * c.b) / 255
}

function hexToRgbOrNull(raw: string): RGB | null {
  const s = raw.trim()
  const hex3 = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(s)
  if (hex3) {
    return {
      r: parseInt(hex3[1] + hex3[1], 16),
      g: parseInt(hex3[2] + hex3[2], 16),
      b: parseInt(hex3[3] + hex3[3], 16)
    }
  }
  const hex6 = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(s)
  if (hex6) {
    return {
      r: parseInt(hex6[1], 16),
      g: parseInt(hex6[2], 16),
      b: parseInt(hex6[3], 16)
    }
  }
  const rgbm = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(s)
  if (rgbm) {
    return { r: Number(rgbm[1]), g: Number(rgbm[2]), b: Number(rgbm[3]) }
  }
  return null
}

function wrapCanvasText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return []
  const splitLongWord = (word: string): string[] => {
    if (ctx.measureText(word).width <= maxWidth) return [word]
    const chunks: string[] = []
    let buf = ''
    for (const ch of word) {
      const next = buf + ch
      if (buf && ctx.measureText(next).width > maxWidth) {
        chunks.push(buf)
        buf = ch
      } else {
        buf = next
      }
    }
    if (buf) chunks.push(buf)
    return chunks
  }

  const out: string[] = []
  let current = ''
  for (const rawWord of words) {
    for (const part of splitLongWord(rawWord)) {
      const candidate = current ? `${current} ${part}` : part
      if (!current || ctx.measureText(candidate).width <= maxWidth) {
        current = candidate
      } else {
        out.push(current)
        current = part
      }
    }
  }
  if (current) out.push(current)
  return out
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + w - radius, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
  ctx.lineTo(x + w, y + h - radius)
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h)
  ctx.lineTo(x + radius, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}

function drawOmusSvgLogo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  heightPx: number,
  color: string,
  alpha = 0.9
): void {
  const scale = heightPx / 14.49565
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  ctx.translate(-41.626488, -125.45532)
  const p = new Path2D(OMUS_LOGO_PATH)
  ctx.fillStyle = color
  ctx.strokeStyle = color
  ctx.lineWidth = 1.85208
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.fill(p)
  ctx.stroke(p)
  ctx.restore()
}

export const LyricsShareModal: React.FC<LyricsShareModalProps> = (props) => {
  if (!props.isOpen || !props.track) return null
  return <LyricsShareModalInner key={props.track.id} {...props} track={props.track} />
}

const LyricsShareModalInner: React.FC<
  Omit<LyricsShareModalProps, 'isOpen' | 'track'> & { track: Track }
> = ({ onClose, track, lines, activeIndex, addToast }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const listRef = useRef<HTMLDivElement | null>(null)
  const coverImgRef = useRef<{ src: string; img: HTMLImageElement } | null>(null)
  const [step, setStep] = useState<'pick' | 'preview'>('pick')
  const [swatch, setSwatch] = useState<CardSwatchId>('theme')
  const [copied, setCopied] = useState(false)
  const [coverPalette, setCoverPalette] = useState<RGB>({ r: 74, g: 136, b: 148 })

  const nonEmptyLines = useMemo(
    () =>
      lines.map((text, idx) => ({ text: text.trim(), idx })).filter((item) => item.text.length > 0),
    [lines]
  )

  const [selectedIndices, setSelectedIndices] = useState<number[]>(() => {
    if (nonEmptyLines.length === 0) return []
    const anchor = activeIndex >= 0 ? activeIndex : 0
    let startPos = nonEmptyLines.findIndex((l) => l.idx >= anchor)
    if (startPos < 0) startPos = 0
    return nonEmptyLines.slice(startPos, startPos + 2).map((l) => l.idx)
  })

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopImmediatePropagation()
        onClose()
      } else if (e.key === 'Enter' && step === 'pick' && selectedIndices.length > 0) {
        const target = e.target as HTMLElement | null
        if (target?.closest('button.lyrics-share-pill, button.btn-plain')) return
        e.preventDefault()
        setStep('preview')
      }
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [onClose, step, selectedIndices.length])

  useEffect(() => {
    if (!track.cover) return
    let cancelled = false
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      if (!cancelled) setCoverPalette(extractCoverColor(img))
    }
    img.src = track.cover
    return () => {
      cancelled = true
    }
  }, [track.cover])

  useEffect(() => {
    if (step !== 'pick') return
    const container = listRef.current
    if (!container) return
    const firstSelected = container.querySelector<HTMLElement>('[data-selected="true"]')
    if (firstSelected) {
      firstSelected.scrollIntoView({ block: 'center', behavior: 'instant' })
    }
  }, [step])

  const selectedTexts = useMemo(() => {
    const idxSet = new Set(selectedIndices)
    return nonEmptyLines.filter((item) => idxSet.has(item.idx)).map((item) => item.text)
  }, [nonEmptyLines, selectedIndices])

  const toggleLineIndex = (idx: number): void => {
    setSelectedIndices((prev) => {
      if (prev.includes(idx)) {
        if (prev.length <= 1) return prev
        return prev.filter((i) => i !== idx)
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), idx].sort((a, b) => a - b)
      }
      return [...prev, idx].sort((a, b) => a - b)
    })
  }

  useEffect(() => {
    if (step !== 'preview') return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let cancelled = false

    const renderCard = (coverImg: HTMLImageElement | null): void => {
      if (cancelled) return
      const dominant = coverImg ? extractCoverColor(coverImg) : { r: 74, g: 136, b: 148 }

      const W = 1080
      const H = 1080
      canvas.width = W
      canvas.height = H

      const rootStyle = getComputedStyle(document.documentElement)
      const themeCanvas = rootStyle.getPropertyValue('--surface-canvas').trim() || '#121218'
      const themeBg = rootStyle.getPropertyValue('--bg').trim() || '#09090d'
      const themeAccent = rootStyle.getPropertyValue('--accent').trim() || '#a78bfa'
      const themeFg = rootStyle.getPropertyValue('--text-primary').trim() || '#f8fafc'
      const themeMuted =
        rootStyle.getPropertyValue('--text-secondary').trim() || 'rgba(248,250,252,0.68)'
      const parsedThemeBg = hexToRgbOrNull(themeBg) || hexToRgbOrNull(themeCanvas)
      const isThemeLight = parsedThemeBg ? relativeLuminance(parsedThemeBg) > 0.52 : false

      let outerTop = themeCanvas
      let outerBottom = themeBg
      let cardBgTop = themeCanvas
      let cardBgBottom = themeBg
      let cardFg = themeFg
      let cardFgMuted = themeMuted
      let accentColor = themeAccent
      let borderStroke = isThemeLight ? 'rgba(15, 23, 42, 0.12)' : 'rgba(255, 255, 255, 0.14)'
      let logoAlpha = 0.52

      if (swatch === 'cover-tint') {
        outerTop = rgbStr(mixRgb(dominant, { r: 10, g: 12, b: 16 }, 0.35))
        outerBottom = rgbStr(mixRgb(dominant, { r: 5, g: 6, b: 9 }, 0.88))
        cardBgTop = rgbStr(mixRgb(dominant, { r: 255, g: 255, b: 255 }, 0.12))
        cardBgBottom = rgbStr(mixRgb(dominant, { r: 0, g: 0, b: 0 }, 0.08))
        const isBright = relativeLuminance(dominant) > 0.42
        cardFg = isBright ? '#0c0d10' : '#ffffff'
        cardFgMuted = isBright ? 'rgba(12, 13, 16, 0.72)' : 'rgba(255, 255, 255, 0.74)'
        accentColor = cardFg
        borderStroke = isBright ? 'rgba(0, 0, 0, 0.12)' : 'rgba(255, 255, 255, 0.16)'
      } else if (swatch === 'cover-glow') {
        outerTop = '#0e0f14'
        outerBottom = '#07080b'
        cardBgTop = 'rgba(16, 17, 22, 0.62)'
        cardBgBottom = 'rgba(10, 11, 16, 0.78)'
        cardFg = '#ffffff'
        cardFgMuted = 'rgba(255, 255, 255, 0.72)'
        accentColor = rgbStr(mixRgb(dominant, { r: 255, g: 255, b: 255 }, 0.35))
        borderStroke = 'rgba(255, 255, 255, 0.18)'
      } else if (swatch === 'midnight') {
        outerTop = '#16161b'
        outerBottom = '#08080b'
        cardBgTop = '#141418'
        cardBgBottom = '#0d0d11'
        cardFg = '#fafafa'
        cardFgMuted = 'rgba(250, 250, 250, 0.66)'
        accentColor = '#a78bfa'
        borderStroke = 'rgba(255, 255, 255, 0.12)'
      } else if (swatch === 'light') {
        outerTop = '#e5e9f0'
        outerBottom = '#cbd5e1'
        cardBgTop = '#ffffff'
        cardBgBottom = '#f4f6f9'
        cardFg = '#0f172a'
        cardFgMuted = 'rgba(15, 23, 42, 0.64)'
        accentColor = '#4f46e5'
        borderStroke = 'rgba(15, 23, 42, 0.1)'
        logoAlpha = 0.5
      }

      // 1. Rich ambient backdrop
      const outerGrad = ctx.createLinearGradient(0, 0, W, H)
      outerGrad.addColorStop(0, outerTop)
      outerGrad.addColorStop(1, outerBottom)
      ctx.fillStyle = outerGrad
      ctx.fillRect(0, 0, W, H)

      if (coverImg && (swatch === 'cover-glow' || swatch === 'theme')) {
        ctx.save()
        ctx.globalAlpha = swatch === 'cover-glow' ? 0.56 : isThemeLight ? 0.16 : 0.24
        ctx.filter = 'blur(56px) saturate(1.35)'
        const scale = Math.max(W / coverImg.width, H / coverImg.height) * 1.18
        const dw = coverImg.width * scale
        const dh = coverImg.height * scale
        ctx.drawImage(coverImg, (W - dw) / 2, (H - dh) / 2, dw, dh)
        ctx.restore()

        ctx.fillStyle =
          swatch === 'cover-glow'
            ? 'rgba(6, 7, 10, 0.42)'
            : isThemeLight
              ? 'rgba(255, 255, 255, 0.42)'
              : 'rgba(6, 7, 10, 0.34)'
        ctx.fillRect(0, 0, W, H)
      }

      if (swatch === 'theme') {
        const radial = ctx.createRadialGradient(W * 0.82, H * 0.18, 30, W * 0.82, H * 0.18, 620)
        radial.addColorStop(0, accentColor)
        radial.addColorStop(1, 'transparent')
        ctx.save()
        ctx.globalAlpha = 0.18
        ctx.fillStyle = radial
        ctx.fillRect(0, 0, W, H)
        ctx.restore()
      }

      // 2. Floating studio card
      const cardPad = 68
      const cardX = cardPad
      const cardY = cardPad
      const cardW = W - cardPad * 2
      const cardH = H - cardPad * 2
      const innerPad = 64

      ctx.save()
      ctx.shadowColor = 'rgba(0, 0, 0, 0.38)'
      ctx.shadowBlur = 48
      ctx.shadowOffsetY = 20
      roundRectPath(ctx, cardX, cardY, cardW, cardH, 38)
      const cardGrad = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH)
      cardGrad.addColorStop(0, cardBgTop)
      cardGrad.addColorStop(1, cardBgBottom)
      ctx.fillStyle = cardGrad
      ctx.fill()
      ctx.restore()

      // Crisp 1.5px inner rim highlight
      ctx.save()
      roundRectPath(ctx, cardX, cardY, cardW, cardH, 38)
      ctx.strokeStyle = borderStroke
      ctx.lineWidth = 2
      ctx.stroke()
      ctx.restore()

      // 3. Header: Cover Art + Title + Artist
      const contentX = cardX + innerPad
      const headerY = cardY + innerPad
      const coverSize = 96

      if (coverImg) {
        ctx.save()
        ctx.shadowColor = 'rgba(0, 0, 0, 0.28)'
        ctx.shadowBlur = 18
        ctx.shadowOffsetY = 6
        roundRectPath(ctx, contentX, headerY, coverSize, coverSize, 18)
        ctx.fillStyle = '#000'
        ctx.fill()
        ctx.restore()

        ctx.save()
        roundRectPath(ctx, contentX, headerY, coverSize, coverSize, 18)
        ctx.clip()
        const s = Math.max(coverSize / coverImg.width, coverSize / coverImg.height)
        const cw = coverImg.width * s
        const ch = coverImg.height * s
        ctx.drawImage(
          coverImg,
          contentX + (coverSize - cw) / 2,
          headerY + (coverSize - ch) / 2,
          cw,
          ch
        )
        ctx.restore()
      } else {
        ctx.save()
        roundRectPath(ctx, contentX, headerY, coverSize, coverSize, 18)
        ctx.fillStyle = 'rgba(128, 128, 128, 0.22)'
        ctx.fill()
        ctx.restore()
      }

      const metaX = contentX + coverSize + 24
      const metaMaxW = cardX + cardW - innerPad - metaX
      ctx.fillStyle = cardFg
      ctx.font = '800 32px "Plus Jakarta Sans", "Inter", "Segoe UI", system-ui, sans-serif'
      ctx.textBaseline = 'top'
      let titleText = track.title || 'Untitled'
      while (ctx.measureText(titleText).width > metaMaxW && titleText.length > 4) {
        titleText = `${titleText.slice(0, -2)}…`
      }
      ctx.fillText(titleText, metaX, headerY + 14)

      ctx.fillStyle = cardFgMuted
      ctx.font = '600 24px "Plus Jakarta Sans", "Inter", "Segoe UI", system-ui, sans-serif'
      let artistText = track.artist || 'Unknown Artist'
      while (ctx.measureText(artistText).width > metaMaxW && artistText.length > 4) {
        artistText = `${artistText.slice(0, -2)}…`
      }
      ctx.fillText(artistText, metaX, headerY + 56)

      // 4. Lyric lines — optically centered in the middle zone
      const quoteLinesToDraw = selectedTexts.length > 0 ? selectedTexts : [track.title || '']
      const maxTextW = cardW - innerPad * 2
      let fontSize = quoteLinesToDraw.length >= 4 ? 44 : quoteLinesToDraw.length === 3 ? 50 : 58
      let lineHeight = Math.round(fontSize * 1.24)
      let blockGap = Math.round(fontSize * 0.36)

      const measureTotalHeight = (fs: number): { blocks: string[][]; totalH: number } => {
        ctx.font = `800 ${fs}px "Plus Jakarta Sans", "Inter", "Segoe UI", system-ui, sans-serif`
        const lh = Math.round(fs * 1.24)
        const bg = Math.round(fs * 0.36)
        const blocks = quoteLinesToDraw.map((line) => wrapCanvasText(ctx, line, maxTextW))
        const totalLines = blocks.reduce((acc, b) => acc + b.length, 0)
        const totalH = totalLines * lh + Math.max(0, blocks.length - 1) * bg
        return { blocks, totalH }
      }

      const zoneTop = headerY + coverSize + 44
      const zoneBottom = cardY + cardH - innerPad - 58
      const maxZoneH = zoneBottom - zoneTop

      let measured = measureTotalHeight(fontSize)
      while (measured.totalH > maxZoneH && fontSize > 22) {
        fontSize -= 2
        lineHeight = Math.round(fontSize * 1.24)
        blockGap = Math.round(fontSize * 0.36)
        measured = measureTotalHeight(fontSize)
      }

      let cursorY = Math.round(zoneTop + Math.max(0, (maxZoneH - measured.totalH) / 2))
      ctx.save()
      ctx.beginPath()
      ctx.rect(contentX - 4, zoneTop - 4, maxTextW + 8, maxZoneH + 8)
      ctx.clip()
      ctx.fillStyle = cardFg
      ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", "Inter", "Segoe UI", system-ui, sans-serif`
      ctx.textBaseline = 'top'
      measured.blocks.forEach((block) => {
        block.forEach((wLine) => {
          ctx.fillText(wLine, contentX, cursorY)
          cursorY += lineHeight
        })
        cursorY += blockGap
      })
      ctx.restore()

      // 5. Bottom corner: clean omus SVG logo only, blended into the corner
      const logoH = 38
      const logoW = logoH * (58.975715 / 14.49565)
      const logoX = cardX + cardW - 52 - logoW
      const logoY = cardY + cardH - 46 - logoH
      drawOmusSvgLogo(ctx, logoX, logoY, logoH, cardFg, logoAlpha)
    }

    if (track.cover) {
      if (coverImgRef.current?.src === track.cover) {
        renderCard(coverImgRef.current.img)
      } else {
        const img = new Image()
        img.crossOrigin = 'anonymous'
        img.onload = () => {
          coverImgRef.current = { src: track.cover, img }
          renderCard(img)
        }
        img.onerror = () => renderCard(null)
        img.src = track.cover
      }
    } else {
      renderCard(null)
    }

    return () => {
      cancelled = true
    }
  }, [step, track, selectedTexts, swatch])

  const handleCopyImage = async (): Promise<void> => {
    const canvas = canvasRef.current
    if (!canvas) return
    try {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
      if (!blob) throw new Error('Failed to generate PNG')
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
      setCopied(true)
      addToast('Copied lyric card', 'Ready to paste anywhere', 'success')
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      addToast('Clipboard copy failed', 'Try saving as PNG instead', 'error')
    }
  }

  const handleDownloadPng = (): void => {
    const canvas = canvasRef.current
    if (!canvas) return
    const url = canvas.toDataURL('image/png')
    const link = document.createElement('a')
    const safeName = `${track.title || 'lyrics'}-omus`.replace(/[^a-z0-9-_]+/gi, '_')
    link.download = `${safeName}.png`
    link.href = url
    link.click()
    addToast('Saved lyric card', `${safeName}.png downloaded`, 'success')
  }

  const swatches: Array<{ id: CardSwatchId; label: string; bg: string }> = [
    {
      id: 'theme',
      label: 'Original Theme',
      bg: 'linear-gradient(135deg, var(--accent), var(--surface-canvas))'
    },
    { id: 'cover-tint', label: 'Album Color', bg: rgbStr(coverPalette) },
    {
      id: 'cover-glow',
      label: 'Album Glow',
      bg: `linear-gradient(180deg, ${rgbStr(coverPalette)}, #0b0c10)`
    },
    { id: 'midnight', label: 'Midnight', bg: '#141418' },
    { id: 'light', label: 'Minimal Light', bg: '#f8fafc' }
  ]

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal lyrics-share-modal"
        style={{ maxWidth: 480, width: '92vw' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {step === 'preview' && (
              <button
                type="button"
                className="btn-plain"
                onClick={() => setStep('pick')}
                title="Back to line selection"
              >
                <ArrowLeft size={16} />
              </button>
            )}
            <div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>
                {step === 'pick' ? 'Create Lyric Card' : 'Share Lyric Card'}
              </h3>
              <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                {step === 'pick'
                  ? `Pick 1–4 lines to include (${selectedIndices.length}/4 selected)`
                  : `${track.title} · ${track.artist || 'Unknown Artist'}`}
              </div>
            </div>
          </div>
          <button type="button" className="btn-plain" onClick={onClose} title="Close (Esc)">
            <X size={16} />
          </button>
        </div>

        {step === 'pick' ? (
          <>
            <div
              ref={listRef}
              className="lyrics-share-pill-list"
              style={{
                background: `linear-gradient(180deg, ${rgbStr(coverPalette, 0.22)} 0%, transparent 100%)`
              }}
            >
              {nonEmptyLines.length === 0 ? (
                <div style={{ padding: 28, textAlign: 'center', color: 'var(--text-secondary)' }}>
                  No lyric lines available for this track.
                </div>
              ) : (
                nonEmptyLines.map((item) => {
                  const selected = selectedIndices.includes(item.idx)
                  return (
                    <button
                      key={item.idx}
                      type="button"
                      className="lyrics-share-pill"
                      data-selected={selected}
                      onClick={() => toggleLineIndex(item.idx)}
                    >
                      {item.text}
                    </button>
                  )
                })
              )}
            </div>
            <div className="modal-foot" style={{ justifyContent: 'space-between' }}>
              <button type="button" className="btn-plain" onClick={onClose}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary btn-pill"
                style={{ padding: '10px 28px', fontSize: 13.5 }}
                disabled={selectedIndices.length === 0}
                onClick={() => setStep('preview')}
              >
                Continue
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="lyrics-share-preview-body">
              <canvas ref={canvasRef} className="lyrics-share-canvas" />
              <div className="lyrics-share-swatches">
                {swatches.map((sw) => (
                  <button
                    key={sw.id}
                    type="button"
                    className="lyrics-share-swatch"
                    data-active={swatch === sw.id}
                    title={sw.label}
                    aria-label={sw.label}
                    style={{ background: sw.bg }}
                    onClick={() => setSwatch(sw.id)}
                  />
                ))}
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', fontWeight: 600 }}>
                Style: {swatches.find((s) => s.id === swatch)?.label ?? swatch}
              </div>
            </div>
            <div className="modal-foot">
              <button type="button" className="btn-plain" onClick={() => setStep('pick')}>
                Edit lines
              </button>
              <button type="button" className="btn btn-ghost" onClick={handleDownloadPng}>
                <Download size={14} /> Save PNG
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void handleCopyImage()}
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? 'Copied!' : 'Copy Image'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
