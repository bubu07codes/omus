import { memo } from 'react'
import type { MouseEvent } from 'react'
import { Track } from '../types'
import { Edit3, MoreVertical, Music, ChevronUp, ChevronDown, GripVertical, X } from 'lucide-react'

// Mirrors the app's formatTime helper for row-level display (stable module fn so
// rows can be memoized without re-creating closures every render).
const formatTime = (secs: number): string => {
  if (Number.isNaN(secs) || secs < 0) return '0:00'
  return `${Math.floor(secs / 60)}:${Math.floor(secs % 60)
    .toString()
    .padStart(2, '0')}`
}

interface RowCallbacks {
  onLoad: (index: number, list: Track[]) => void
  onContextMenu: (e: MouseEvent, track: Track, list: Track[], index: number) => void
  onDelete?: (trackId: string, e?: MouseEvent) => void
  onOpenArtist?: (artistName: string) => void
  onOpenAlbum?: (albumName: string) => void
}

interface LibraryTableRowProps extends RowCallbacks {
  track: Track
  index: number
  list: Track[]
  isActive: boolean
  isPlaying: boolean
  onTagEdit: (track: Track) => void
}

// Library "List" (table) row — memoized so the 4×/sec audio-driven App
// re-renders skip the whole list (props stay referentially stable).
export const LibraryTableRow = memo(function LibraryTableRow({
  track,
  index,
  list,
  isActive,
  isPlaying,
  onLoad,
  onContextMenu,
  onTagEdit,
  onOpenArtist,
  onOpenAlbum
}: LibraryTableRowProps) {
  return (
    <tr
      className="track-row"
      data-active={isActive}
      onClick={() => onLoad(index, list)}
      onContextMenu={(e) => onContextMenu(e, track, list, index)}
    >
      <td className="idx">
        {isActive && isPlaying ? (
          <div className="eq">
            <span />
            <span />
            <span />
          </div>
        ) : (
          index + 1
        )}
      </td>
      <td className="t-title">
        <div className="art-thumb">{track.cover && <img src={track.cover} alt="" />}</div>
        <span>{track.title}</span>
      </td>
      <td className="t-sub">
        <span
          className={track.artist && onOpenArtist ? 'artist-link' : undefined}
          onClick={(e) => {
            if (track.artist && onOpenArtist) {
              e.stopPropagation()
              onOpenArtist(track.artist)
            }
          }}
        >
          {track.artist || 'Unknown Artist'}
        </span>
      </td>
      <td className="t-sub">
        <span
          className={track.album && onOpenAlbum ? 'album-link' : undefined}
          onClick={(e) => {
            if (track.album && onOpenAlbum) {
              e.stopPropagation()
              onOpenAlbum(track.album)
            }
          }}
        >
          {track.album || '—'}
        </span>
      </td>
      <td className="t-time">{formatTime(track.duration)}</td>
      <td>
        <button
          className="row-action icon-btn xs"
          title="Edit"
          aria-label="Edit track"
          onClick={(e) => {
            e.stopPropagation()
            onTagEdit(track)
          }}
        >
          <Edit3 size={13} />
        </button>
      </td>
      <td>
        <button
          className="row-action icon-btn xs"
          title="More options"
          aria-label="More options"
          onClick={(e) => {
            e.stopPropagation()
            onContextMenu(e, track, list, index)
          }}
        >
          <MoreVertical size={13} />
        </button>
      </td>
    </tr>
  )
})

interface LibraryCardRowProps extends RowCallbacks {
  track: Track
  index: number
  list: Track[]
}

// Library "Grid" card — memoized.
export const LibraryCardRow = memo(function LibraryCardRow({
  track,
  index,
  list,
  onLoad,
  onContextMenu,
  onOpenArtist
}: LibraryCardRowProps) {
  return (
    <div
      className="track-card"
      onClick={() => onLoad(index, list)}
      onContextMenu={(e) => onContextMenu(e, track, list, index)}
    >
      <button
        type="button"
        className="card-x"
        title="More options"
        aria-label="More options"
        onClick={(e) => {
          e.stopPropagation()
          onContextMenu(e, track, list, index)
        }}
      >
        <MoreVertical size={12} />
      </button>
      <div className="art">
        {track.cover ? (
          <img src={track.cover} alt="" />
        ) : (
          <div
            style={{
              display: 'flex',
              height: '100%',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Music size={28} opacity={0.3} />
          </div>
        )}
      </div>
      <div
        style={{
          fontWeight: 800,
          fontSize: 13,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis'
        }}
      >
        {track.title}
      </div>
      <div
        style={{
          fontSize: 11,
          color: 'var(--text-secondary)',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          marginTop: 2
        }}
      >
        <span
          className={track.artist && onOpenArtist ? 'artist-link' : undefined}
          onClick={(e) => {
            if (track.artist && onOpenArtist) {
              e.stopPropagation()
              onOpenArtist(track.artist)
            }
          }}
        >
          {track.artist || 'Unknown Artist'}
        </span>
      </div>
    </div>
  )
})

interface LibraryGroupRowProps {
  track: Track
  index: number
  groupIndex: number
  list: Track[]
  isActive: boolean
  isPlaying: boolean
  isOver: boolean
  isDragging: boolean
  onLoad: (index: number, list: Track[]) => void
  onContextMenu: (e: MouseEvent, track: Track, list: Track[], index: number) => void
  onDragStart: (trackId: string) => void
  onDragEnd: () => void
  onDragOver: (trackId: string) => void
  onDrop: (trackId: string) => void
}

// Library "Albums/Grouped" per-track row — memoized (drag state is passed in
// as props so identity stays stable between audio ticks).
export const LibraryGroupRow = memo(function LibraryGroupRow({
  track,
  index,
  groupIndex,
  list,
  isActive,
  isPlaying,
  isOver,
  isDragging,
  onLoad,
  onContextMenu,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDrop
}: LibraryGroupRowProps) {
  return (
    <div
      draggable
      className="library-group-row"
      data-over={isOver}
      data-dragging={isDragging}
      data-active={isActive}
      onDragStart={() => onDragStart(track.id)}
      onDragEnd={onDragEnd}
      onDragOver={(e) => {
        e.preventDefault()
        onDragOver(track.id)
      }}
      onDrop={(e) => {
        e.preventDefault()
        onDrop(track.id)
      }}
      onClick={() => onLoad(index, list)}
      onContextMenu={(e) => onContextMenu(e, track, list, index)}
    >
      <span
        style={{
          color: isActive && isPlaying ? 'var(--accent)' : 'var(--text-secondary)',
          fontSize: 11,
          fontWeight: 700
        }}
      >
        {groupIndex + 1 + '.'}
      </span>
      <span
        style={{
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          fontWeight: isActive ? 800 : 500
        }}
      >
        {track.title}
      </span>
      <span style={{ textAlign: 'right', color: 'var(--text-secondary)', fontSize: 11 }}>
        {formatTime(track.duration)}
      </span>
    </div>
  )
})
interface QueueCardProps {
  track: Track
  index: number
  isCurrent: boolean
  isLast: boolean
  isDragging?: boolean
  isOver?: boolean
  onLoad: (index: number) => void
  onContextMenu: (e: MouseEvent, track: Track, index: number) => void
  onMove: (index: number, direction: 'up' | 'down') => void
  onRemove: (index: number) => void
  onOpenArtist?: (artistName: string) => void
  onDragStart?: (index: number) => void
  onDragOver?: (index: number) => void
  onDrop?: (index: number) => void
  onDragEnd?: () => void
}

// Queue card in the "Queue" view — memoized with smooth drag-and-drop reordering.
export const QueueCard = memo(function QueueCard({
  track,
  index,
  isCurrent,
  isLast,
  isDragging = false,
  isOver = false,
  onLoad,
  onContextMenu,
  onMove,
  onRemove,
  onOpenArtist,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd
}: QueueCardProps) {
  return (
    <div
      draggable
      className="queue-card"
      data-active={isCurrent}
      data-dragging={isDragging}
      data-over={isOver}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = 'move'
        e.dataTransfer.setData('text/plain', String(index))
        onDragStart?.(index)
      }}
      onDragOver={(e) => {
        e.preventDefault()
        e.dataTransfer.dropEffect = 'move'
        onDragOver?.(index)
      }}
      onDrop={(e) => {
        e.preventDefault()
        onDrop?.(index)
      }}
      onDragEnd={() => onDragEnd?.()}
      onClick={() => onLoad(index)}
      onContextMenu={(e) => onContextMenu(e, track, index)}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
        <span className="queue-grip" title="Drag to reorder" aria-hidden="true">
          <GripVertical size={14} />
        </span>
        <span style={{ fontSize: 11, color: 'var(--text-secondary)', width: 20 }}>{index + 1}</span>
        <div className="art-thumb">{track.cover && <img src={track.cover} alt="" />}</div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div
            style={{
              fontWeight: 800,
              fontSize: 13,
              color: isCurrent ? 'var(--accent)' : 'inherit',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}
          >
            {track.title}
          </div>
          <div
            style={{
              fontSize: 11,
              color: 'var(--text-secondary)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}
          >
            <span
              className={track.artist && onOpenArtist ? 'artist-link' : undefined}
              onClick={(e) => {
                if (track.artist && onOpenArtist) {
                  e.stopPropagation()
                  onOpenArtist(track.artist)
                }
              }}
            >
              {track.artist || 'Unknown Artist'}
            </span>
          </div>
        </div>
        <div style={{ fontSize: 11, color: 'var(--text-secondary)', paddingRight: 10 }}>
          {formatTime(track.duration)}
        </div>
      </div>
      <div className="queue-actions" onClick={(e) => e.stopPropagation()}>
        <button
          className="queue-btn icon-btn xs"
          disabled={index === 0}
          onClick={() => onMove(index, 'up')}
          title="Move Up"
          aria-label="Move up"
        >
          <ChevronUp size={14} />
        </button>
        <button
          className="queue-btn icon-btn xs"
          disabled={isLast}
          onClick={() => onMove(index, 'down')}
          title="Move Down"
          aria-label="Move down"
        >
          <ChevronDown size={14} />
        </button>
        <button
          className="queue-btn icon-btn xs"
          onClick={() => onRemove(index)}
          title="Remove"
          aria-label="Remove"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  )
})
