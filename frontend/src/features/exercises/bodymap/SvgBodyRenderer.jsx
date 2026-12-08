import { memo, useId } from 'react'
import { useTheme } from '@mui/material'
import { CONTOURS, MUSCLE_SHAPES, SILHOUETTE, VIEWBOX } from './bodyGeometry'

/**
 * BodyMapRenderer contract — every renderer (this SVG one, a future glTF/3D one) receives the same props:
 *
 * @typedef {object} ShapeState
 * @property {object|null} region      API region bound to this shape (null → inactive shape)
 * @property {string} fill             Resolved fill colour
 * @property {string|null} glow        Glow colour (hover / focus / selected), null for none
 * @property {boolean} selected
 * @property {boolean} pulse           Animate (selected)
 * @property {boolean} focusable       Keyboard focusable + clickable
 * @property {string} label            Accessible name
 *
 * @typedef {object} BodyMapRendererProps
 * @property {'front'|'back'} view
 * @property {Record<string, ShapeState>} shapes  keyed by svg_id (a 3D renderer keys meshes by region.model_identifier)
 * @property {boolean} [loading]                  Draw the figure as a shimmering placeholder
 * @property {(svgId: string, e: PointerEvent) => void} [onShapeEnter]
 * @property {(svgId: string, e: PointerEvent) => void} [onShapeMove]
 * @property {(svgId: string) => void} [onShapeLeave]
 * @property {(svgId: string, e) => void} [onShapeActivate]   click / tap / Enter / Space
 * @property {(svgId: string, el: Element) => void} [onShapeFocus]
 * @property {(svgId: string) => void} [onShapeBlur]
 * @property {string} [title]
 */

/** SVG implementation of the BodyMapRenderer contract. */
function SvgBodyRenderer({ view, shapes = {}, loading = false, onShapeEnter, onShapeMove, onShapeLeave, onShapeActivate, onShapeFocus, onShapeBlur, title, hidden = false }) {
  const theme = useTheme()
  const dark = theme.palette.mode === 'dark'
  const uid = useId().replace(/:/g, '')
  const skinTop = dark ? '#1C222B' : '#E9ECF1'
  const skinBottom = dark ? '#141920' : '#DCE1E8'
  const outline = dark ? 'rgba(255,255,255,0.10)' : 'rgba(15,20,25,0.14)'
  const contour = dark ? 'rgba(255,255,255,0.07)' : 'rgba(15,20,25,0.10)'
  const muscles = MUSCLE_SHAPES[view] || []

  return (
    <svg
      viewBox={`0 0 ${VIEWBOX.width} ${VIEWBOX.height}`}
      width="100%"
      height="100%"
      role="group"
      aria-label={title}
      aria-hidden={hidden || undefined}
      style={{ display: 'block', overflow: 'visible' }}
    >
      <defs>
        <linearGradient id={`skin-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={skinTop} />
          <stop offset="100%" stopColor={skinBottom} />
        </linearGradient>
        <radialGradient id={`sheen-${uid}`} cx="50%" cy="28%" r="60%">
          <stop offset="0%" stopColor={dark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.7)'} />
          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
        </radialGradient>
        <radialGradient id={`floor-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={dark ? 'rgba(0,0,0,0.55)' : 'rgba(15,20,25,0.16)'} />
          <stop offset="100%" stopColor="rgba(0,0,0,0)" />
        </radialGradient>
      </defs>

      {/* ground shadow */}
      <ellipse cx="100" cy="433" rx="46" ry="5" fill={`url(#floor-${uid})`} />

      {/* silhouette: outline pass then fill pass = clean union outline */}
      <g aria-hidden style={loading ? { animation: 'fcPulse 1.6s ease-in-out infinite' } : undefined}>
        <g fill="none" stroke={outline} strokeWidth="2.4" strokeLinejoin="round">
          {SILHOUETTE.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
        <g fill={`url(#skin-${uid})`}>
          {SILHOUETTE.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
      </g>

      {!loading && (
        <g>
          {muscles.map((shape) => {
            const s = shapes[shape.id]
            const active = Boolean(s?.region)
            const focusable = active && s.focusable
            return (
              <path
                key={shape.id}
                id={`${uid}-${shape.id}`}
                data-svg-id={shape.id}
                d={shape.d}
                fill={s?.fill}
                stroke={s?.glow || (dark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.6)')}
                strokeWidth={s?.glow ? 1.1 : 0.6}
                strokeLinejoin="round"
                role={active ? (focusable ? 'button' : 'img') : undefined}
                tabIndex={focusable ? 0 : undefined}
                aria-label={active ? s.label : undefined}
                aria-pressed={focusable ? Boolean(s.selected) : undefined}
                aria-hidden={active ? undefined : true}
                onPointerEnter={active ? (e) => onShapeEnter?.(shape.id, e) : undefined}
                onPointerMove={active ? (e) => onShapeMove?.(shape.id, e) : undefined}
                onPointerLeave={active ? () => onShapeLeave?.(shape.id) : undefined}
                onClick={focusable ? (e) => onShapeActivate?.(shape.id, e) : undefined}
                onKeyDown={
                  focusable
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          onShapeActivate?.(shape.id, e)
                        }
                      }
                    : undefined
                }
                onFocus={focusable ? (e) => onShapeFocus?.(shape.id, e.currentTarget) : undefined}
                onBlur={focusable ? () => onShapeBlur?.(shape.id) : undefined}
                style={{
                  cursor: focusable ? 'pointer' : 'default',
                  outline: 'none',
                  transition: 'fill .22s ease, stroke .22s ease, filter .22s ease, opacity .22s ease',
                  filter: s?.glow ? `drop-shadow(0 0 ${s.selected ? 5 : 4}px ${s.glow})` : 'none',
                  animation: s?.pulse ? 'fcBodyPulse 1.8s ease-in-out infinite' : 'none',
                  opacity: active ? 1 : 0.55,
                  WebkitTapHighlightColor: 'transparent',
                }}
              />
            )
          })}
        </g>
      )}

      {/* contour detail + sheen over everything, never interactive */}
      <g fill="none" stroke={contour} strokeWidth="0.8" strokeLinecap="round" pointerEvents="none" aria-hidden>
        {CONTOURS[view].map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      <g pointerEvents="none" aria-hidden>
        {SILHOUETTE.slice(0, 3).map((d, i) => (
          <path key={i} d={d} fill={`url(#sheen-${uid})`} />
        ))}
      </g>
    </svg>
  )
}

export default memo(SvgBodyRenderer)
