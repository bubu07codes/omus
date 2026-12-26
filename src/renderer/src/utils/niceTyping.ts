/**
 * niceTyping.ts
 * Global, compositor-only character animations for textboxes:
 *  - Typing: buttery, cloud-soft rise from below with smooth alpha fade.
 *  - Deleting: gentle downward drift and smooth alpha dissolve.
 *  - Clearing (Ctrl+A + Backspace or clicking a clear button): soft
 *    staggered cloud-fall and fade.
 *
 * Controlled via `document.documentElement.dataset`:
 *  - `niceTyping`: 'true' | 'false' (defaults to enabled unless 'false')
 *  - `niceTypingIntensity`: 'subtle' | 'normal' | 'playful' (defaults to 'normal')
 *
 * Caches computed font/padding styles on focusin and performs all geometry reads
 * before any DOM writes to eliminate layout thrash and keep typing instant.
 */

export type NiceTypingIntensity = 'subtle' | 'normal' | 'playful'

const TEXT_INPUT_TYPES = new Set(['', 'text', 'search', 'url', 'email'])
const MAX_PARTICLES_AT_ONCE = 24
const CASCADE_CAP = 28

interface CachedInputStyle {
  font: string
  color: string
  letterSpacing: string
  textAlign: string
  fontSize: number
  padLeft: number
  padRight: number
  padTop: number
  padBottom: number
  borderLeft: number
  borderRight: number
  borderTop: number
  borderBottom: number
}

interface IntensityPreset {
  insertDur: number
  insertRise: number
  insertStartScale: number
  insertPeakOpacity: number
  deleteDur: number
  deleteDrop: number
  deleteScale: number
  clearDur: number
  clearDrop: number
  clearScale: number
  clearStagger: number
  clearStaggerCap: number
}

const INTENSITY_PRESETS: Record<NiceTypingIntensity, IntensityPreset> = {
  subtle: {
    insertDur: 300,
    insertRise: 5,
    insertStartScale: 0.94,
    insertPeakOpacity: 0.52,
    deleteDur: 280,
    deleteDrop: 8,
    deleteScale: 0.9,
    clearDur: 360,
    clearDrop: 12,
    clearScale: 0.88,
    clearStagger: 10,
    clearStaggerCap: 130
  },
  normal: {
    insertDur: 380,
    insertRise: 8,
    insertStartScale: 0.9,
    insertPeakOpacity: 0.68,
    deleteDur: 340,
    deleteDrop: 12,
    deleteScale: 0.86,
    clearDur: 440,
    clearDrop: 18,
    clearScale: 0.84,
    clearStagger: 12,
    clearStaggerCap: 160
  },
  playful: {
    insertDur: 460,
    insertRise: 11,
    insertStartScale: 0.86,
    insertPeakOpacity: 0.82,
    deleteDur: 420,
    deleteDrop: 16,
    deleteScale: 0.82,
    clearDur: 520,
    clearDrop: 24,
    clearScale: 0.8,
    clearStagger: 15,
    clearStaggerCap: 200
  }
}

function isEligibleInput(el: EventTarget | null): el is HTMLInputElement {
  if (!(el instanceof HTMLInputElement)) return false
  if (el.readOnly || el.disabled) return false
  return TEXT_INPUT_TYPES.has((el.type || '').toLowerCase())
}

function isEnabled(): boolean {
  if (document.documentElement.dataset.anim === 'off') return false
  if (document.documentElement.dataset.niceTyping === 'false') return false
  return !(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
}

function getIntensity(): IntensityPreset {
  const raw = document.documentElement.dataset.niceTypingIntensity as
    NiceTypingIntensity | undefined
  return (raw && INTENSITY_PRESETS[raw]) || INTENSITY_PRESETS.normal
}

function diffStrings(
  prev: string,
  next: string
): { start: number; deleted: string; inserted: string } {
  let start = 0
  const minLen = Math.min(prev.length, next.length)
  while (start < minLen && prev.charCodeAt(start) === next.charCodeAt(start)) {
    start++
  }
  let prevEnd = prev.length
  let nextEnd = next.length
  while (
    prevEnd > start &&
    nextEnd > start &&
    prev.charCodeAt(prevEnd - 1) === next.charCodeAt(nextEnd - 1)
  ) {
    prevEnd--
    nextEnd--
  }
  return {
    start,
    deleted: prev.slice(start, prevEnd),
    inserted: next.slice(start, nextEnd)
  }
}

export function installNiceTyping(): () => void {
  const prevValues = new WeakMap<HTMLInputElement, string>()
  const styleCache = new WeakMap<HTMLInputElement, CachedInputStyle>()
  const trackedInputs = new Set<HTMLInputElement>()
  let measureCtx: CanvasRenderingContext2D | null = null

  const layer = document.createElement('div')
  layer.id = 'omus-typing-layer'
  layer.setAttribute('aria-hidden', 'true')
  layer.style.cssText =
    'position:fixed;inset:0;pointer-events:none;z-index:9998;overflow:hidden;contain:strict;'
  document.body.appendChild(layer)

  const getCtx = (): CanvasRenderingContext2D | null => {
    if (!measureCtx) {
      const c = document.createElement('canvas')
      measureCtx = c.getContext('2d')
    }
    return measureCtx
  }

  const readInputStyle = (input: HTMLInputElement): CachedInputStyle => {
    const cached = styleCache.get(input)
    if (cached) return cached
    const cs = window.getComputedStyle(input)
    const font =
      cs.font && cs.font.trim()
        ? cs.font
        : `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
    const parsed: CachedInputStyle = {
      font,
      color: cs.color,
      letterSpacing: cs.letterSpacing,
      textAlign: cs.textAlign,
      fontSize: parseFloat(cs.fontSize) || 14,
      padLeft: parseFloat(cs.paddingLeft) || 0,
      padRight: parseFloat(cs.paddingRight) || 0,
      padTop: parseFloat(cs.paddingTop) || 0,
      padBottom: parseFloat(cs.paddingBottom) || 0,
      borderLeft: parseFloat(cs.borderLeftWidth) || 0,
      borderRight: parseFloat(cs.borderRightWidth) || 0,
      borderTop: parseFloat(cs.borderTopWidth) || 0,
      borderBottom: parseFloat(cs.borderBottomWidth) || 0
    }
    styleCache.set(input, parsed)
    return parsed
  }

  const spawnGlyphs = (
    input: HTMLInputElement,
    text: string,
    offsetX: number,
    mode: 'insert' | 'delete' | 'clear',
    style: CachedInputStyle,
    ctx: CanvasRenderingContext2D
  ): void => {
    if (!text || !isEnabled()) return
    if (layer.childElementCount > MAX_PARTICLES_AT_ONCE) return

    const rect = input.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return

    const preset = getIntensity()
    const innerLeft = rect.left + style.borderLeft + style.padLeft
    const innerRight = rect.right - style.borderRight - style.padRight
    const innerTop = rect.top + style.borderTop + style.padTop
    const innerHeight = Math.max(
      style.fontSize,
      rect.height - style.borderTop - style.borderBottom - style.padTop - style.padBottom
    )
    const glyphTop = innerTop + (innerHeight - style.fontSize * 1.18) * 0.5

    let cursorX = innerLeft + offsetX - input.scrollLeft
    if (style.textAlign === 'center') {
      const fullW = ctx.measureText(input.value || text).width
      const boxW = Math.max(0, innerRight - innerLeft)
      cursorX = innerLeft + Math.max(0, (boxW - fullW) * 0.5) + offsetX
    } else if (style.textAlign === 'right' || style.textAlign === 'end') {
      const fullW = ctx.measureText(input.value || text).width
      const boxW = Math.max(0, innerRight - innerLeft)
      cursorX = innerLeft + Math.max(0, boxW - fullW) + offsetX
    }

    const chars = Array.from(text).slice(0, mode === 'clear' ? CASCADE_CAP : 4)

    const items: Array<{ ch: string; x: number; idx: number }> = []
    let runningX = cursorX
    for (let idx = 0; idx < chars.length; idx++) {
      const ch = chars[idx]
      const w = ctx.measureText(ch).width
      const charX = runningX
      runningX += w
      if (!ch.trim()) continue
      if (charX + w < innerLeft - 4 || charX > innerRight + 4) continue
      items.push({ ch, x: charX, idx })
    }
    if (items.length === 0) return

    const frag = document.createDocumentFragment()
    const pendingAnims: Array<{
      span: HTMLSpanElement
      charX: number
      idx: number
    }> = []

    for (const item of items) {
      const span = document.createElement('span')
      span.textContent = item.ch
      span.style.cssText =
        'position:fixed;top:0;left:0;pointer-events:none;user-select:none;white-space:pre;will-change:transform,opacity;'
      span.style.font = style.font
      span.style.letterSpacing = style.letterSpacing
      span.style.lineHeight = '1.18'
      span.style.color = style.color
      span.style.transform = `translate3d(${item.x.toFixed(1)}px, ${glyphTop.toFixed(1)}px, 0)`
      frag.appendChild(span)
      pendingAnims.push({ span, charX: item.x, idx: item.idx })
    }

    layer.appendChild(frag)

    for (const { span, charX, idx } of pendingAnims) {
      if (mode === 'insert') {
        const anim = span.animate(
          [
            {
              opacity: 0,
              transform: `translate3d(${charX.toFixed(1)}px, ${(glyphTop + preset.insertRise).toFixed(1)}px, 0) scale(${preset.insertStartScale})`
            },
            {
              opacity: preset.insertPeakOpacity,
              transform: `translate3d(${charX.toFixed(1)}px, ${(glyphTop + preset.insertRise * 0.18).toFixed(1)}px, 0) scale(0.99)`,
              offset: 0.38
            },
            {
              opacity: 0,
              transform: `translate3d(${charX.toFixed(1)}px, ${glyphTop.toFixed(1)}px, 0) scale(1)`
            }
          ],
          {
            duration: preset.insertDur,
            easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
            fill: 'forwards'
          }
        )
        anim.onfinish = () => span.remove()
      } else if (mode === 'delete') {
        const driftX = charX - 1.5
        const anim = span.animate(
          [
            {
              opacity: 0.78,
              transform: `translate3d(${charX.toFixed(1)}px, ${glyphTop.toFixed(1)}px, 0) scale(1)`
            },
            {
              opacity: 0,
              transform: `translate3d(${driftX.toFixed(1)}px, ${(glyphTop + preset.deleteDrop).toFixed(1)}px, 0) scale(${preset.deleteScale})`
            }
          ],
          {
            duration: preset.deleteDur,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            fill: 'forwards'
          }
        )
        anim.onfinish = () => span.remove()
      } else {
        const delay = Math.min(preset.clearStaggerCap, idx * preset.clearStagger)
        const dropY = glyphTop + preset.clearDrop + (idx % 3) * 2
        const anim = span.animate(
          [
            {
              opacity: 0.76,
              transform: `translate3d(${charX.toFixed(1)}px, ${glyphTop.toFixed(1)}px, 0) scale(1)`
            },
            {
              opacity: 0,
              transform: `translate3d(${charX.toFixed(1)}px, ${dropY.toFixed(1)}px, 0) scale(${preset.clearScale})`
            }
          ],
          {
            duration: preset.clearDur,
            delay,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            fill: 'forwards'
          }
        )
        anim.onfinish = () => span.remove()
      }
    }
  }

  const processChange = (input: HTMLInputElement, prev: string, next: string): void => {
    if (prev === next || !isEnabled()) return
    const ctx = getCtx()
    if (!ctx) return
    const style = readInputStyle(input)
    ctx.font = style.font

    const { start, deleted, inserted } = diffStrings(prev, next)
    const prefixW = start > 0 ? ctx.measureText(prev.slice(0, start)).width : 0

    if (deleted.length > 0 && inserted.length === 0) {
      if (next.length === 0 && deleted.length > 1) {
        spawnGlyphs(input, deleted, prefixW, 'clear', style, ctx)
      } else if (deleted.length <= 4) {
        spawnGlyphs(input, deleted, prefixW, 'delete', style, ctx)
      } else {
        spawnGlyphs(input, deleted, prefixW, 'clear', style, ctx)
      }
    } else if (inserted.length > 0 && inserted.length <= 3 && deleted.length === 0) {
      spawnGlyphs(input, inserted, prefixW, 'insert', style, ctx)
    }
  }

  const onFocusIn = (e: FocusEvent): void => {
    if (!isEligibleInput(e.target)) return
    trackedInputs.add(e.target)
    prevValues.set(e.target, e.target.value)
    readInputStyle(e.target)
  }

  const onInput = (e: Event): void => {
    if (!isEligibleInput(e.target)) return
    const input = e.target
    trackedInputs.add(input)
    const prev = prevValues.get(input) ?? ''
    const next = input.value
    prevValues.set(input, next)
    processChange(input, prev, next)
  }

  const onClick = (): void => {
    if (trackedInputs.size === 0) return
    window.requestAnimationFrame(() => {
      for (const input of trackedInputs) {
        if (!input.isConnected) {
          trackedInputs.delete(input)
          continue
        }
        const prev = prevValues.get(input) ?? ''
        const next = input.value
        if (prev && next === '') {
          prevValues.set(input, '')
          processChange(input, prev, '')
        } else if (prev !== next) {
          prevValues.set(input, next)
        }
      }
    })
  }

  const onResize = (): void => {
    for (const input of trackedInputs) {
      styleCache.delete(input)
    }
  }

  document.addEventListener('focusin', onFocusIn, true)
  document.addEventListener('input', onInput, true)
  document.addEventListener('click', onClick, true)
  window.addEventListener('resize', onResize, { passive: true })

  return () => {
    document.removeEventListener('focusin', onFocusIn, true)
    document.removeEventListener('input', onInput, true)
    document.removeEventListener('click', onClick, true)
    window.removeEventListener('resize', onResize)
    trackedInputs.clear()
    layer.remove()
  }
}
