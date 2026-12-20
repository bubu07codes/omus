import { useEffect, useRef, useCallback, memo } from 'react'
import { VisualizerMode } from '../../types'

interface AudioVisualizerProps {
  analyserNode: AnalyserNode | null
  isPlaying: boolean
  mode?: VisualizerMode
  accentColor?: string
  width?: number
  height?: number
  className?: string
  barCount?: number
}

export const AudioVisualizer = memo(function AudioVisualizer({
  analyserNode,
  isPlaying,
  mode = 'bars',
  accentColor = '#ffffff',
  width = 160,
  height = 36,
  className = '',
  barCount = 24
}: AudioVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const animFrameRef = useRef<number | null>(null)
  const smoothedRef = useRef<Float32Array>(new Float32Array(64))

  const resolveAccentColor = useCallback((raw: string): string => {
    if (!raw || !raw.trim()) return '#ffffff'
    const trimmed = raw.trim()
    if (!trimmed.startsWith('var(')) return trimmed
    const varName = trimmed.match(/var\(([^)]+)\)/)?.[1]?.trim()
    if (varName) {
      try {
        const el = document.querySelector('.app-shell') || document.documentElement
        const computed = getComputedStyle(el).getPropertyValue(varName).trim()
        if (computed) return computed
        const rootVal = getComputedStyle(document.documentElement).getPropertyValue(varName).trim()
        if (rootVal) return rootVal
      } catch {
        /* fall through to neutral */
      }
    }
    return '#ffffff'
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || mode === 'off') return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)

    let dataArray: Uint8Array<ArrayBuffer>
    let bufferLength = 0

    if (analyserNode) {
      bufferLength = analyserNode.frequencyBinCount
      if (!bufferLength || bufferLength < 0 || bufferLength > 16384) bufferLength = 256
      dataArray = new Uint8Array(bufferLength)
    }

    if (smoothedRef.current.length < barCount) {
      smoothedRef.current = new Float32Array(barCount)
    }

    const render = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, width, height)
      const col = resolveAccentColor(accentColor)

      if (!analyserNode || !isPlaying) {
        const numBars = Math.min(barCount, 32)
        const gap = 2.5
        const barWidth = Math.max(2, (width - (numBars - 1) * gap) / numBars)
        ctx.fillStyle = 'rgba(128, 128, 128, 0.22)'
        for (let i = 0; i < numBars; i++) {
          smoothedRef.current[i] *= 0.8
          const h = Math.max(2.5, smoothedRef.current[i] * height)
          const x = i * (barWidth + gap)
          ctx.beginPath()
          ctx.roundRect(x, height - h, barWidth, h, 999)
          ctx.fill()
        }
        if (smoothedRef.current.some((v) => v > 0.01) && !document.hidden) {
          animFrameRef.current = requestAnimationFrame(render)
        }
        return
      }

      if (mode === 'bars') {
        analyserNode.getByteFrequencyData(dataArray)
        const numBars = barCount
        const gap = 2.5
        const barWidth = Math.max(2, (width - (numBars - 1) * gap) / numBars)
        const maxBin = Math.max(numBars, Math.floor(bufferLength * 0.65))

        ctx.fillStyle = col
        for (let i = 0; i < numBars; i++) {
          // Perceptual logarithmic-leaning bin mapping across active musical spectrum
          const norm = i / Math.max(1, numBars - 1)
          const bin = Math.min(maxBin - 1, Math.floor(Math.pow(norm, 1.35) * (maxBin - 1)))
          const rawVal = (dataArray[bin] || 0) / 255
          const prev = smoothedRef.current[i] || 0
          const next = rawVal > prev ? prev + (rawVal - prev) * 0.45 : prev + (rawVal - prev) * 0.22
          smoothedRef.current[i] = next

          const barHeight = Math.max(3, next * (height - 2))
          const x = i * (barWidth + gap)
          const y = height - barHeight

          ctx.globalAlpha = 0.42 + next * 0.58
          ctx.beginPath()
          ctx.roundRect(x, y, barWidth, barHeight, 999)
          ctx.fill()
        }
        ctx.globalAlpha = 1
      } else if (mode === 'wave') {
        analyserNode.getByteTimeDomainData(dataArray)
        const samples = 40
        const step = Math.max(1, Math.floor(bufferLength / samples))
        const pts: { x: number; y: number }[] = []
        for (let i = 0; i < samples; i++) {
          const v = (dataArray[i * step] || 128) / 128.0
          pts.push({
            x: (i / (samples - 1)) * width,
            y: Math.max(2, Math.min(height - 2, (v * height) / 2))
          })
        }

        ctx.lineWidth = 2
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        ctx.strokeStyle = col
        ctx.beginPath()
        ctx.moveTo(pts[0].x, pts[0].y)
        for (let i = 1; i < pts.length - 1; i++) {
          const xc = (pts[i].x + pts[i + 1].x) / 2
          const yc = (pts[i].y + pts[i + 1].y) / 2
          ctx.quadraticCurveTo(pts[i].x, pts[i].y, xc, yc)
        }
        const last = pts[pts.length - 1]
        ctx.lineTo(last.x, last.y)
        ctx.stroke()
      } else if (mode === 'radial') {
        analyserNode.getByteFrequencyData(dataArray)
        const centerX = width / 2
        const centerY = height / 2
        const baseR = Math.min(centerX, centerY) * 0.44
        const points = 28
        const maxBin = Math.max(points, Math.floor(bufferLength * 0.55))

        const coords: { x: number; y: number }[] = []
        for (let i = 0; i < points; i++) {
          const angle = (i / points) * Math.PI * 2 - Math.PI / 2
          const bin = Math.floor((i / points) * maxBin)
          const rawVal = (dataArray[bin] || 0) / 255
          const prev = smoothedRef.current[i] || 0
          const next = prev + (rawVal - prev) * 0.3
          smoothedRef.current[i] = next
          const dist = baseR + next * baseR * 0.95
          coords.push({
            x: centerX + Math.cos(angle) * dist,
            y: centerY + Math.sin(angle) * dist
          })
        }

        ctx.strokeStyle = col
        ctx.lineWidth = 1.75
        ctx.beginPath()
        const firstMidX = (coords[points - 1].x + coords[0].x) / 2
        const firstMidY = (coords[points - 1].y + coords[0].y) / 2
        ctx.moveTo(firstMidX, firstMidY)
        for (let i = 0; i < points; i++) {
          const nextPt = coords[(i + 1) % points]
          const midX = (coords[i].x + nextPt.x) / 2
          const midY = (coords[i].y + nextPt.y) / 2
          ctx.quadraticCurveTo(coords[i].x, coords[i].y, midX, midY)
        }
        ctx.closePath()
        ctx.stroke()
      }

      if (!document.hidden) {
        animFrameRef.current = requestAnimationFrame(render)
      }
    }

    const onVisibilityChange = () => {
      if (!document.hidden && isPlaying && animFrameRef.current === null) {
        animFrameRef.current = requestAnimationFrame(render)
      } else if (document.hidden && animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current)
        animFrameRef.current = null
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    render()

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange)
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current)
        animFrameRef.current = null
      }
    }
  }, [analyserNode, isPlaying, mode, accentColor, width, height, barCount, resolveAccentColor])

  if (mode === 'off') return null

  return (
    <canvas
      ref={canvasRef}
      style={{ width, height, display: 'block' }}
      className={`audio-visualizer ${className}`}
    />
  )
})
