import { alpha, darken, getContrastRatio, lighten } from '@mui/material/styles'

const HEX_RE = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i

/** Returns true for a #rgb / #rrggbb string. */
export function isHexColor(value) {
  return typeof value === 'string' && HEX_RE.test(value.trim())
}

/** Normalises a branding color, falling back when invalid/missing. */
export function safeColor(value, fallback) {
  return isHexColor(value) ? value.trim() : fallback
}

/** Picks the most readable text color (near-black or white) for a background. */
export function contrastTextFor(bg, dark = '#0A0C0F', light = '#FFFFFF') {
  try {
    return getContrastRatio(bg, dark) >= getContrastRatio(bg, light) ? dark : light
  } catch {
    return light
  }
}

/**
 * Darkens (on light surfaces) or lightens (on dark surfaces) a color until it reaches
 * the requested contrast ratio against `surface`. Keeps any tenant brand color legible
 * as a text/outline color while the raw brand color is still used for fills & glows.
 */
export function ensureContrast(color, surface, ratio = 3) {
  try {
    const surfaceIsDark = getContrastRatio(surface, '#000') < getContrastRatio(surface, '#fff')
    let c = color
    for (let i = 0; i < 24 && getContrastRatio(c, surface) < ratio; i += 1) {
      c = surfaceIsDark ? lighten(c, 0.08) : darken(c, 0.08)
    }
    return c
  } catch {
    return color
  }
}

export { alpha, darken, lighten }
