import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown } from 'lucide-react'

export interface GlassSelectOption {
  value: string
  label: string
}

interface GlassSelectProps {
  options: GlassSelectOption[]
  value?: string
  placeholder?: string
  onChange: (value: string) => void
  title?: string
  pill?: boolean
  compact?: boolean
  emptyText?: string
}

/**
 * Custom Liquid Glass dropdown replacing native OS <select> elements so every
 * menu in omus matches the app's glass surface and never clips inside tables.
 */
export function GlassSelect({
  options,
  value,
  placeholder = 'Select...',
  onChange,
  title,
  pill = false,
  compact = false,
  emptyText = 'No options'
}: GlassSelectProps): React.ReactElement {
  const [open, setOpen] = useState(false)
  const [coords, setCoords] = useState<{ top: number; left: number; minWidth: number }>({
    top: 0,
    left: 0,
    minWidth: 160
  })
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)

  const selectedOption = options.find((o) => o.value === value)
  const displayLabel = selectedOption ? selectedOption.label : placeholder

  useLayoutEffect(() => {
    if (!open) return
    const trig = triggerRef.current
    const menu = menuRef.current
    if (!trig || !menu) return
    const rect = trig.getBoundingClientRect()
    const titlebarH =
      parseInt(getComputedStyle(document.documentElement).getPropertyValue('--titlebar-h'), 10) || 0
    const margin = 12
    const topSafe = Math.max(margin, titlebarH + 8)
    const menuW = Math.max(menu.offsetWidth || 0, rect.width, 160)
    const menuH = menu.offsetHeight || Math.min(260, Math.max(1, options.length) * 36 + 16)
    const fitsBelow = rect.bottom + 6 + menuH <= window.innerHeight - margin
    const fitsAbove = rect.top - 6 - menuH >= topSafe
    const openUp = !fitsBelow && fitsAbove
    const top = openUp
      ? Math.max(topSafe, rect.top - menuH - 6)
      : Math.max(topSafe, Math.min(rect.bottom + 6, window.innerHeight - menuH - margin))
    const left = Math.max(margin, Math.min(rect.left, window.innerWidth - menuW - margin))
    setCoords({
      top,
      left,
      minWidth: Math.max(160, rect.width)
    })
  }, [open, options.length])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        setOpen(false)
        triggerRef.current?.focus()
        return
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End') {
        const items = Array.from(
          menuRef.current?.querySelectorAll<HTMLButtonElement>('button.menu-opt:not(:disabled)') ??
            []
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
      if (menuRef.current && e.target instanceof Node && menuRef.current.contains(e.target)) {
        return
      }
      setOpen(false)
    }
    const onResize = (): void => setOpen(false)
    window.addEventListener('keydown', onKeyDown, true)
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('keydown', onKeyDown, true)
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', onResize)
    }
  }, [open])

  const handleToggle = (e: React.MouseEvent): void => {
    e.stopPropagation()
    if (open) {
      setOpen(false)
      return
    }
    const rect = triggerRef.current?.getBoundingClientRect()
    if (rect) {
      const titlebarH =
        parseInt(getComputedStyle(document.documentElement).getPropertyValue('--titlebar-h'), 10) ||
        0
      const topSafe = Math.max(12, titlebarH + 8)
      const estHeight = Math.min(260, Math.max(1, options.length) * 36 + 16)
      const openUp = rect.bottom + estHeight > window.innerHeight - 12
      setCoords({
        top: openUp
          ? Math.max(topSafe, rect.top - estHeight - 6)
          : Math.max(topSafe, rect.bottom + 6),
        left: Math.max(12, Math.min(rect.left, window.innerWidth - Math.max(212, rect.width) - 12)),
        minWidth: Math.max(160, rect.width)
      })
    }
    setOpen(true)
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        title={title}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={handleToggle}
        className={pill ? 'btn btn-ghost btn-sm btn-pill' : 'field'}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 6,
          width: compact ? '100%' : 'auto',
          maxWidth: compact ? 175 : undefined,
          padding: compact ? '4px 10px' : pill ? '6px 12px' : '6px 10px',
          fontSize: compact ? 11.5 : 12,
          height: compact ? 28 : undefined,
          cursor: 'pointer',
          textAlign: 'left',
          color: selectedOption ? 'var(--text-primary)' : 'var(--text-secondary)'
        }}
      >
        <span
          style={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            flex: 1
          }}
        >
          {displayLabel}
        </span>
        <ChevronDown
          size={compact ? 12 : 13}
          style={{
            flexShrink: 0,
            opacity: 0.7,
            transform: open ? 'rotate(180deg)' : 'none',
            transition: 'transform 0.16s ease'
          }}
        />
      </button>

      {open &&
        createPortal(
          <>
            <div
              style={{ position: 'fixed', inset: 0, zIndex: 1055 }}
              onClick={(e) => {
                e.stopPropagation()
                setOpen(false)
              }}
            />
            <div
              ref={menuRef}
              className="context-menu"
              role="listbox"
              onClick={(e) => e.stopPropagation()}
              style={{
                position: 'fixed',
                top: coords.top,
                left: coords.left,
                minWidth: coords.minWidth,
                maxHeight: 260,
                overflowY: 'auto',
                zIndex: 1060
              }}
            >
              {options.length === 0 ? (
                <div
                  style={{
                    padding: '8px 12px',
                    fontSize: 12,
                    color: 'var(--text-secondary)'
                  }}
                >
                  {emptyText}
                </div>
              ) : (
                options.map((opt) => {
                  const isSelected = opt.value === value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      className="menu-opt"
                      style={isSelected ? { color: 'var(--accent)', fontWeight: 700 } : undefined}
                      onClick={() => {
                        onChange(opt.value)
                        setOpen(false)
                      }}
                    >
                      <span className="opt-icon" style={{ width: 16 }}>
                        {isSelected ? <Check size={13} /> : null}
                      </span>
                      <span
                        style={{
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        {opt.label}
                      </span>
                    </button>
                  )
                })
              )}
            </div>
          </>,
          document.body
        )}
    </>
  )
}
