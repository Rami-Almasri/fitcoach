/** Default heat ramp (cool → hot). Override with the BodyMap `intensityScale` prop. */
export const DEFAULT_HEAT_SCALE = ['#22D3EE', '#34D399', '#FACC15', '#FB923C', '#EF4444']

const hex = (c) => {
  const v = c.replace('#', '')
  const full = v.length === 3 ? v.split('').map((x) => x + x).join('') : v.slice(0, 6)
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16))
}

/** Interpolates a colour on `scale` for `t` in 0..1. */
export function heatColor(t, scale = DEFAULT_HEAT_SCALE) {
  const v = Math.max(0, Math.min(1, Number(t) || 0))
  if (scale.length === 1) return scale[0]
  const pos = v * (scale.length - 1)
  const i = Math.min(scale.length - 2, Math.floor(pos))
  const f = pos - i
  const a = hex(scale[i])
  const b = hex(scale[i + 1])
  const mix = a.map((x, k) => Math.round(x + (b[k] - x) * f))
  return `#${mix.map((x) => x.toString(16).padStart(2, '0')).join('')}`
}

/** CSS linear-gradient for a legend bar. */
export const heatGradient = (scale = DEFAULT_HEAT_SCALE, dir = 'to right') => `linear-gradient(${dir}, ${scale.join(', ')})`
