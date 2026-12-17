import { useEffect, useState } from 'react'

/**
 * Extracts a readable, vibrant accent color from a track cover image URL.
 * Clamps lightness into a balanced range so dark covers never produce muddy
 * near-black accents. Returns null if no cover is present or pixel sampling fails.
 */
function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h = 0
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0)
  else if (max === gn) h = (bn - rn) / d + 2
  else h = (rn - gn) / d + 4
  return [h / 6, s, l]
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) {
    const v = Math.round(l * 255)
    return [v, v, v]
  }
  const hue2rgb = (p: number, q: number, t: number): number => {
    let tt = t
    if (tt < 0) tt += 1
    if (tt > 1) tt -= 1
    if (tt < 1 / 6) return p + (q - p) * 6 * tt
    if (tt < 1 / 2) return q
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6
    return p
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s
  const p = 2 * l - q
  return [
    Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, h) * 255),
    Math.round(hue2rgb(p, q, h - 1 / 3) * 255)
  ]
}

export function useCoverAccentColor(cover?: string): string | null {
  const [extracted, setExtracted] = useState<{ cover: string; color: string } | null>(null)

  useEffect(() => {
    if (!cover) return
    let cancelled = false
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      if (cancelled) return
      try {
        const canvas = document.createElement('canvas')
        canvas.width = 16
        canvas.height = 16
        const ctx = canvas.getContext('2d')
        if (!ctx) return
        ctx.drawImage(img, 0, 0, 16, 16)
        const data = ctx.getImageData(0, 0, 16, 16).data
        let bestScore = -1
        let bestR = 120
        let bestG = 120
        let bestB = 140
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i]
          const g = data[i + 1]
          const b = data[i + 2]
          const max = Math.max(r, g, b)
          const min = Math.min(r, g, b)
          const sat = max === 0 ? 0 : (max - min) / max
          const lum = (r + g + b) / 3
          if (lum < 58 || lum > 235) continue
          const score = sat * 2 + (1 - Math.abs(lum - 145) / 145) * 0.65
          if (score > bestScore) {
            bestScore = score
            bestR = r
            bestG = g
            bestB = b
          }
        }
        if (bestScore >= 0) {
          const [h, s, l] = rgbToHsl(bestR, bestG, bestB)
          const clampedL = Math.min(0.86, Math.max(0.74, l))
          const clampedS = s > 0.08 ? Math.min(0.68, Math.max(0.28, s)) : s
          const [outR, outG, outB] = hslToRgb(h, clampedS, clampedL)
          setExtracted({ cover, color: `rgb(${outR}, ${outG}, ${outB})` })
        }
      } catch {
        /* ignore decode errors */
      }
    }
    img.src = cover
    return () => {
      cancelled = true
    }
  }, [cover])

  return cover && extracted?.cover === cover ? extracted.color : null
}
