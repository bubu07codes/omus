export interface OnlineArtworkResult {
  id: string
  title: string
  artist: string
  album: string
  artworkUrl: string
}

/**
 * Searches online album/track artwork via Electron main-process IPC so requests
 * never hit browser CORS or CSP fetch restrictions.
 */
export async function searchOnlineArtwork(
  query: string,
  limit = 12
): Promise<OnlineArtworkResult[]> {
  const clean = query.trim()
  if (!clean) return []
  if (window.api?.searchOnlineArtwork) {
    try {
      return await window.api.searchOnlineArtwork(clean, limit)
    } catch {
      return []
    }
  }
  return []
}

/**
 * Downloads an artwork URL via main-process IPC and center-crops it into a
 * 512x512 JPEG data URL for clean offline SQLite storage.
 */
export async function fetchImageAsDataUrl(url: string): Promise<string> {
  if (!url) return ''
  try {
    const rawDataUrl = window.api?.fetchArtworkDataUrl
      ? await window.api.fetchArtworkDataUrl(url)
      : url
    if (!rawDataUrl) return url
    const img = new Image()
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = () => reject(new Error('Image load failed'))
      img.src = rawDataUrl
    })
    const size = 512
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    if (!ctx) return rawDataUrl
    const minSide = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height)
    const sx = ((img.naturalWidth || img.width) - minSide) / 2
    const sy = ((img.naturalHeight || img.height) - minSide) / 2
    ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size)
    return canvas.toDataURL('image/jpeg', 0.9)
  } catch {
    return url
  }
}
