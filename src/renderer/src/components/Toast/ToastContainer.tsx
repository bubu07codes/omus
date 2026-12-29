import { useState } from 'react'
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react'
import { ToastMessage } from '../../types'

interface ToastContainerProps {
  toasts: ToastMessage[]
  onRemove: (id: string) => void
}

export function ToastContainer({ toasts, onRemove }: ToastContainerProps) {
  const [leavingIds, setLeavingIds] = useState<string[]>([])

  if (toasts.length === 0) return null

  const dismiss = (id: string): void => {
    setLeavingIds((prev) => (prev.includes(id) ? prev : [...prev, id]))
    window.setTimeout(() => {
      setLeavingIds((prev) => prev.filter((item) => item !== id))
      onRemove(id)
    }, 170)
  }

  return (
    <div
      role="region"
      aria-live="polite"
      aria-label="Notifications"
      style={{
        position: 'fixed',
        bottom: 104,
        right: 24,
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        pointerEvents: 'none'
      }}
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`toast-item${leavingIds.includes(toast.id) ? ' is-leaving' : ''}`}
        >
          {toast.type === 'success' && (
            <CheckCircle2 size={18} color="#22c55e" style={{ flexShrink: 0 }} />
          )}
          {toast.type === 'error' && (
            <AlertCircle size={18} color="#ef4444" style={{ flexShrink: 0 }} />
          )}
          {toast.type === 'info' && (
            <Info size={18} color="var(--accent)" style={{ flexShrink: 0 }} />
          )}

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 800 }}>{toast.title}</div>
            {toast.message && (
              <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>
                {toast.message}
              </div>
            )}
          </div>

          <button
            className="btn-plain"
            onClick={() => dismiss(toast.id)}
            aria-label="Dismiss notification"
            style={{ padding: 4, opacity: 0.7 }}
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  )
}
