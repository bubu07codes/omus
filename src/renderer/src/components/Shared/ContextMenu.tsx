import React from 'react'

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
  return (
    <>
      <div style={{ position: 'fixed', inset: 0, zIndex: 1050 }} onClick={onClose} />
      <div
        className="context-menu"
        style={{
          left: Math.min(x, window.innerWidth - 220),
          top: Math.min(y, window.innerHeight - options.length * 42 - 20)
        }}
      >
        {options.map((opt, i) => (
          <React.Fragment key={i}>
            {opt.danger && i > 0 && !options[i - 1]?.danger && <div className="menu-divider" />}
            <button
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
