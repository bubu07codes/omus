/**
 * Global custom tooltip manager for `omus`.
 * Intercepts native `title` attributes on hover so the OS default tooltip
 * never shows, and renders a single lightweight, spring-animated `.omus-tooltip`
 * clamped neatly inside the viewport.
 */
const SHORTCUT_KEY_RE =
  /^(?:[A-Za-z0-9/?+\-.,[\]]|Space|Esc|Escape|Enter|Tab|Del|Delete|Backspace|Up|Down|Left|Right|Home|End|F(?:[1-9]|1[0-2])|[←→↑↓⌘⌥⇧]+(?:\/[←→↑↓⌘⌥⇧]+)*|(?:Ctrl|Cmd|Alt|Shift|Meta)(?:\s*\+\s*(?:Ctrl|Cmd|Alt|Shift|Meta))*\s*\+\s*[^\s]+(?:\s*\/\s*[^\s]+)?)$/i

const CONTROL_SEL =
  'button, a, [role="button"], [role="tab"], input, select, textarea, label, [data-shortcut]'

function parseTooltipShortcut(
  raw: string,
  allowShortcutBadge: boolean
): { label: string; shortcut: string | null } {
  if (!allowShortcutBadge) return { label: raw, shortcut: null }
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
    if (el.hasAttribute('title')) {
      const native = el.getAttribute('title')
      if (native !== null && native.trim().length > 0) {
        el.setAttribute('data-omus-tooltip', native)
      } else {
        el.removeAttribute('data-omus-tooltip')
      }
      el.removeAttribute('title')
    }
    return el.getAttribute('data-omus-tooltip') || ''
  }

  const positionTooltip = (el: HTMLElement): void => {
    const rect = el.getBoundingClientRect()
    const tipW = tip.offsetWidth
    const tipH = tip.offsetHeight
    const titlebarH =
      parseInt(getComputedStyle(document.documentElement).getPropertyValue('--titlebar-h'), 10) || 0
    const margin = 8
    const topSafe = Math.max(margin, titlebarH + 4)
    const gap = 8

    // Prefer above the element; flip below if near the top edge/titlebar.
    let top = rect.top - tipH - gap
    let placedBelow = false
    if (top < topSafe) {
      top = rect.bottom + gap
      placedBelow = true
    }
    if (top + tipH > window.innerHeight - margin) {
      top = Math.max(topSafe, window.innerHeight - tipH - margin)
    }

    let left = rect.left + rect.width / 2 - tipW / 2
    left = Math.max(margin, Math.min(left, window.innerWidth - tipW - margin))

    tip.style.left = `${Math.round(left)}px`
    tip.style.top = `${Math.round(top)}px`
    tip.dataset.side = placedBelow ? 'bottom' : 'top'
  }

  const renderAndShow = (target: HTMLElement): void => {
    if (!document.body.contains(target)) return
    const currentText = stashTitle(target)
    if (!currentText) {
      hide()
      return
    }
    const isControl = target.matches(CONTROL_SEL) || Boolean(target.closest(CONTROL_SEL))
    const { label, shortcut } = parseTooltipShortcut(currentText, isControl)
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
    positionTooltip(target)
    tip.classList.add('is-visible')
  }

  const targetObserver = new MutationObserver(() => {
    if (!activeTarget) return
    if (!activeTarget.isConnected) {
      hide()
      return
    }
    if (activeTarget.hasAttribute('title') && tip.classList.contains('is-visible')) {
      renderAndShow(activeTarget)
    }
  })

  const hide = (): void => {
    clearTimers()
    targetObserver.disconnect()
    activeTarget = null
    tip.classList.remove('is-visible')
  }

  const findTooltipTarget = (start: EventTarget | null): HTMLElement | null => {
    let node: Element | null = start instanceof Element ? start : null
    if (node?.closest('.mini-player')) return null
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

  const activateTarget = (target: HTMLElement, delayMs: number): void => {
    const text = stashTitle(target)
    if (!text) {
      hide()
      return
    }
    if (target === activeTarget && tip.classList.contains('is-visible')) {
      renderAndShow(target)
      return
    }

    clearTimers()
    targetObserver.disconnect()
    activeTarget = target
    targetObserver.observe(target, {
      attributes: true,
      attributeFilter: ['title', 'data-omus-tooltip']
    })
    showTimer = window.setTimeout(() => {
      if (!activeTarget || !activeTarget.isConnected) {
        hide()
        return
      }
      renderAndShow(activeTarget)
    }, delayMs)
  }

  const onPointerOver = (e: PointerEvent): void => {
    const target = findTooltipTarget(e.target)
    if (!target) {
      hide()
      return
    }
    const delay = tip.classList.contains('is-visible') ? 30 : 180
    activateTarget(target, delay)
  }

  const onPointerOut = (e: PointerEvent): void => {
    if (!activeTarget) return
    const related = e.relatedTarget instanceof Node ? e.relatedTarget : null
    if (related && activeTarget.contains(related)) return
    clearTimers()
    hideTimer = window.setTimeout(() => {
      hide()
    }, 60)
  }

  const onPointerMove = (): void => {
    if (activeTarget && !activeTarget.isConnected) {
      hide()
    }
  }

  const onFocusIn = (e: FocusEvent): void => {
    const el = e.target instanceof HTMLElement ? findTooltipTarget(e.target) : null
    if (!el || !el.matches(':focus-visible')) return
    activateTarget(el, 120)
  }

  const onFocusOut = (): void => {
    hide()
  }

  const onPointerDown = (): void => {
    hide()
  }

  const onKeyDown = (): void => {
    if (tip.classList.contains('is-visible') || activeTarget) hide()
  }

  const onScrollOrResize = (): void => {
    if (tip.classList.contains('is-visible') || activeTarget) hide()
  }

  document.addEventListener('pointerover', onPointerOver, true)
  document.addEventListener('pointerout', onPointerOut, true)
  document.addEventListener('pointermove', onPointerMove, { capture: true, passive: true })
  document.addEventListener('pointerdown', onPointerDown, true)
  document.addEventListener('focusin', onFocusIn, true)
  document.addEventListener('focusout', onFocusOut, true)
  window.addEventListener('keydown', onKeyDown, true)
  window.addEventListener('scroll', onScrollOrResize, true)
  window.addEventListener('resize', onScrollOrResize)
  window.addEventListener('blur', hide)

  return () => {
    clearTimers()
    targetObserver.disconnect()
    document.removeEventListener('pointerover', onPointerOver, true)
    document.removeEventListener('pointerout', onPointerOut, true)
    document.removeEventListener('pointermove', onPointerMove, true)
    document.removeEventListener('pointerdown', onPointerDown, true)
    document.removeEventListener('focusin', onFocusIn, true)
    document.removeEventListener('focusout', onFocusOut, true)
    window.removeEventListener('keydown', onKeyDown, true)
    window.removeEventListener('scroll', onScrollOrResize, true)
    window.removeEventListener('resize', onScrollOrResize)
    window.removeEventListener('blur', hide)
    tip.remove()
  }
}
