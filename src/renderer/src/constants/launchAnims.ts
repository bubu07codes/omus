export type LaunchAnimMode = 'cascade' | 'bloom' | 'wave' | 'minimal' | 'off'

export const LAUNCH_ANIM_OPTIONS: ReadonlyArray<{
  id: LaunchAnimMode
  name: string
  tagline: string
}> = [
  { id: 'cascade', name: 'Cascade', tagline: 'Letters glide up cleanly' },
  { id: 'bloom', name: 'Bloom', tagline: 'Soft focus fade & settle' },
  { id: 'wave', name: 'Wave', tagline: 'Playful elastic ripple' },
  { id: 'minimal', name: 'Minimal', tagline: 'Quick, crisp reveal' },
  { id: 'off', name: 'Off', tagline: 'Open straight into omus' }
]
