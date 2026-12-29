import { memo, useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import { GripVertical, Music, X } from 'lucide-react'
import type { Track } from '../../types'
import { QueueCard } from '../TrackRows'

interface QueueListProps {
  queue: Track[]
  currentIndex: number | null
  variant: 'main' | 'sidebar'
  isVisible?: boolean
  onLoadIndex: (idx: number) => void
  onRemove: (idx: number) => void
  onReorder?: (fromIdx: number, toIdx: number) => void
  onMove?: (idx: number, direction: 'up' | 'down') => void
  onContextMenu?: (e: MouseEvent, track: Track, idx: number) => void
  onOpenArtist?: (artistName: string) => void
}

/**
 * Shared Up Next queue list used by both the main Queue view and the sidebar
 * DockPanel. Handles drag-and-drop reordering and auto-scrolling so the
 * currently playing track appears near the top of the viewport.
 */
export const QueueList = memo(function QueueList({
  queue,
  currentIndex,
  variant,
  isVisible = true,
  onLoadIndex,
  onRemove,
  onReorder,
  onMove,
  onContextMenu,
  onOpenArtist
}: QueueListProps): React.ReactElement {
  const listRef = useRef<HTMLDivElement | null>(null)
  const [dragIdx, setDragIdx] = useState<number | null>(null)
  const [overIdx, setOverIdx] = useState<number | null>(null)

  useEffect(() => {
    if (!isVisible || currentIndex === null) return
    const list = listRef.current
    if (!list) return
    const targetIdx = Math.max(0, currentIndex - 1)
    const targetEl = list.children[targetIdx] as HTMLElement | undefined
    if (targetEl) {
      requestAnimationFrame(() => {
        targetEl.scrollIntoView({ block: 'start', behavior: 'auto' })
      })
    }
  }, [isVisible, currentIndex])

  const resetDrag = useCallback((): void => {
    setDragIdx(null)
    setOverIdx(null)
  }, [])

  const handleDropOn = useCallback(
    (toIdx: number): void => {
      if (dragIdx !== null && dragIdx !== toIdx) {
        onReorder?.(dragIdx, toIdx)
      }
      resetDrag()
    },
    [dragIdx, onReorder, resetDrag]
  )

  const handleCardContextMenu = useCallback(
    (e: MouseEvent, t: Track, i: number): void => {
      onContextMenu?.(e, t, i)
    },
    [onContextMenu]
  )

  const handleCardMove = useCallback(
    (i: number, d: 'up' | 'down'): void => {
      onMove?.(i, d)
    },
    [onMove]
  )

  if (variant === 'main') {
    return (
      <div ref={listRef}>
        {queue.map((track, idx) => (
          <QueueCard
            key={`${track.id}-${idx}`}
            track={track}
            index={idx}
            isCurrent={currentIndex === idx}
            isLast={idx === queue.length - 1}
            isDragging={dragIdx === idx}
            isOver={overIdx === idx && dragIdx !== null && dragIdx !== idx}
            onLoad={onLoadIndex}
            onContextMenu={handleCardContextMenu}
            onMove={handleCardMove}
            onRemove={onRemove}
            onOpenArtist={onOpenArtist}
            onDragStart={setDragIdx}
            onDragOver={setOverIdx}
            onDrop={handleDropOn}
            onDragEnd={resetDrag}
          />
        ))}
      </div>
    )
  }

  return (
    <div className="dock-list" ref={listRef}>
      {queue.map((t, idx) => {
        const isCur = idx === currentIndex
        return (
          <div
            key={`${t.id}-${idx}`}
            draggable={Boolean(onReorder)}
            className="dock-track-row"
            data-active={isCur}
            data-dragging={dragIdx === idx}
            data-over={overIdx === idx && dragIdx !== null && dragIdx !== idx}
            onDragStart={(e) => {
              e.dataTransfer.effectAllowed = 'move'
              e.dataTransfer.setData('text/plain', String(idx))
              setDragIdx(idx)
            }}
            onDragOver={(e) => {
              e.preventDefault()
              e.dataTransfer.dropEffect = 'move'
              if (overIdx !== idx) setOverIdx(idx)
            }}
            onDrop={(e) => {
              e.preventDefault()
              handleDropOn(idx)
            }}
            onDragEnd={resetDrag}
            onClick={() => onLoadIndex(idx)}
            onContextMenu={(e) => onContextMenu?.(e, t, idx)}
          >
            {onReorder && (
              <span className="queue-grip" title="Drag to reorder" aria-hidden="true">
                <GripVertical size={13} />
              </span>
            )}
            <div className="dock-track-art">
              {t.cover ? <img src={t.cover} alt="" loading="lazy" /> : <Music size={14} />}
            </div>
            <div className="dock-track-info">
              {isCur && <div className="dock-now-tag">NOW PLAYING</div>}
              <div className="dock-track-title" title={t.title}>
                {t.title}
              </div>
              <div className="dock-track-sub" title={t.artist || 'Unknown Artist'}>
                <span
                  className={t.artist && onOpenArtist ? 'artist-link' : undefined}
                  onClick={(e) => {
                    if (t.artist && onOpenArtist) {
                      e.stopPropagation()
                      onOpenArtist(t.artist)
                    }
                  }}
                >
                  {t.artist || 'Unknown Artist'}
                </span>
              </div>
            </div>
            <button
              type="button"
              className="dock-track-rm icon-btn xs"
              title="Remove from queue"
              onClick={(e) => {
                e.stopPropagation()
                onRemove(idx)
              }}
            >
              <X size={12} />
            </button>
          </div>
        )
      })}
    </div>
  )
})
