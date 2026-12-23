export type TabAnimMode = 'slide' | 'rise' | 'zoom' | 'blur' | 'fade' | 'off'

export const TAB_ANIM_OPTIONS: ReadonlyArray<{
  id: TabAnimMode
  name: string
  tagline: string
}> = [
  { id: 'slide', name: 'Slide', tagline: 'Directional glide between tabs' },
  { id: 'rise', name: 'Rise', tagline: 'Smooth upward settle' },
  { id: 'zoom', name: 'Zoom', tagline: 'Subtle scale & focus in' },
  { id: 'blur', name: 'Blur', tagline: 'Soft atmospheric dissolve' },
  { id: 'fade', name: 'Fade', tagline: 'Quick, minimal crossfade' },
  { id: 'off', name: 'Off', tagline: 'Instant switch, no motion' }
]
