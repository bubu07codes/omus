import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

export interface ContextMenuOption {
  label: string
  icon?: React.ReactNode
  danger?: boolean
  keepOpen?: boolean
  onClick: () => void
}

export function ContextMenu({
  x,
  y,
  options,
  onClose
}: {
  x: number
  y: number
  options: ContextMenuOption[]
  onClose: () => void
}) {
  const menuRef = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ left: number; top: number }>(() => ({
    left: Math.max(8, Math.min(x, window.innerWidth - 220)),
    top: Math.max(8, Math.min(y, window.innerHeight - options.length * 42 - 20))
  }))

  useLayoutEffect(() => {
    const el = menuRef.current
    if (!el) return
    const titlebarH =
      parseInt(getComputedStyle(document.documentElement).getPropertyValue('--titlebar-h'), 10) || 0
    const margin = 8
    const topSafe = Math.max(margin, titlebarH + 8)
    const w = el.offsetWidth || 212
    const h = el.offsetHeight || options.length * 42 + 16
    const left = Math.max(margin, Math.min(x, window.innerWidth - w - margin))
    const top = Math.max(topSafe, Math.min(y, window.innerHeight - h - margin))
    setPos({ left, top })
  }, [x, y, options])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
        return
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End') {
        const items = Array.from(
          menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? []
        )
        if (items.length === 0) return
        e.preventDefault()
        e.stopPropagation()
        const activeIdx = items.findIndex((el) => el === document.activeElement)
        let nextIdx = 0
        if (e.key === 'Home') nextIdx = 0
        else if (e.key === 'End') nextIdx = items.length - 1
        else if (e.key === 'ArrowDown') nextIdx = activeIdx < 0 ? 0 : (activeIdx + 1) % items.length
        else nextIdx = activeIdx <= 0 ? items.length - 1 : activeIdx - 1
        items[nextIdx]?.focus()
      }
    }
    const onScroll = (e: Event): void => {
      if (menuRef.current && e.target instanceof Node && menuRef.current.contains(e.target)) return
      onClose()
    }
    window.addEventListener('keydown', onKeyDown, true)
    window.addEventListener('resize', onClose)
    window.addEventListener('blur', onClose)
    window.addEventListener('scroll', onScroll, true)
    return () => {
      window.removeEventListener('keydown', onKeyDown, true)
      window.removeEventListener('resize', onClose)
      window.removeEventListener('blur', onClose)
      window.removeEventListener('scroll', onScroll, true)
    }
  }, [onClose])

  return createPortal(
    <>
      <div
        style={{ position: 'fixed', inset: 0, zIndex: 1050 }}
        onClick={onClose}
        onContextMenu={(e) => {
          e.preventDefault()
          onClose()
        }}
      />
      <div
        ref={menuRef}
        className="context-menu"
        role="menu"
        style={{
          left: pos.left,
          top: pos.top
        }}
      >
        {options.map((opt, i) => (
          <React.Fragment key={i}>
            {opt.danger && i > 0 && !options[i - 1]?.danger && <div className="menu-divider" />}
            <button
              type="button"
              role="menuitem"
              className={`menu-opt${opt.danger ? ' danger' : ''}`}
              onClick={() => {
                opt.onClick()
                if (!opt.keepOpen) onClose()
              }}
            >
              {opt.icon && (
                <span className="opt-icon" style={{ width: 18 }}>
                  {opt.icon}
                </span>
              )}
              {opt.label}
            </button>
          </React.Fragment>
        ))}
      </div>
    </>,
    document.body
  )
}
