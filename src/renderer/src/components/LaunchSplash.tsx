import React, { useEffect, useState } from 'react'
import type { LaunchAnimMode } from '../constants/launchAnims'

const LETTERS = ['o', 'm', 'u', 's']

interface LaunchSplashProps {
  mode: LaunchAnimMode
  onDone: () => void
}

/** Fullscreen lightweight launch splash that animates each letter of "omus"
 *  and smoothly blends into the live app. */
export function LaunchSplash({ mode, onDone }: LaunchSplashProps) {
  const [phase, setPhase] = useState<'wait' | 'enter' | 'exit'>('wait')

  useEffect(() => {
    if (mode === 'off') {
      onDone()
      return
    }
    const settleMs = 340
    const holdMs = mode === 'minimal' ? 980 : mode === 'wave' ? 1480 : 1360
    const exitMs = mode === 'minimal' ? 520 : 680

    let raf1 = 0
    let raf2 = 0
    let playTimer = 0
    let exitTimer = 0
    let doneTimer = 0

    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        playTimer = window.setTimeout(() => {
          setPhase('enter')
          exitTimer = window.setTimeout(() => setPhase('exit'), holdMs)
          doneTimer = window.setTimeout(() => onDone(), holdMs + exitMs)
        }, settleMs)
      })
    })

    return () => {
      window.cancelAnimationFrame(raf1)
      window.cancelAnimationFrame(raf2)
      window.clearTimeout(playTimer)
      window.clearTimeout(exitTimer)
      window.clearTimeout(doneTimer)
    }
  }, [mode, onDone])

  if (mode === 'off') return null

  return (
    <div
      className={`launch-splash launch-mode-${mode}${phase === 'enter' ? ' is-playing' : ''}${phase === 'exit' ? ' is-playing is-exiting' : ''}`}
      aria-hidden="true"
    >
      <div className="launch-wordmark">
        {LETTERS.map((ch, i) => (
          <span key={ch} className="launch-letter" style={{ '--li': i } as React.CSSProperties}>
            {ch}
          </span>
        ))}
        <span className="launch-underline" />
      </div>
    </div>
  )
}
