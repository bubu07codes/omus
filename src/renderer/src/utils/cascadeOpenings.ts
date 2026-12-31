/**
 * Global Cascade Openings Enhancer
 * ---------------------------------------------------------------------------
 * Gives views, modals, dock panels, settings sections, and card grids a subtle
 * staggered vertical entrance whenever they open or mount.
 *
 * Zero React re-render overhead: observes DOM element insertions and drives
 * compositor-only Web Animations API (WAAPI) transitions (`transform` +
 * `opacity`, `fill: 'backwards'`). Respects both the in-app
 * `data-cascade-openings` setting and `prefers-reduced-motion: reduce`.
 */

const VIEW_ROOT_SELECTOR = [
  '.view-fade',
  '.modal',
  '.gs-modal',
  '.dock-body',
  '.dl-queue-widget',
  '.ctx-menu',
  '.pl-migrate-pane',
  '.settings-content',
  '.settings-pane',
  '.settings-panel',
  '.discover-grid',
  '.discover-list',
  '.home-grid',
  '.smart-pl-grid',
  '.pl-grid',
  '.album-grid',
  '.artist-grid',
  '.home-empty-grid'
].join(', ')

const EXPAND_GRID_SELECTOR = [
  '.home-grid',
  '.discover-grid',
  '.discover-list',
  '.smart-pl-grid',
  '.pl-grid',
  '.album-grid',
  '.artist-grid',
  '.home-empty-grid',
  '.pl-migrate-source-grid',
  '.pl-migrate-list',
  '.settings-content',
  '.settings-pane',
  '.settings-panel',
  '.modal-body',
  '.pl-migrate-body',
  '.dock-body',
  '.gs-results'
].join(', ')

const IGNORE_WITHIN_SELECTOR = [
  '.mini-player',
  '.toast-container',
  '.sp-bar',
  '.title-bar',
  '.lyrics-scroll',
  '.lyrics-canvas',
  '.mini-lyrics-viewport',
  '.dock-lyrics-preview',
  '.launch-splash',
  '.loading-screen',
  '[data-no-cascade="true"]'
].join(', ')

const IGNORE_ITEM_SELECTOR = [
  'script',
  'style',
  'link',
  'template',
  '.lyric-line',
  '.mini-lyric-line',
  '.nice-slider-wrap',
  '.sp-scrub-track',
  '.skeleton-box',
  '.no-cascade',
  '[data-no-cascade="true"]'
].join(', ')

const MAX_CASCADE_ITEMS = 14
const STEP_MS = 28
const MAX_DELAY_MS = 260
const DURATION_MS = 320
const OFFSET_Y_PX = 10
const EASING = 'cubic-bezier(0.22, 1, 0.36, 1)'

function isEnabled(): boolean {
  if (document.documentElement.dataset.cascadeOpenings === 'false') return false
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false
  return true
}

function collectTargets(root: HTMLElement): HTMLElement[] {
  const out: HTMLElement[] = []
  const vw = window.innerHeight || 900
  const maxBottom = vw + 140

  const visit = (container: HTMLElement, depth: number): void => {
    const children = container.children
    for (let i = 0; i < children.length; i++) {
      if (out.length >= MAX_CASCADE_ITEMS) return
      const child = children[i]
      if (!(child instanceof HTMLElement)) continue
      if (child.matches(IGNORE_ITEM_SELECTOR)) continue

      // Unwrap single structural wrappers or known grid containers so individual
      // cards/rows stagger instead of animating as one flat block.
      if (depth < 2 && child.children.length > 1 && child.matches(EXPAND_GRID_SELECTOR)) {
        visit(child, depth + 1)
        continue
      }
      if (
        depth === 0 &&
        child.children.length > 0 &&
        child.tagName === 'DIV' &&
        child.matches('.settings-body, .discover-section, .home-section, .pl-section')
      ) {
        visit(child, depth + 1)
        continue
      }

      const cs = window.getComputedStyle(child)
      if (cs.display === 'none' || cs.visibility === 'hidden') continue
      if (cs.position === 'fixed' || cs.position === 'absolute') continue

      const rect = child.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) continue
      if (rect.top > maxBottom) continue

      out.push(child)
    }
  }

  visit(root, 0)

  // If a view root only had one non-expanded wrapper child (e.g. a Suspense
  // wrapper or page container), unwrap one level so its children still cascade.
  if (out.length === 1 && out[0].children.length >= 2 && out[0].children.length <= 40) {
    const inner: HTMLElement[] = []
    const only = out[0]
    for (let i = 0; i < only.children.length && inner.length < MAX_CASCADE_ITEMS; i++) {
      const c = only.children[i]
      if (!(c instanceof HTMLElement)) continue
      if (c.matches(IGNORE_ITEM_SELECTOR)) continue
      const cs = window.getComputedStyle(c)
      if (cs.display === 'none' || cs.visibility === 'hidden') continue
      if (cs.position === 'fixed' || cs.position === 'absolute') continue
      const r = c.getBoundingClientRect()
      if (r.width <= 0 || r.height <= 0 || r.top > maxBottom) continue
      inner.push(c)
    }
    if (inner.length >= 2) return inner
  }

  return out
}

export function installCascadeOpenings(): () => void {
  if (typeof window === 'undefined' || typeof MutationObserver === 'undefined') {
    return () => {}
  }

  const seenRoots = new WeakSet<HTMLElement>()
  const animatedEls = new WeakSet<HTMLElement>()
  const pendingRoots = new Set<HTMLElement>()
  let rafId: number | null = null

  const queueRoot = (el: HTMLElement): void => {
    if (seenRoots.has(el)) return
    if (el.closest(IGNORE_WITHIN_SELECTOR)) return
    seenRoots.add(el)
    pendingRoots.add(el)
    if (rafId === null) {
      rafId = window.requestAnimationFrame(flush)
    }
  }

  const flush = (): void => {
    rafId = null
    if (pendingRoots.size === 0) return
    const roots = Array.from(pendingRoots)
    pendingRoots.clear()

    if (!isEnabled()) return

    // Prefer outermost matching container within the same frame to avoid
    // double-cascading a child grid whose parent view is already cascading.
    const topRoots = roots.filter((r) => {
      if (!r.isConnected) return false
      let p = r.parentElement
      while (p) {
        if (roots.includes(p)) return false
        p = p.parentElement
      }
      return true
    })

    for (const root of topRoots) {
      if (!root.isConnected) continue
      if (root.closest(IGNORE_WITHIN_SELECTOR)) continue
      const targets = collectTargets(root)
      if (targets.length === 0) continue

      for (let i = 0; i < targets.length; i++) {
        const el = targets[i]
        if (animatedEls.has(el)) continue
        animatedEls.add(el)
        const delay = Math.min(i * STEP_MS, MAX_DELAY_MS)
        el.animate(
          [
            { opacity: 0, transform: `translate3d(0, ${OFFSET_Y_PX}px, 0)` },
            { opacity: 1, transform: 'translate3d(0, 0, 0)' }
          ],
          {
            duration: DURATION_MS,
            delay,
            easing: EASING,
            fill: 'backwards'
          }
        )
      }
    }
  }

  const observer = new MutationObserver((mutations) => {
    if (!isEnabled()) return
    for (let i = 0; i < mutations.length; i++) {
      const m = mutations[i]
      if (m.type !== 'childList' || m.addedNodes.length === 0) continue
      for (let j = 0; j < m.addedNodes.length; j++) {
        const node = m.addedNodes[j]
        if (!(node instanceof HTMLElement)) continue
        if (node.matches(VIEW_ROOT_SELECTOR)) {
          queueRoot(node)
          continue
        }
        // Check a direct section added inside an already-open settings/dock container.
        if (
          node.matches('.settings-section') &&
          node.parentElement &&
          !node.closest(IGNORE_WITHIN_SELECTOR)
        ) {
          queueRoot(node.parentElement)
          continue
        }
        // Check shallow descendants (e.g. a Suspense/wrapper div mounting a view or modal).
        const nested = node.querySelector(VIEW_ROOT_SELECTOR)
        if (nested instanceof HTMLElement) {
          queueRoot(nested)
        }
      }
    }
  })

  observer.observe(document.body, {
    subtree: true,
    childList: true
  })

  return () => {
    observer.disconnect()
    if (rafId !== null) window.cancelAnimationFrame(rafId)
    pendingRoots.clear()
  }
}
