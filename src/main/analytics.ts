import { app } from 'electron'
import os from 'os'

const BATCH_LIMIT = 25
const MAX_QUEUE = 50
const FLUSH_INTERVAL_MS = 5 * 60_000

interface AptabaseEvent {
  timestamp: string
  sessionId: string
  eventName: string
  systemProps: {
    locale: string
    osName: string
    osVersion: string
    isDebug: boolean
    appVersion: string
    sdkVersion: string
  }
  props?: Record<string, string | number>
}

function resolveAppKey(): string {
  const metaEnv =
    typeof import.meta !== 'undefined'
      ? (import.meta as unknown as { env?: Record<string, string | undefined> }).env
      : undefined
  return (metaEnv?.MAIN_VITE_APTABASE_KEY || process.env.MAIN_VITE_APTABASE_KEY || '').trim()
}

function resolveEndpoint(appKey: string): string {
  const parts = appKey.split('-')
  const region = (parts[1] || 'EU').toLowerCase()
  const host = region === 'us' ? 'us.aptabase.com' : 'eu.aptabase.com'
  return `https://${host}/api/v0/events`
}

function mapOsName(): string {
  switch (process.platform) {
    case 'win32':
      return 'Windows'
    case 'darwin':
      return 'macOS'
    default:
      return 'Linux'
  }
}

const sessionId = `${Math.floor(Date.now() / 1000)}${Math.floor(Math.random() * 1e8)
  .toString()
  .padStart(8, '0')}`

const queue: AptabaseEvent[] = []
let flushTimer: NodeJS.Timeout | null = null
let flushing = false
let analyticsEnabled = true

/** Enables or disables anonymous analytics. Disabling clears any queued events. */
export function setAnalyticsEnabled(enabled: boolean): void {
  analyticsEnabled = enabled
  if (!enabled) {
    queue.length = 0
    if (flushTimer) {
      clearTimeout(flushTimer)
      flushTimer = null
    }
  }
}

function buildSystemProps(): AptabaseEvent['systemProps'] {
  return {
    locale: app.getLocale() || 'en-US',
    osName: mapOsName(),
    osVersion: os.release(),
    isDebug: !app.isPackaged,
    appVersion: app.getVersion(),
    sdkVersion: 'omus-aptabase@2.0.0'
  }
}

/** Queues an anonymous analytics event and flushes in small silent batches. */
export function trackEvent(
  eventName: string,
  props?: Record<string, string | number | boolean>
): void {
  if (!analyticsEnabled) return
  const appKey = resolveAppKey()
  if (!appKey) return

  const cleanProps: Record<string, string | number> | undefined = props
    ? Object.fromEntries(
        Object.entries(props)
          .filter(([, v]) => v !== undefined && v !== null && v !== '')
          .map(([k, v]) => [k, typeof v === 'boolean' ? (v ? 1 : 0) : v])
      )
    : undefined

  if (queue.length >= MAX_QUEUE) {
    queue.shift()
  }

  queue.push({
    timestamp: new Date().toISOString(),
    sessionId,
    eventName,
    systemProps: buildSystemProps(),
    ...(cleanProps && Object.keys(cleanProps).length > 0 ? { props: cleanProps } : {})
  })

  if (queue.length >= BATCH_LIMIT) {
    void flushAnalytics()
  } else if (!flushTimer) {
    flushTimer = setTimeout(() => {
      flushTimer = null
      void flushAnalytics()
    }, FLUSH_INTERVAL_MS)
    flushTimer.unref?.()
  }
}

/** Silently sends queued analytics events to Aptabase (up to 25 per request). */
export async function flushAnalytics(timeoutMs = 5000): Promise<void> {
  if (flushTimer) {
    clearTimeout(flushTimer)
    flushTimer = null
  }
  const appKey = resolveAppKey()
  if (!analyticsEnabled || !appKey || flushing || queue.length === 0) return

  flushing = true
  try {
    let batchesSent = 0
    while (queue.length > 0 && batchesSent < 3) {
      batchesSent++
      const batch = queue.splice(0, BATCH_LIMIT)
      await fetch(resolveEndpoint(appKey), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'App-Key': appKey
        },
        body: JSON.stringify(batch),
        signal: AbortSignal.timeout(timeoutMs)
      })
    }
  } catch {
    // Silent by design — never surface network/analytics errors to users.
  } finally {
    flushing = false
  }
}
