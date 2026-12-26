import React from 'react'
import { Home, Library, ListMusic, Mic2 } from 'lucide-react'
import { GoogleFontPreset, Theme, AnimationPreset } from '../types'

export const PRESET_FONTS: GoogleFontPreset[] = [
  { name: 'Original', family: 'Plus Jakarta Sans' },
  { name: 'Techno', family: 'Space Grotesk' }
]

export const PRESET_THEMES: Theme[] = [
  {
    id: 'dark',
    name: 'Dark',
    bg: '#09090b',
    sidebarBg: '#050507',
    cardBg: '#141418',
    textPrimary: '#f4f4f5',
    textSecondary: '#a1a1aa',
    accent: '#ffffff'
  },
  {
    id: 'amber',
    name: 'Amber',
    bg: '#120d06',
    sidebarBg: '#0b0804',
    cardBg: '#1c150b',
    textPrimary: '#fef3c7',
    textSecondary: '#b48a4a',
    accent: '#f59e0b'
  },
  {
    id: 'crimson',
    name: 'Red',
    bg: '#130809',
    sidebarBg: '#0b0405',
    cardBg: '#1f0e11',
    textPrimary: '#fff1f2',
    textSecondary: '#b87a82',
    accent: '#f43f5e'
  },
  {
    id: 'midnight',
    name: 'Midnight',
    bg: '#090e1a',
    sidebarBg: '#060912',
    cardBg: '#11192c',
    textPrimary: '#f1f5f9',
    textSecondary: '#8da2be',
    accent: '#38bdf8'
  },
  {
    id: 'nord',
    name: 'Nord',
    bg: '#181c24',
    sidebarBg: '#12161d',
    cardBg: '#222834',
    textPrimary: '#eceff4',
    textSecondary: '#97a3b8',
    accent: '#88c0d0'
  },
  {
    id: 'gruvbox',
    name: 'Gruvbox',
    bg: '#161513',
    sidebarBg: '#100f0d',
    cardBg: '#211f1c',
    textPrimary: '#fbf1c7',
    textSecondary: '#b5a68e',
    accent: '#fe8019'
  },
  {
    id: 'forest',
    name: 'Forest',
    bg: '#09110d',
    sidebarBg: '#050b08',
    cardBg: '#111f18',
    textPrimary: '#ecfdf5',
    textSecondary: '#7da691',
    accent: '#10b981'
  },
  {
    id: 'cyberpunk',
    name: 'Cyber',
    bg: '#080b14',
    sidebarBg: '#04060c',
    cardBg: '#101626',
    textPrimary: '#f8fafc',
    textSecondary: '#7dd3fc',
    accent: '#f43f5e'
  },
  {
    id: 'dracula',
    name: 'Dracula',
    bg: '#13141f',
    sidebarBg: '#0d0e16',
    cardBg: '#1c1e2e',
    textPrimary: '#f8f8f2',
    textSecondary: '#989bc0',
    accent: '#bd93f9'
  },
  {
    id: 'synthwave',
    name: 'Synthwave',
    bg: '#0b0816',
    sidebarBg: '#06040e',
    cardBg: '#151029',
    textPrimary: '#f5f3ff',
    textSecondary: '#9e8fc2',
    accent: '#ff2a85'
  },
  {
    id: 'monochrome',
    name: 'Concrete',
    bg: '#18181b',
    sidebarBg: '#111114',
    cardBg: '#242429',
    textPrimary: '#fafafa',
    textSecondary: '#a1a1aa',
    accent: '#d4d4d8'
  },
  {
    id: 'paper',
    name: 'Light',
    bg: '#f4f4f0',
    sidebarBg: '#eae9e4',
    cardBg: '#ffffff',
    textPrimary: '#18181b',
    textSecondary: '#71717a',
    accent: '#2563eb'
  }
]

// Selector for interactive action buttons that can safely receive hover/active transforms without
// distorting delicate controls (titlebar, left rail, segmented tabs, player controls, switches, cards).
const BTN_ANIM_SEL =
  'button:not(:disabled):not(.title-bar-btn):not(.rail-btn):not(.sp-btn-icon):not(.sp-play-btn):not(.sp-heart-btn):not(.seg button):not(.switch-label):not(.home-tile):not(.row-action):not(.queue-btn):not(.pl-opt-row):not(.menu-opt):not(.gs-item):not(.rail-pl-item):not(.settings-nav-btn):not(.ws-tab):not(.ws-dock-chip):not(.title-bar-logo):not(.title-bar-close):not(.no-anim)'
export const PRESET_ANIMATIONS: AnimationPreset[] = [
  {
    id: 'off',
    name: 'Off',
    tagline: 'No motion',
    uiTransition: 'none',
    scrollBehavior: 'auto',
    globalCss: `
    [data-anim="off"] *, [data-anim="off"] *::before, [data-anim="off"] *::after { transition: none !important; animation: none !important; scroll-behavior: auto !important; }
  `
  },
  {
    id: 'subtle',
    name: 'Subtle',
    tagline: 'Minimal feedback',
    uiTransition: 'all 0.12s ease-out',
    scrollBehavior: 'smooth',
    globalCss: `
    [data-anim="subtle"] ${BTN_ANIM_SEL}:hover { filter: brightness(1.05); }
    [data-anim="subtle"] ${BTN_ANIM_SEL}:active { filter: brightness(0.97); }
  `
  },
  {
    id: 'modern',
    name: 'Snappy',
    tagline: 'Fast and tight',
    uiTransition: 'all 0.15s cubic-bezier(0.2, 0, 0, 1)',
    scrollBehavior: 'smooth',
    globalCss: `
    [data-anim="modern"] ${BTN_ANIM_SEL}:hover { filter: brightness(1.08); transform: translateY(-1px); }
    [data-anim="modern"] ${BTN_ANIM_SEL}:active { filter: brightness(0.95); transform: translateY(0); }
  `
  },
  {
    id: 'smooth',
    name: 'Smooth',
    tagline: 'Fluid and balanced',
    uiTransition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
    scrollBehavior: 'smooth',
    globalCss: `
    [data-anim="smooth"] ${BTN_ANIM_SEL}:hover { filter: brightness(1.07); transform: translateY(-1px); }
    [data-anim="smooth"] ${BTN_ANIM_SEL}:active { filter: brightness(0.97); transform: translateY(0); }
  `
  },
  {
    id: 'playful',
    name: 'Spring',
    tagline: 'Bouncy overshoot',
    uiTransition: 'all 0.28s cubic-bezier(0.34, 1.38, 0.64, 1)',
    scrollBehavior: 'smooth',
    globalCss: `
    [data-anim="playful"] ${BTN_ANIM_SEL}:hover { transform: translateY(-1.5px) scale(1.02); }
    [data-anim="playful"] ${BTN_ANIM_SEL}:active { transform: scale(0.95) translateY(1px); }
    [data-anim="playful"] .track-row:hover { transform: scale(1.004); }
    [data-anim="playful"] .track-card:hover,
    [data-anim="playful"] .album-card:hover,
    [data-anim="playful"] .pl-card:hover,
    [data-anim="playful"] .discover-card:hover { transform: translateY(-4px) scale(1.012); }
  `
  },
  {
    id: 'glow',
    name: 'Glow',
    tagline: 'Accent light on hover',
    uiTransition: 'all 0.2s ease',
    scrollBehavior: 'smooth',
    globalCss: `
    [data-anim="glow"] ${BTN_ANIM_SEL}:hover { box-shadow: 0 0 12px color-mix(in srgb, var(--accent) 42%, transparent); transform: translateY(-1px); }
    [data-anim="glow"] .track-row[data-active="true"] { box-shadow: inset 3px 0 0 var(--art-accent, var(--accent)); }
  `
  }
]

export const NAV_ITEMS: {
  id: 'home' | 'library' | 'playlists' | 'queue' | 'lyrics'
  label: string
  IconComp: React.ComponentType<{ size?: number | string }>
}[] = [
  { id: 'home', label: 'Home', IconComp: Home },
  { id: 'library', label: 'Library', IconComp: Library },
  { id: 'playlists', label: 'Playlists', IconComp: ListMusic },
  { id: 'lyrics', label: 'Lyrics', IconComp: Mic2 }
]

export const PL_PALETTES: [string, string][] = [
  ['#667eea', '#764ba2'],
  ['#f093fb', '#f5576c'],
  ['#4facfe', '#00f2fe'],
  ['#43e97b', '#38f9d7'],
  ['#fa709a', '#fee140'],
  ['#30cfd0', '#330867'],
  ['#a8edea', '#fed6e3'],
  ['#8e9eab', '#eef2f3']
]

export const playlistGradient = (id: string): [string, string] => {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0
  return PL_PALETTES[h % PL_PALETTES.length]
}

export const parseGradient = (raw?: string | null): [string, string] | null => {
  if (!raw) return null
  try {
    const p = JSON.parse(raw)
    if (Array.isArray(p) && p.length >= 2) return [String(p[0]), String(p[1])]
  } catch {
    /* empty */
  }
  return null
}
