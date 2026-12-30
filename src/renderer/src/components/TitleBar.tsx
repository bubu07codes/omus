import React, { memo, useEffect, useState } from 'react'
import { Minus, Plus, Square, Copy, X, Settings } from 'lucide-react'
import logoSvg from '../assets/logo.svg'

const IS_WINDOWS = typeof window !== 'undefined' && window.api?.platform === 'win32'

export interface TitleBarProps {
  onAbout?: () => void
  onSettings?: () => void
  center?: React.ReactNode
  uiScale?: number
  zoomHudVisible?: boolean
  onZoomStep?: (delta: number) => void
  onZoomHudHoverChange?: (hovered: boolean) => void
}

export const TitleBar = memo(function TitleBar({
  onAbout,
  onSettings,
  center,
  uiScale = 1,
  zoomHudVisible = false,
  onZoomStep,
  onZoomHudHoverChange
}: TitleBarProps): React.ReactElement {
  const [maximized, setMaximized] = useState(false)

  useEffect(() => {
    if (!IS_WINDOWS) return

    let disposed = false
    window.api.isWindowMaximized().then((m) => {
      if (!disposed) setMaximized(m)
    })
    const unsubscribe = window.api.onWindowMaximizeChange((m) => setMaximized(m))
    return () => {
      disposed = true
      unsubscribe()
    }
  }, [])

  const toggleMaximize = async (): Promise<void> => {
    if (!IS_WINDOWS) return
    const m = await window.api.windowToggleMaximize()
    setMaximized(m)
  }

  return (
    <header
      className="title-bar"
      style={IS_WINDOWS ? undefined : { overflow: 'hidden' }}
      onDoubleClick={(e) => {
        const target = e.target as HTMLElement
        if (
          IS_WINDOWS &&
          !target.closest('.title-bar-controls') &&
          !target.closest('.title-bar-logo') &&
          !target.closest('.title-bar-center')
        ) {
          void toggleMaximize()
        }
      }}
    >
      {IS_WINDOWS && (
        <div
          className="title-bar-logo"
          onClick={() => onAbout?.()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              onAbout?.()
            }
          }}
          title="About omus"
          role="button"
          tabIndex={0}
          data-no-drag="true"
        >
          <img
            src={logoSvg}
            alt="omus"
            draggable={false}
            onError={(e) => {
              e.currentTarget.style.display = 'none'
              const fb = e.currentTarget.nextElementSibling as HTMLElement
              if (fb) fb.style.display = 'block'
            }}
          />
          <span style={{ display: 'none', fontWeight: 800, fontSize: 18 }}>omus</span>
        </div>
      )}

      {IS_WINDOWS && center && <div className="title-bar-center">{center}</div>}

      {IS_WINDOWS && (
        <div className="title-bar-controls" data-no-drag="true">
          <div
            className="title-bar-zoom"
            data-visible={zoomHudVisible ? 'true' : 'false'}
            aria-hidden={!zoomHudVisible}
            onMouseEnter={() => onZoomHudHoverChange?.(true)}
            onMouseLeave={() => onZoomHudHoverChange?.(false)}
          >
            <button
              type="button"
              className="title-bar-zoom-btn"
              onClick={() => onZoomStep?.(-0.05)}
              aria-label="Zoom out"
              tabIndex={zoomHudVisible ? 0 : -1}
              disabled={!zoomHudVisible}
            >
              <Minus size={11} strokeWidth={2.4} />
            </button>
            <span className="title-bar-zoom-val">{Math.round(uiScale * 100)}%</span>
            <button
              type="button"
              className="title-bar-zoom-btn"
              onClick={() => onZoomStep?.(0.05)}
              aria-label="Zoom in"
              tabIndex={zoomHudVisible ? 0 : -1}
              disabled={!zoomHudVisible}
            >
              <Plus size={11} strokeWidth={2.4} />
            </button>
          </div>
          <button
            type="button"
            className="title-bar-btn"
            onClick={() => onSettings?.()}
            aria-label="Settings"
            title="Settings"
          >
            <Settings size={14} strokeWidth={2.2} />
          </button>
          <span className="title-bar-divider" aria-hidden="true" />
          <button
            type="button"
            className="title-bar-btn"
            onClick={() => window.api.windowMinimize()}
            aria-label="Minimize"
            title="Minimize"
          >
            <Minus size={13} strokeWidth={2.2} />
          </button>
          <button
            type="button"
            className="title-bar-btn"
            onClick={() => void toggleMaximize()}
            aria-label={maximized ? 'Restore down' : 'Maximize'}
            title={maximized ? 'Restore down' : 'Maximize'}
          >
            {maximized ? (
              <Copy size={12} strokeWidth={2.2} />
            ) : (
              <Square size={11} strokeWidth={2.2} />
            )}
          </button>
          <button
            type="button"
            className="title-bar-btn title-bar-close"
            onClick={() => window.api.windowClose()}
            aria-label="Close"
            title="Close"
          >
            <X size={14} strokeWidth={2.2} />
          </button>
        </div>
      )}
    </header>
  )
})
