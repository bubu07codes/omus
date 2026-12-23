/**
 * Attaches stretchy sliding pill indicators to `.seg` segmented controls and
 * `.settings-nav` category bars globally using a lightweight MutationObserver.
 */
export function installSlidingIndicators(): () => void {
  const SELECTORS = [
    { container: '.seg', indicatorClass: 'seg-indicator' },
    { container: '.settings-nav', indicatorClass: 'settings-nav-indicator' },
    { container: '.ws-dock-shortcuts', indicatorClass: 'ws-dock-indicator' }
  ] as const

  const prevRects = new WeakMap<HTMLElement, { x: number; y: number; w: number; h: number }>()
  let rafId: number | null = null
  let pendingAnimate = true

  const updateContainer = (
    container: HTMLElement,
    indicatorClass: string,
    animate: boolean
  ): void => {
    const active = container.querySelector<HTMLButtonElement>('button[data-active="true"]')
    let indicator = container.querySelector<HTMLSpanElement>(`:scope > .${indicatorClass}`)

    if (!active) {
      if (indicator) indicator.style.opacity = '0'
      return
    }

    if (!indicator) {
      indicator = document.createElement('span')
      indicator.className = indicatorClass
      indicator.setAttribute('aria-hidden', 'true')
      container.prepend(indicator)
    }

    const x = active.offsetLeft
    const y = active.offsetTop
    const w = active.offsetWidth
    const h = active.offsetHeight

    if (w === 0 || h === 0) return

    const prev = prevRects.get(container)
    indicator.style.opacity = '1'
    indicator.style.width = `${w}px`
    indicator.style.height = `${h}px`
    indicator.style.transform = `translate3d(${x}px, ${y}px, 0)`

    if (animate && prev && (prev.x !== x || prev.y !== y || prev.w !== w || prev.h !== h)) {
      const dx = Math.abs(x - prev.x)
      const dy = Math.abs(y - prev.y)
      if (typeof indicator.animate === 'function') {
        if (dx >= dy && dx > 4) {
          indicator.animate(
            [
              {
                transform: `translate3d(${prev.x}px, ${prev.y}px, 0) scaleX(1) scaleY(1)`,
                width: `${prev.w}px`
              },
              {
                transform: `translate3d(${(prev.x + x) / 2}px, ${(prev.y + y) / 2}px, 0) scaleX(1.12) scaleY(0.88)`,
                width: `${Math.max(prev.w, w) + dx * 0.22}px`,
                offset: 0.42
              },
              {
                transform: `translate3d(${x}px, ${y}px, 0) scaleX(1) scaleY(1)`,
                width: `${w}px`
              }
            ],
            {
              duration: 340,
              easing: 'cubic-bezier(0.22, 1.32, 0.36, 1)'
            }
          )
        } else if (dy > 4) {
          indicator.animate(
            [
              {
                transform: `translate3d(${prev.x}px, ${prev.y}px, 0) scaleX(1) scaleY(1)`,
                height: `${prev.h}px`
              },
              {
                transform: `translate3d(${(prev.x + x) / 2}px, ${(prev.y + y) / 2}px, 0) scaleX(0.95) scaleY(1.12)`,
                height: `${Math.max(prev.h, h) + dy * 0.16}px`,
                offset: 0.42
              },
              {
                transform: `translate3d(${x}px, ${y}px, 0) scaleX(1) scaleY(1)`,
                height: `${h}px`
              }
            ],
            {
              duration: 320,
              easing: 'cubic-bezier(0.22, 1.32, 0.36, 1)'
            }
          )
        }
      }
    }

    prevRects.set(container, { x, y, w, h })
  }

  const updateAll = (): void => {
    rafId = null
    const animate = pendingAnimate
    pendingAnimate = true
    for (const { container: sel, indicatorClass } of SELECTORS) {
      document.querySelectorAll<HTMLElement>(sel).forEach((el) => {
        updateContainer(el, indicatorClass, animate)
      })
    }
  }

  const scheduleUpdate = (animate = true): void => {
    if (!animate) pendingAnimate = false
    if (rafId !== null) return
    rafId = window.requestAnimationFrame(updateAll)
  }

  const onResize = (): void => scheduleUpdate(false)

  const INDICATOR_SCOPE = SELECTORS.map((s) => s.container).join(', ')
  const mo = new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === 'childList') {
        scheduleUpdate()
        return
      }
      if (r.type === 'attributes' && r.target instanceof Element) {
        if (r.target.closest(INDICATOR_SCOPE) || r.target.querySelector(INDICATOR_SCOPE)) {
          scheduleUpdate()
          return
        }
      }
    }
  })
  mo.observe(document.body, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['data-active', 'class']
  })

  window.addEventListener('resize', onResize, { passive: true })
  scheduleUpdate(false)

  return () => {
    mo.disconnect()
    window.removeEventListener('resize', onResize)
    if (rafId !== null) window.cancelAnimationFrame(rafId)
  }
}
