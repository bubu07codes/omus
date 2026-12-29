import './assets/main.css'
import './assets/global.css'

import { StrictMode, Component, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { ErrorScreen } from './components/ErrorScreen'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
  error: Error | null
  errorInfo: React.ErrorInfo | null
}

const BENIGN_ERROR_RE = /ResizeObserver loop|AbortError|NotAllowedError/i

function isBenignError(msg: string): boolean {
  return BENIGN_ERROR_RE.test(msg)
}

function getReasonMessage(reason: unknown): string {
  if (reason instanceof Error) return `${reason.name}: ${reason.message}`
  return typeof reason === 'string' ? reason : String(reason)
}

/**
 * Error boundary that catches React render/lifecycle errors and renders the
 * recovery ErrorScreen. Global `error` and `unhandledrejection` events are
 * logged safely (ignoring benign browser noise like ResizeObserver loops or
 * aborted fetches) without taking down the whole UI.
 */
class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, error: null, errorInfo: null }

  static getDerivedStateFromError(error: unknown): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      error:
        error instanceof Error
          ? error
          : new Error(typeof error === 'string' ? error : String(error))
    }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    console.error('[ErrorBoundary] render error:', error, errorInfo)
    this.setState({ errorInfo })
  }

  componentDidMount(): void {
    window.addEventListener('error', this.handleGlobalError)
    window.addEventListener('unhandledrejection', this.handleUnhandledRejection)
  }

  componentWillUnmount(): void {
    window.removeEventListener('error', this.handleGlobalError)
    window.removeEventListener('unhandledrejection', this.handleUnhandledRejection)
  }

  private handleGlobalError = (event: ErrorEvent): void => {
    const msg =
      event.error instanceof Error
        ? `${event.error.name}: ${event.error.message}`
        : event.message || ''
    if (isBenignError(msg)) {
      event.preventDefault()
      return
    }
    console.error('[GlobalError]', event.error ?? event.message)
  }

  private handleUnhandledRejection = (event: PromiseRejectionEvent): void => {
    const msg = getReasonMessage(event.reason)
    if (isBenignError(msg)) {
      event.preventDefault()
      return
    }
    event.preventDefault()
    console.error('[UnhandledRejection]', event.reason)
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, error: null, errorInfo: null })
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <ErrorScreen
          error={this.state.error}
          errorInfo={this.state.errorInfo}
          onReset={this.handleReset}
        />
      )
    }
    return this.props.children
  }
}

// Global capture-phase broken-image guard so Chromium's jagged broken-image
// icon never appears if a disk cover or remote artwork fails to load.
window.addEventListener(
  'error',
  (e) => {
    const target = e.target
    if (!(target instanceof HTMLImageElement)) return
    if (target.dataset.broken === 'true') return
    target.dataset.broken = 'true'
    const hasSiblingOrThumbParent =
      target.parentElement?.classList.contains('art-thumb') ||
      target.parentElement?.classList.contains('pl-card-cover') ||
      Boolean(target.nextElementSibling || target.previousElementSibling)
    if (hasSiblingOrThumbParent) {
      target.style.display = 'none'
    } else {
      target.style.visibility = 'hidden'
    }
  },
  true
)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
)
