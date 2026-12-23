import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'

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
    const rect = el.getBoundingClientRect()
    const margin = 8
    const left = Math.max(margin, Math.min(x, window.innerWidth - rect.width - margin))
    const top = Math.max(margin, Math.min(y, window.innerHeight - rect.height - margin))
    setPos({ left, top })
  }, [x, y, options.length])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [onClose])

  return (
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
    </>
  )
}
