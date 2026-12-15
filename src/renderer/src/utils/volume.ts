/* Perceptual volume curve. The audio engine applies a cubic gain curve
 * (gain = v³), which makes quiet ranges feel cramped on a linear slider.
 * Mapping the thumb position through these inverses makes perceived
 * loudness track the thumb ~linearly (amplitude ≈ p^1.67 ≈ ear-linear),
 * so 50% genuinely sounds half as loud as 100%. */
export const VOLUME_POS_CURVE = 1.8
export const volumeToSliderPos = (v: number): number =>
  Math.pow(Math.max(0, Math.min(1, v)), VOLUME_POS_CURVE)
export const sliderPosToVolume = (p: number): number =>
  Math.pow(Math.max(0, Math.min(1, p)), 1 / VOLUME_POS_CURVE)
