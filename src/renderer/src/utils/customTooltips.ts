/**
 * Global custom tooltip manager for `omus`.
 * Intercepts native `title` attributes on hover so the OS default tooltip
 * never shows, and renders a single lightweight, spring-animated `.omus-tooltip`
 * clamped neatly inside the viewport.
 */
const SHORTCUT_KEY_RE =
  /^(?:[A-Za-z]|Space|Esc|Escape|Enter|Tab|Del|Delete|Backspace|Up|Down|Left|Right|Home|End|F(?:[1-9]|1[0-2])|[←→↑↓]|(?:Ctrl|Cmd|Alt|Shift|Meta)(?:\+(?:Ctrl|Cmd|Alt|Shift|Meta))*\+.+)$/i

function parseTooltipShortcut(raw: string): { label: string; shortcut: string | null } {
  const match = raw.match(/\s*\(([^()]+)\)\s*$/)
  if (!match || match.index === undefined) return { label: raw, shortcut: null }
  const candidate = match[1].trim()
  if (!SHORTCUT_KEY_RE.test(candidate)) return { label: raw, shortcut: null }
  const label = raw.slice(0, match.index).trimEnd()
  if (!label) return { label: raw, shortcut: null }
  return { label, shortcut: candidate }
}

function shouldShowTooltipShortcuts(): boolean {
  const attr = document.documentElement.dataset.tooltipShortcuts
  if (attr === 'false') return false
  if (attr === 'true') return true
  try {
    return localStorage.getItem('omus.showTooltipShortcuts') !== 'false'
  } catch {
    return true
  }
}

export function installCustomTooltips(): () => void {
  const tip = document.createElement('div')
  tip.className = 'omus-tooltip'
  tip.setAttribute('role', 'tooltip')
  document.body.appendChild(tip)

  let activeTarget: HTMLElement | null = null
  let showTimer: number | null = null
  let hideTimer: number | null = null

  const clearTimers = (): void => {
    if (showTimer !== null) {
      window.clearTimeout(showTimer)
      showTimer = null
    }
    if (hideTimer !== null) {
      window.clearTimeout(hideTimer)
      hideTimer = null
    }
  }

  const stashTitle = (el: HTMLElement): string => {
    const native = el.getAttribute('title')
    if (native !== null && native.trim().length > 0) {
      el.setAttribute('data-omus-tooltip', native)
      el.removeAttribute('title')
    }
    return el.getAttribute('data-omus-tooltip') || ''
  }

  const positionTooltip = (el: HTMLElement): void => {
    const rect = el.getBoundingClientRect()
    const tipRect = tip.getBoundingClientRect()
    const margin = 8
    const gap = 8

    // Prefer above the element; flip below if near the top edge.
    let top = rect.top - tipRect.height - gap
    let placedBelow = false
    if (top < margin) {
      top = rect.bottom + gap
      placedBelow = true
    }
    if (top + tipRect.height > window.innerHeight - margin) {
      top = Math.max(margin, window.innerHeight - tipRect.height - margin)
    }

    let left = rect.left + rect.width / 2 - tipRect.width / 2
    left = Math.max(margin, Math.min(left, window.innerWidth - tipRect.width - margin))

    tip.style.left = `${Math.round(left)}px`
    tip.style.top = `${Math.round(top)}px`
    tip.dataset.side = placedBelow ? 'bottom' : 'top'
  }

  const hide = (): void => {
    clearTimers()
    activeTarget = null
    tip.classList.remove('is-visible')
  }

  const findTooltipTarget = (start: EventTarget | null): HTMLElement | null => {
    let node: Element | null = start instanceof Element ? start : null
    while (node && node !== document.body) {
      if (
        node instanceof HTMLElement &&
        (node.hasAttribute('title') || node.hasAttribute('data-omus-tooltip'))
      ) {
        return node
      }
      node = node.parentElement
    }
    return null
  }

  const onPointerOver = (e: PointerEvent): void => {
    const target = findTooltipTarget(e.target)
    if (!target) {
      hide()
      return
    }
    const text = stashTitle(target)
    if (!text) {
      hide()
      return
    }
    if (target === activeTarget && tip.classList.contains('is-visible')) return

    clearTimers()
    activeTarget = target
    const delay = tip.classList.contains('is-visible') ? 30 : 180
    showTimer = window.setTimeout(() => {
      if (!activeTarget || !document.body.contains(activeTarget)) return
      const currentText = stashTitle(activeTarget)
      if (!currentText) return
      const { label, shortcut } = parseTooltipShortcut(currentText)
      tip.textContent = ''
      const labelEl = document.createElement('span')
      labelEl.className = 'omus-tooltip-label'
      labelEl.textContent = label
      tip.appendChild(labelEl)
      if (shortcut && shouldShowTooltipShortcuts()) {
        const kbdEl = document.createElement('kbd')
        kbdEl.className = 'omus-tooltip-kbd'
        kbdEl.textContent = shortcut
        tip.appendChild(kbdEl)
      }
      tip.style.left = '-9999px'
      tip.style.top = '-9999px'
      positionTooltip(activeTarget)
      tip.classList.add('is-visible')
    }, delay)
  }

  const onPointerOut = (e: PointerEvent): void => {
    if (!activeTarget) return
    const related = e.relatedTarget instanceof Node ? e.relatedTarget : null
    if (related && activeTarget.contains(related)) return
    clearTimers()
    hideTimer = window.setTimeout(() => {
      tip.classList.remove('is-visible')
      activeTarget = null
    }, 60)
  }

  const onPointerDown = (): void => {
    hide()
  }

  const onScrollOrResize = (): void => {
    if (tip.classList.contains('is-visible')) hide()
  }

  document.addEventListener('pointerover', onPointerOver, true)
  document.addEventListener('pointerout', onPointerOut, true)
  document.addEventListener('pointerdown', onPointerDown, true)
  window.addEventListener('scroll', onScrollOrResize, true)
  window.addEventListener('resize', onScrollOrResize)
  window.addEventListener('blur', hide)

  return () => {
    clearTimers()
    document.removeEventListener('pointerover', onPointerOver, true)
    document.removeEventListener('pointerout', onPointerOut, true)
    document.removeEventListener('pointerdown', onPointerDown, true)
    window.removeEventListener('scroll', onScrollOrResize, true)
    window.removeEventListener('resize', onScrollOrResize)
    window.removeEventListener('blur', hide)
    tip.remove()
  }
}
