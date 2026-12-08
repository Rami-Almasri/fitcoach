import { useCallback, useRef, useState } from 'react'
import { Box, Typography, alpha } from '@mui/material'
import UnfoldMoreRoundedIcon from '@mui/icons-material/UnfoldMoreRounded'
import { useTranslation } from 'react-i18next'

/**
 * Interactive before/after slider. The "after" image is clipped over the "before"; drag the handle,
 * click anywhere, or use the arrow keys. Layout is forced LTR so the clip maths stays simple (dir attr, not CSS direction).
 */
export default function BeforeAfterSlider({ before, after, ratio = '3 / 4' }) {
  const { t } = useTranslation()
  const ref = useRef(null)
  const [pos, setPos] = useState(50)
  const dragging = useRef(false)

  const move = useCallback((clientX) => {
    const r = ref.current?.getBoundingClientRect()
    if (!r || !r.width) return
    setPos(Math.max(0, Math.min(100, ((clientX - r.left) / r.width) * 100)))
  }, [])

  return (
    <Box
      ref={ref}
      dir="ltr"
      onPointerDown={(e) => { dragging.current = true; e.currentTarget.setPointerCapture(e.pointerId); move(e.clientX) }}
      onPointerMove={(e) => dragging.current && move(e.clientX)}
      onPointerUp={() => { dragging.current = false }}
      onPointerCancel={() => { dragging.current = false }}
      sx={{ position: 'relative', width: '100%', aspectRatio: ratio, borderRadius: 4, overflow: 'hidden', bgcolor: 'common.black', touchAction: 'pan-y', userSelect: 'none', cursor: 'ew-resize' }}
    >
      <Box component="img" src={before?.url} alt={t('progress.photos.before')} draggable={false} sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
      <Box sx={{ position: 'absolute', inset: 0, clipPath: `inset(0 0 0 ${pos}%)` }}>
        <Box component="img" src={after?.url} alt={t('progress.photos.after')} draggable={false} sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      </Box>
      <Label side="left">{t('progress.photos.before')}</Label>
      <Label side="right">{t('progress.photos.after')}</Label>
      <Box
        role="slider" tabIndex={0} aria-label={t('progress.photos.sliderLabel')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pos)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') setPos((p) => Math.max(0, p - 3))
          if (e.key === 'ArrowRight') setPos((p) => Math.min(100, p + 3))
        }}
        sx={{ position: 'absolute', top: 0, bottom: 0, left: `${pos}%`, width: 3, ml: '-1.5px', bgcolor: 'common.white', '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main' } }}
      >
        <Box sx={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%) rotate(90deg)', width: 40, height: 40, borderRadius: '50%', bgcolor: 'common.white', color: 'grey.900', display: 'grid', placeItems: 'center', boxShadow: 4 }}>
          <UnfoldMoreRoundedIcon />
        </Box>
      </Box>
    </Box>
  )
}

function Label({ side, children }) {
  return (
    <Typography variant="caption" sx={{ position: 'absolute', top: 12, [side]: 12, px: 1, py: 0.25, borderRadius: 2, fontWeight: 700, color: 'common.white', bgcolor: alpha('#000', 0.55), backdropFilter: 'blur(6px)' }}>
      {children}
    </Typography>
  )
}
