import React, { memo, useEffect, useRef } from 'react'
import {
  Plus,
  X,
  Home,
  Library,
  ListMusic,
  ListOrdered,
  Compass,
  Mic2,
  Settings,
  Disc3,
  Heart,
  PanelRightOpen,
  PanelRightClose
} from 'lucide-react'

export type AppView =
  'home' | 'library' | 'playlists' | 'discover' | 'queue' | 'lyrics' | 'settings'
export type DockPanelType = 'queue' | 'lyrics' | 'nowplaying' | 'liked'

export interface WorkspaceTab {
  id: string
  view: AppView
  label: string
  playlistId?: string | null
  homeDetail?: { kind: 'album'; key: string } | { kind: 'artist'; name: string } | null
}

interface WorkspaceTabsProps {
  tabs: WorkspaceTab[]
  activeTabId: string
  dockOpen: boolean
  dockPanel: DockPanelType
  onSelectTab: (tabId: string) => void
  onCloseTab: (tabId: string) => void
  onNewTab: () => void
  onToggleDock: (panel?: DockPanelType) => void
}

function TabIcon({ view }: { view: AppView }): React.ReactElement {
  switch (view) {
    case 'home':
      return <Home size={13} />
    case 'library':
      return <Library size={13} />
    case 'playlists':
      return <ListMusic size={13} />
    case 'discover':
      return <Compass size={13} />
    case 'lyrics':
      return <Mic2 size={13} />
    case 'settings':
      return <Settings size={13} />
    case 'queue':
    default:
      return <ListOrdered size={13} />
  }
}

export const WorkspaceTabs = memo(function WorkspaceTabs({
  tabs,
  activeTabId,
  dockOpen,
  dockPanel,
  onSelectTab,
  onCloseTab,
  onNewTab,
  onToggleDock
}: WorkspaceTabsProps): React.ReactElement {
  const tablistRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const activeEl = tablistRef.current?.querySelector<HTMLElement>('.ws-tab[data-active="true"]')
    activeEl?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' })
  }, [activeTabId, tabs.length])

  return (
    <div className="ws-tabbar">
      <div
        ref={tablistRef}
        className="ws-tabs-scroll"
        role="tablist"
        onWheel={(e) => {
          if (e.deltaY !== 0 && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
            e.currentTarget.scrollLeft += e.deltaY
          }
        }}
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeTabId
          return (
            <div
              key={tab.id}
              role="tab"
              tabIndex={isActive ? 0 : -1}
              aria-selected={isActive}
              className="ws-tab"
              data-active={isActive}
              onClick={() => onSelectTab(tab.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onSelectTab(tab.id)
                }
              }}
              onMouseDown={(e) => {
                if (e.button === 1 && tabs.length > 1) e.preventDefault()
              }}
              onAuxClick={(e) => {
                if (e.button === 1 && tabs.length > 1) {
                  e.preventDefault()
                  onCloseTab(tab.id)
                }
              }}
              title={tab.label}
            >
              <span className="ws-tab-ico">
                <TabIcon view={tab.view} />
              </span>
              <span className="ws-tab-lbl">{tab.label}</span>
              {tabs.length > 1 && (
                <button
                  type="button"
                  className="ws-tab-close"
                  aria-label={`Close ${tab.label} tab`}
                  onClick={(e) => {
                    e.stopPropagation()
                    onCloseTab(tab.id)
                  }}
                >
                  <X size={11} />
                </button>
              )}
            </div>
          )
        })}
        <button
          type="button"
          className="ws-tab-add"
          onClick={onNewTab}
          title="New tab (Ctrl+T)"
          aria-label="New tab"
        >
          <Plus size={14} />
        </button>
      </div>

      <div className="ws-dock-right">
        <div className="ws-dock-shortcuts" role="group" aria-label="Side panels">
          <button
            type="button"
            className="ws-dock-chip"
            data-active={dockOpen && dockPanel === 'nowplaying'}
            onClick={() => onToggleDock('nowplaying')}
            title="Side panel: Now Playing"
            aria-label="Side panel: Now Playing"
          >
            <Disc3 size={14} />
          </button>
          <button
            type="button"
            className="ws-dock-chip"
            data-active={dockOpen && dockPanel === 'queue'}
            onClick={() => onToggleDock('queue')}
            title="Side panel: Up Next"
            aria-label="Side panel: Up Next"
          >
            <ListOrdered size={14} />
          </button>
          <button
            type="button"
            className="ws-dock-chip"
            data-active={dockOpen && dockPanel === 'lyrics'}
            onClick={() => onToggleDock('lyrics')}
            title="Side panel: Lyrics"
            aria-label="Side panel: Lyrics"
          >
            <Mic2 size={14} />
          </button>
          <button
            type="button"
            className="ws-dock-chip"
            data-active={dockOpen && dockPanel === 'liked'}
            onClick={() => onToggleDock('liked')}
            title="Side panel: Liked Songs"
            aria-label="Side panel: Liked Songs"
          >
            <Heart size={14} />
          </button>
        </div>
        <span
          aria-hidden="true"
          style={{
            width: 1,
            height: 16,
            background: 'var(--border)',
            margin: '0 2px',
            flexShrink: 0
          }}
        />
        <button
          type="button"
          className="ws-dock-toggle"
          onClick={() => onToggleDock()}
          title={dockOpen ? 'Hide side panel' : 'Show side panel'}
          aria-label={dockOpen ? 'Hide side panel' : 'Show side panel'}
        >
          {dockOpen ? <PanelRightClose size={15} /> : <PanelRightOpen size={15} />}
        </button>
      </div>
    </div>
  )
})
