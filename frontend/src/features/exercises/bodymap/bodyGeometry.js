/**
 * Hand-authored stylised anatomical figure (athletic build) for the 2D body map.
 *
 * Coordinate system: viewBox 0 0 200 440, figure centred on x = 100.
 * Shapes are authored once for the viewer's LEFT half and mirrored (x → 200 − x) for the other half,
 * which guarantees perfect symmetry. Only absolute M / L / C / Q / Z commands are used.
 *
 * Muscle shape ids equal `body_regions.svg_id` (see docs/modules/body-map-svg.md). `side` is the figure's own
 * side: in the FRONT view the viewer's left half is the figure's RIGHT side; in the BACK view it is the LEFT side.
 * Anything without an id (silhouette, contours) is decoration and never interactive.
 */

export const VIEWBOX = { width: 200, height: 440 }

/** Mirrors an absolute path around the vertical centre line. */
export function mirrorPath(d) {
  let index = 0
  return d.replace(/([MLCQZ])|(-?\d*\.?\d+)/g, (token, cmd, num) => {
    if (cmd) {
      index = 0
      return cmd
    }
    const out = index % 2 === 0 ? String(+(VIEWBOX.width - parseFloat(num)).toFixed(2)) : num
    index += 1
    return out
  })
}

const both = (d) => `${d} ${mirrorPath(d)}`

// ---------------------------------------------------------------------------------------------
// Silhouette (shared by both views; drawn as a union of parts)
// ---------------------------------------------------------------------------------------------
const HEAD = 'M100,8 C114,8 121,19 121,33 C121,42 119,49 116,54 C112,60 106,64 100,64 C94,64 88,60 84,54 C81,49 79,42 79,33 C79,19 86,8 100,8 Z'
const EAR = 'M80,33 C76,33 75,39 76,43 C77,47 79,48 81,46 Z'
const TORSO = 'M100,58 L89,60 C89,67 88,72 86,75 C78,79 66,81 57,84 C47,87 42,96 42,108 C42,116 50,121 64,124 C66,140 67,156 70,172 C72,184 72,192 70,200 C67,210 64,218 64,226 C76,234 90,240 100,246 Z'
const ARM =
  'M58,88 C48,90 43,98 43,106 C41,118 37,134 36,150 C35,158 35,164 35,168 C32,180 30,196 28,214 C27,222 27,228 27,234 C24,242 22,254 22,266 C22,274 24,282 28,284 C31,285 33,282 33,278 C34,272 35,264 36,258 C37,262 38,266 40,266 C41,262 40,252 39,244 C39,240 39,238 38,234 C41,222 45,206 47,192 C48,184 49,176 49,170 C52,160 56,146 59,134 C61,128 62,124 62,120 Z'
const LEG =
  'M64,212 C59,228 57,248 58,268 C59,286 63,302 66,316 C64,326 62,338 62,350 C62,364 66,380 70,396 C71,400 71,404 71,408 C68,414 66,422 68,428 C72,433 84,433 88,430 C89,426 88,420 86,414 C86,410 86,406 86,402 C87,388 89,372 89,356 C89,344 87,334 85,326 C86,318 87,312 88,306 C92,290 96,272 99,256 C100,252 100,248 100,244 C90,238 76,226 64,212 Z'

export const SILHOUETTE = [HEAD, both(EAR), both(TORSO), ARM, mirrorPath(ARM), LEG, mirrorPath(LEG)]

// ---------------------------------------------------------------------------------------------
// Muscle shapes, authored on the viewer's left half
// ---------------------------------------------------------------------------------------------
const FRONT_LEFT_HALF = {
  traps: 'M88,70 C87,75 83,78 77,80 C70,82 64,84 59,86 C66,87 75,87 83,85 C87,84 89,81 89,77 Z',
  delts: 'M58,88 C49,90 44,98 44,107 C44,117 46,127 49,136 C53,130 57,122 60,114 C62,107 63,99 62,91 C61,89 60,88 58,88 Z',
  chest: 'M97,89 C88,88 75,89 65,93 C63,101 64,113 67,124 C73,132 82,136 91,136 C95,136 97,134 99,132 L99,91 Z',
  biceps: 'M53,138 C48,143 44,150 43,157 C42,162 43,166 46,167 C50,165 53,159 55,151 C57,144 58,137 58,131 C56,132 54,134 53,138 Z',
  forearms: 'M36,172 C33,182 31,196 29,210 C28,220 28,227 29,232 L37,233 C39,222 42,208 45,195 C47,186 48,178 47,172 C44,169 39,169 36,172 Z',
  obliques: 'M69,134 C75,139 81,141 86,143 C85,158 85,176 86,192 C87,200 87,206 86,212 C80,210 74,206 71,202 C72,192 72,182 70,172 C69,158 68,146 69,134 Z',
  'hip-flexors': 'M84,214 C87,222 89,230 91,238 C88,241 84,240 81,237 C78,231 76,224 76,217 C79,215 81,214 84,214 Z',
  abductors: 'M66,212 C70,215 73,219 74,224 C72,234 69,244 64,254 C61,246 60,236 61,226 C62,220 64,215 66,212 Z',
  adductors: 'M94,250 C97,252 99,254 99,258 C97,272 93,288 88,304 C86,296 86,288 87,280 C88,270 90,260 94,250 Z',
  quads: 'M77,238 C81,245 85,250 90,256 C86,268 83,282 82,296 C81,304 81,310 80,315 C77,318 72,318 68,314 C63,301 60,286 60,271 C60,263 62,256 66,251 C70,247 74,243 77,238 Z',
  tibialis: 'M69,334 C71,332 74,332 76,335 C77,350 77,370 76,392 C74,394 72,394 71,392 C69,372 67,352 69,334 Z',
  calves: 'M80,332 C85,336 88,346 88,357 C88,369 86,380 83,390 C81,384 80,370 80,357 C80,348 79,340 80,332 Z M66,336 C63,346 63,358 65,370 C66,363 67,350 67,340 Z',
}
const FRONT_CENTER_HALF = {
  neck: 'M100,63 L92,62 C92,68 92,72 91,77 C94,78 97,79 100,79 Z',
  abs:
    'M99,140 L99,155 C94,156 90,156 88,155 C87,150 87,145 88,141 C91,139 95,139 99,140 Z ' +
    'M99,159 L99,174 C94,175 90,175 88,174 C87,169 87,164 88,160 C91,158 95,158 99,159 Z ' +
    'M99,178 L99,194 C94,195 90,195 89,194 C88,189 88,183 89,179 C92,177 95,177 99,178 Z ' +
    'M99,198 L99,236 C96,234 93,228 91,220 C90,212 89,205 89,199 C92,197 95,197 99,198 Z',
}

const BACK_LEFT_HALF = {
  traps: 'M99,72 L94,70 C92,74 89,77 83,80 C75,84 65,86 59,88 C66,92 73,97 78,101 C82,118 88,142 99,170 Z',
  'rear-delts': 'M56,91 C48,93 44,100 44,108 C44,118 46,127 49,136 C54,128 59,117 62,108 C63,101 63,96 61,93 C60,91 58,91 56,91 Z',
  rhomboids: 'M76,104 C70,106 66,110 64,116 C66,125 72,131 79,135 C81,130 83,125 83,120 C81,114 79,108 76,104 Z',
  lats: 'M64,124 C70,134 76,139 83,143 C87,152 92,163 96,174 C94,184 90,193 87,201 C81,201 75,199 71,197 C72,185 71,171 69,158 C67,147 66,135 64,124 Z',
  triceps: 'M50,139 C44,145 39,152 38,160 C37,165 40,168 44,168 C50,166 54,158 56,150 C58,143 59,137 59,131 C56,133 53,135 50,139 Z',
  forearms: FRONT_LEFT_HALF.forearms,
  glutes: 'M99,220 C99,234 98,246 96,256 C88,262 77,262 69,257 C64,249 63,237 66,228 C72,219 82,216 90,216 C94,216 97,217 99,220 Z',
  abductors: 'M64,208 C71,205 80,204 88,207 C80,211 72,217 66,225 C63,220 63,213 64,208 Z',
  adductors: 'M95,262 C97,272 96,284 92,298 C90,292 90,282 91,272 C92,268 93,264 95,262 Z',
  hamstrings: 'M67,262 C75,267 82,268 88,268 C88,283 88,297 86,312 C82,318 76,320 70,316 C64,304 61,290 61,277 C61,270 63,265 67,262 Z',
  calves: 'M68,332 C64,342 63,354 66,368 C70,378 74,384 77,386 C80,384 84,378 86,368 C89,354 88,342 84,332 C80,328 72,328 68,332 Z',
}
const BACK_CENTER_HALF = {
  neck: 'M100,60 L90,60 C90,64 90,68 91,71 C94,70 97,69 100,69 Z',
  'lower-back': 'M99,176 L99,214 C96,214 93,212 91,209 C92,201 94,192 96,184 C97,180 98,177 99,176 Z',
}

// ---------------------------------------------------------------------------------------------
// Decorative contour lines (anatomical detail, non-interactive)
// ---------------------------------------------------------------------------------------------
const FRONT_CONTOURS_HALF = [
  'M66,90 C76,87 88,86 98,88',
  'M68,138 L74,141',
  'M69,146 L75,148',
  'M70,154 L75,155',
  'M74,253 C76,272 76,292 76,309',
  'M82,296 C86,302 85,311 80,316',
  'M69,318 C72,313 78,313 81,318',
  'M70,322 C72,329 78,329 80,322',
  'M73,338 C74,360 74,380 74,396',
  'M44,168 C40,172 38,172 36,171',
]
const FRONT_CONTOURS_CENTER = ['M100,90 L100,136', 'M100,139 L100,238']

const BACK_CONTOURS_HALF = [
  'M70,104 C66,112 66,122 72,132',
  'M76,270 C76,290 76,305 76,315',
  'M76,334 C76,350 76,366 77,384',
  'M70,258 C78,264 88,264 97,258',
  'M76,388 C77,396 77,402 78,408',
  'M43,168 C41,172 40,174 38,175',
]
const BACK_CONTOURS_CENTER = ['M100,72 L100,242']

function buildView(view, leftHalf, centerHalf, authoredSide) {
  const otherSide = authoredSide === 'left' ? 'right' : 'left'
  const shapes = []
  Object.entries(centerHalf).forEach(([key, d]) => shapes.push({ id: `${view}-${key}`, key, side: 'center', d: both(d) }))
  Object.entries(leftHalf).forEach(([key, d]) => {
    shapes.push({ id: `${view}-${key}-${authoredSide}`, key, side: authoredSide, d })
    shapes.push({ id: `${view}-${key}-${otherSide}`, key, side: otherSide, d: mirrorPath(d) })
  })
  return shapes
}

/** Muscle shapes per view: `[{ id (= svg_id), key, side, d }]`. */
export const MUSCLE_SHAPES = {
  front: buildView('front', FRONT_LEFT_HALF, FRONT_CENTER_HALF, 'right'),
  back: buildView('back', BACK_LEFT_HALF, BACK_CENTER_HALF, 'left'),
}

export const CONTOURS = {
  front: [...FRONT_CONTOURS_HALF, ...FRONT_CONTOURS_HALF.map(mirrorPath), ...FRONT_CONTOURS_CENTER],
  back: [...BACK_CONTOURS_HALF, ...BACK_CONTOURS_HALF.map(mirrorPath), ...BACK_CONTOURS_CENTER],
}

/** Every shape id the SVG renderer can draw, per view (used by the admin svg_id picker). */
export const KNOWN_SVG_IDS = {
  front: MUSCLE_SHAPES.front.map((s) => s.id).sort(),
  back: MUSCLE_SHAPES.back.map((s) => s.id).sort(),
}

export const BODY_VIEWS = ['front', 'back']
