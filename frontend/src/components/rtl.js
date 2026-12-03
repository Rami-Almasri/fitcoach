/**
 * RTL helpers. Emotion's RTL plugin already flips physical CSS (margin-left ↔ right), but
 * icons that point in a direction (arrows, chevrons) must be mirrored explicitly.
 *
 * @example <ChevronRightIcon sx={flipInRtl} />
 */
export const flipInRtl = { '[dir="rtl"] &': { transform: 'scaleX(-1)' } }
