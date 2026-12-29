/**
 * Global Elastic Button Morph Enhancer
 * ---------------------------------------------------------------------------
 * Smoothly animates width changes and icon transitions whenever any button in
 * the app changes label, icon, or state (e.g. Download -> Finding... -> Play,
 * Search -> Searching..., Save -> Saved, Check -> Checking... -> Up to date).
 *
 * Zero React re-render overhead: observes DOM mutations on buttons inside the
 * app and drives native Web Animations API (WAAPI) transitions, respecting
 * `prefers-reduced-motion: reduce`.
 */

const BUTTON_SELECTOR = 'button.btn, button.quick-chip, button.btn-morph'
const SKIP_SELECTOR = '.no-morph, .titlebar-btn, .rail-btn, .settings-nav-btn, .seg > button'
const WIDTH_THRESHOLD_PX = 3
const MORPH_DURATION_MS = 280
const MORPH_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)'

interface ButtonTrack {
  width: number
  sig: string
  widthAnim: Animation | null
}

function getButtonSignature(btn: HTMLElement): string {
  const text = (btn.textContent || '').replace(/\d+/g, '#').replace(/\s+/g, ' ').trim()
  const active = btn.getAttribute('data-active') || ''
  const cls = btn.classList.contains('btn-primary')
    ? 'p'
    : btn.classList.contains('btn-ghost')
      ? 'g'
      : ''
  const svgs = btn.querySelectorAll('svg').length
  return `${cls}|${active}|${svgs}|${text}`
}

function isMorphableButton(node: Node | null): node is HTMLElement {
  if (!(node instanceof HTMLElement)) return false
  if (node.tagName !== 'BUTTON') return false
  if (!node.matches(BUTTON_SELECTOR)) return false
  if (node.matches(SKIP_SELECTOR)) return false
  return true
}

function findEnclosingButton(node: Node | null): HTMLElement | null {
  let cur: Node | null = node
  while (cur) {
    if (isMorphableButton(cur)) return cur
    if (cur instanceof HTMLElement && cur.tagName === 'BUTTON') return null
    cur = cur.parentNode
  }
  return null
}

export function installMorphButtons(): () => void {
  if (typeof window === 'undefined' || typeof MutationObserver === 'undefined') {
    return () => {}
  }

  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')
  const tracks = new WeakMap<HTMLElement, ButtonTrack>()
  const pending = new Set<HTMLElement>()
  let rafId: number | null = null

  const seedButton = (btn: HTMLElement): void => {
    if (tracks.has(btn)) return
    const width = btn.getBoundingClientRect().width
    if (width <= 0) return
    tracks.set(btn, {
      width,
      sig: getButtonSignature(btn),
      widthAnim: null
    })
  }

  const flushPending = (): void => {
    rafId = null
    if (pending.size === 0) return
    const buttons = Array.from(pending)
    pending.clear()

    if (reducedMotion?.matches) {
      for (const btn of buttons) {
        if (!btn.isConnected) continue
        const w = btn.getBoundingClientRect().width
        if (w > 0) {
          tracks.set(btn, { width: w, sig: getButtonSignature(btn), widthAnim: null })
        }
      }
      return
    }

    // 1. Capture live rendered widths before canceling in-flight animations
    const snapshots: Array<{
      btn: HTMLElement
      prev: ButtonTrack
      fromWidth: number
      nextSig: string
    }> = []

    for (const btn of buttons) {
      if (!btn.isConnected) continue
      const prev = tracks.get(btn)
      if (!prev) {
        seedButton(btn)
        continue
      }
      const liveWidth = btn.getBoundingClientRect().width
      if (liveWidth <= 0) continue
      const fromWidth = prev.widthAnim ? liveWidth : prev.width
      prev.widthAnim?.cancel()
      prev.widthAnim = null
      snapshots.push({
        btn,
        prev,
        fromWidth,
        nextSig: getButtonSignature(btn)
      })
    }

    // 2. Measure true natural target widths in one pass
    const targets: Array<{
      btn: HTMLElement
      prev: ButtonTrack
      fromWidth: number
      targetWidth: number
      sigChanged: boolean
      nextSig: string
    }> = []

    for (const s of snapshots) {
      const targetWidth = s.btn.getBoundingClientRect().width
      if (targetWidth <= 0) continue
      targets.push({
        btn: s.btn,
        prev: s.prev,
        fromWidth: s.fromWidth,
        targetWidth,
        sigChanged: s.nextSig !== s.prev.sig,
        nextSig: s.nextSig
      })
    }

    // 3. Start WAAPI width stretch/shrink + subtle icon/content pop
    for (const t of targets) {
      t.prev.width = t.targetWidth
      t.prev.sig = t.nextSig

      if (t.fromWidth > 0 && Math.abs(t.targetWidth - t.fromWidth) >= WIDTH_THRESHOLD_PX) {
        const anim = t.btn.animate(
          [{ width: `${t.fromWidth}px` }, { width: `${t.targetWidth}px` }],
          {
            duration: MORPH_DURATION_MS,
            easing: MORPH_EASING
          }
        )
        t.prev.widthAnim = anim
        anim.onfinish = () => {
          if (t.prev.widthAnim === anim) t.prev.widthAnim = null
        }
        anim.oncancel = () => {
          if (t.prev.widthAnim === anim) t.prev.widthAnim = null
        }
      }

      if (t.sigChanged) {
        const inner = t.btn.querySelector('.btn-morph-inner')
        if (!inner) {
          const icon = t.btn.querySelector('svg')
          if (icon instanceof SVGElement) {
            icon.animate(
              [
                { opacity: 0.4, transform: 'scale(0.78)' },
                { opacity: 1, transform: 'scale(1)' }
              ],
              { duration: 220, easing: MORPH_EASING }
            )
          }
        }
      }
    }
  }

  const queueButton = (btn: HTMLElement): void => {
    if (!tracks.has(btn)) {
      seedButton(btn)
      return
    }
    pending.add(btn)
    if (rafId === null) {
      rafId = window.requestAnimationFrame(flushPending)
    }
  }

  // Record initial widths on pointer hover/focus so even first click morphs smoothly
  const handlePrime = (e: Event): void => {
    const btn = findEnclosingButton(e.target as Node | null)
    if (btn) seedButton(btn)
  }

  document.addEventListener('pointerover', handlePrime, true)
  document.addEventListener('focusin', handlePrime, true)

  const observer = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type === 'characterData') {
        const btn = findEnclosingButton(m.target)
        if (btn) queueButton(btn)
      } else if (m.type === 'attributes') {
        if (isMorphableButton(m.target)) queueButton(m.target)
      } else if (m.type === 'childList') {
        const btn = findEnclosingButton(m.target)
        if (btn) {
          queueButton(btn)
        } else if (m.addedNodes.length > 0) {
          for (let i = 0; i < m.addedNodes.length; i++) {
            const n = m.addedNodes[i]
            if (isMorphableButton(n)) seedButton(n)
          }
        }
      }
    }
  })

  observer.observe(document.body, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['data-active', 'class']
  })

  return () => {
    observer.disconnect()
    document.removeEventListener('pointerover', handlePrime, true)
    document.removeEventListener('focusin', handlePrime, true)
    if (rafId !== null) window.cancelAnimationFrame(rafId)
    pending.clear()
  }
}
