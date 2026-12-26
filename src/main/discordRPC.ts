import RPC from 'discord-rpc'

/**
 * IMPORTANT
 * -----
 * Discord Rich Presence requires an Application ID from the Discord Developer
 * Portal (https://discord.com/developers/applications). Create an application,
 * then paste its ID below. Without a real ID, login is attempted but will fail
 * silently (the app keeps working; nothing is shown in Discord!!!!!!).
 */
const DISCORD_CLIENT_ID = '1545091876670013622'

export interface DiscordActivity {
  title: string
  artist: string
  album: string
  isPlaying: boolean
  /** Epoch seconds when playback of this track began (for the "elapsed" timer). */
  startTimestamp?: number
  /** Epoch seconds when playback of this track ends (for the remaining progress bar). */
  endTimestamp?: number
  duration?: number
}

const artworkCache = new Map<string, string | null>()
const artworkInFlight = new Set<string>()
const MAX_ARTWORK_CACHE = 100

function trackCacheKey(title: string, artist: string): string {
  return `${title.trim().toLowerCase()}|${artist.trim().toLowerCase()}`
}

async function lookupArtworkUrl(title: string, artist: string): Promise<string | null> {
  const cleanTitle = title.trim()
  if (!cleanTitle || cleanTitle === 'Nothing playing') return null
  const key = trackCacheKey(cleanTitle, artist)
  if (artworkCache.has(key)) return artworkCache.get(key) ?? null
  if (artworkInFlight.has(key)) return null
  artworkInFlight.add(key)
  try {
    const query = [artist.trim(), cleanTitle].filter(Boolean).join(' ')
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 3000)
    const res = await fetch(
      `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=song&limit=1`,
      { signal: controller.signal }
    ).finally(() => clearTimeout(timer))
    if (!res.ok) {
      if (artworkCache.size >= MAX_ARTWORK_CACHE) {
        const oldest = artworkCache.keys().next().value
        if (oldest !== undefined) artworkCache.delete(oldest)
      }
      artworkCache.set(key, null)
      return null
    }
    const data = (await res.json()) as { results?: Array<{ artworkUrl100?: string }> }
    const rawUrl = data.results?.[0]?.artworkUrl100
    const hiRes =
      typeof rawUrl === 'string' && rawUrl.startsWith('https://')
        ? rawUrl.replace(/\/\d+x\d+bb\.jpg/i, '/512x512bb.jpg')
        : null
    if (artworkCache.size >= MAX_ARTWORK_CACHE) {
      const oldest = artworkCache.keys().next().value
      if (oldest !== undefined) artworkCache.delete(oldest)
    }
    artworkCache.set(key, hiRes)
    return hiRes
  } catch {
    return null
  } finally {
    artworkInFlight.delete(key)
  }
}

let client: RPC.Client | null = null
let ready = false
let retryTimer: NodeJS.Timeout | null = null
let lastActivity: DiscordActivity | null = null
let destroyed = false

function connect(): void {
  // No client id configured yet → nothing to connect to.
  if (destroyed || !DISCORD_CLIENT_ID) return
  if (client || ready) return

  console.log('[discord-rpc] connecting…')
  try {
    client = new RPC.Client({ transport: 'ipc' })

    client.on('ready', () => {
      ready = true
      console.log('[discord-rpc] connected')
      if (retryTimer) {
        clearTimeout(retryTimer)
        retryTimer = null
      }
      // Re-apply the latest state as soon as we connect (e.g. app opened first).
      if (lastActivity) syncActivity(lastActivity)
    })

    client.on('disconnected', () => {
      ready = false
      cleanupClient()
      scheduleReconnect()
    })

    client.login({ clientId: DISCORD_CLIENT_ID }).catch((err) => {
      console.error('[discord-rpc] login failed, will retry:', err)
      ready = false
      cleanupClient()
      scheduleReconnect()
    })
  } catch (err) {
    console.error('[discord-rpc] connect error, will retry:', err)
    ready = false
    cleanupClient()
    scheduleReconnect()
  }
}

function clampRpcText(value: string, max = 128): string {
  const trimmed = value.trim()
  if (!trimmed) return ''
  if (trimmed.length === 1) return `${trimmed} `
  return trimmed.length > max ? `${trimmed.slice(0, max - 1)}…` : trimmed
}

function syncActivity(activity: DiscordActivity): void {
  if (!client || !ready) return
  try {
    const key = trackCacheKey(activity.title || '', activity.artist || '')
    const cachedArt = artworkCache.get(key)
    if (cachedArt === undefined && activity.title && activity.title !== 'Nothing playing') {
      void lookupArtworkUrl(activity.title, activity.artist || '').then((url) => {
        if (!url || !lastActivity) return
        if (trackCacheKey(lastActivity.title, lastActivity.artist) === key) {
          syncActivity(lastActivity)
        }
      })
    }

    const detailsText = clampRpcText(activity.title || 'Nothing playing') || 'Nothing playing'
    const stateRaw = activity.artist
      ? `${activity.artist}${activity.album ? ` — ${activity.album}` : ''}`
      : ''
    const stateText = clampRpcText(stateRaw) || undefined
    const largeText = clampRpcText(activity.album || activity.title || 'omus') || 'omus'
    const smallText = clampRpcText(activity.isPlaying ? 'Playing on omus' : 'Paused') || 'omus'

    const payload: Record<string, unknown> = {
      details: detailsText,
      state: stateText,
      startTimestamp: activity.isPlaying ? activity.startTimestamp : undefined,
      endTimestamp: activity.isPlaying ? activity.endTimestamp : undefined,
      largeImageKey: cachedArt || 'omus_logo',
      largeImageText: largeText,
      smallImageKey: activity.isPlaying ? 'play' : 'pause',
      smallImageText: smallText,
      buttons: [{ label: 'Listening on omus', url: 'https://github.com/bubu07codes/omus' }],
      instance: false
    }
    client.setActivity(payload as unknown as RPC.Presence)
  } catch {
    /* non-fatal */
  }
}

function scheduleReconnect(): void {
  if (destroyed || retryTimer) return
  retryTimer = setTimeout(() => {
    retryTimer = null
    connect()
  }, 15000)
}

function cleanupClient(): void {
  if (client) {
    try {
      client.destroy()
    } catch {
      /* non-fatal */
    }
    client = null
  }
}

export function updateDiscordPresence(activity: DiscordActivity): void {
  lastActivity = activity
  connect()
  syncActivity(activity)
}

export function clearDiscordPresence(): void {
  lastActivity = null
  if (client && ready) {
    try {
      client.clearActivity()
    } catch {
      /* non-fatal */
    }
  }
}

export function destroyDiscordRPC(): void {
  destroyed = true
  if (retryTimer) {
    clearTimeout(retryTimer)
    retryTimer = null
  }
  clearDiscordPresence()
  cleanupClient()
}
