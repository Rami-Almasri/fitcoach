import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Box, Button, IconButton, Stack, ToggleButton, ToggleButtonGroup, Tooltip, Typography, alpha, useTheme } from '@mui/material'
import ThreeSixtyRoundedIcon from '@mui/icons-material/ThreeSixtyRounded'
import ReplayRoundedIcon from '@mui/icons-material/ReplayRounded'
import { useQueries } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useBootstrap } from '../../../app/BootstrapProvider'
import { libraryApi } from '../lib/api'
import SvgBodyRenderer from './SvgBodyRenderer'
import { BODY_VIEWS, MUSCLE_SHAPES, VIEWBOX } from './bodyGeometry'
import { DEFAULT_HEAT_SCALE, heatColor, heatGradient } from './heat'
import '../i18n'

const warned = new Set()
const SIZE_PRESETS = { xs: 220, sm: 320, md: 440, lg: 560, xl: 680 }

/** Fetches the body map regions for both views (DB-driven) unless `regions` are supplied. */
export function useBodyMapRegions({ isPublic = false, enabled = true } = {}) {
  const { gymSlug } = useBootstrap()
  const { i18n } = useTranslation()
  const lang = i18n.resolvedLanguage || i18n.language
  const api = useMemo(() => libraryApi({ isPublic, gym: isPublic ? gymSlug : null }), [isPublic, gymSlug])
  const results = useQueries({
    queries: BODY_VIEWS.map((view) => ({
      queryKey: ['exlib', isPublic ? `public:${gymSlug || ''}` : 'auth', lang, 'body-map', view],
      queryFn: ({ signal }) => api.bodyMap(view, { signal }),
      staleTime: 5 * 60 * 1000,
      enabled,
    })),
  })
  const regions = useMemo(() => results.flatMap((r) => r.data?.regions || []), [results])
  return {
    regions,
    isLoading: results.some((r) => r.isLoading),
    error: results.find((r) => r.error)?.error || null,
    refetch: () => results.forEach((r) => r.refetch()),
  }
}

/**
 * Interactive anatomical body map (front / back). DB-driven: shapes bind to API regions by `svg_id`; shapes without a
 * region render inactive. The drawing is delegated to a renderer implementing the BodyMapRenderer contract
 * (see SvgBodyRenderer.jsx) so a 3D renderer can be dropped in later via `renderer`.
 *
 * @param {object} props
 * @param {'front'|'back'} [props.view]                 Controlled view.
 * @param {(view) => void} [props.onViewChange]
 * @param {'front'|'back'} [props.defaultView='front']  Uncontrolled initial view.
 * @param {number[]} [props.selected]                   Selected region ids.
 * @param {(ids: number[], region: object) => void} [props.onSelect]
 * @param {boolean} [props.multiple=false]              Multi-select (toggle) instead of single select.
 * @param {{ primary?: number[], secondary?: number[] }} [props.highlight]  Muscle ids, matched through region.muscle_ids.
 * @param {Record<string|number, number>} [props.intensity]  Heat map values 0..1 keyed by muscle id (or region id with intensityKey="region").
 * @param {'muscle'|'region'} [props.intensityKey='muscle']
 * @param {string[]} [props.intensityScale]             Heat colours low → high.
 * @param {'interactive'|'display'} [props.mode='interactive']
 * @param {number|'xs'|'sm'|'md'|'lg'|'xl'} [props.size]  Height in px (or preset). Omit for fluid width.
 * @param {boolean} [props.public]                      Use the public endpoints (tenant = bootstrap gym slug).
 * @param {object[]} [props.regions]                    Pre-loaded regions (skips fetching; e.g. admin preview).
 * @param {boolean} [props.showToggle=true]
 * @param {boolean} [props.autoView=true]               Uncontrolled: pick the view with more highlighted primary muscles.
 * @param {boolean|{low: string, high: string}} [props.legend]  Show the heat legend.
 * @param {string} [props.highlightColor]               Defaults to the brand primary colour.
 * @param {(region) => React.ReactNode} [props.tooltipExtra]
 * @param {React.ComponentType} [props.renderer=SvgBodyRenderer]
 */
export default function BodyMap({
  view: viewProp,
  onViewChange,
  defaultView = 'front',
  selected = [],
  onSelect,
  multiple = false,
  highlight,
  intensity,
  intensityKey = 'muscle',
  intensityScale = DEFAULT_HEAT_SCALE,
  mode = 'interactive',
  size,
  public: isPublic = false,
  regions: regionsProp,
  showToggle = true,
  autoView = true,
  legend = false,
  highlightColor,
  tooltipExtra,
  renderer: Renderer = SvgBodyRenderer,
  sx,
}) {
  const theme = useTheme()
  const { t } = useTranslation()
  const fetched = useBodyMapRegions({ isPublic, enabled: !regionsProp })
  const regions = regionsProp || fetched.regions
  const loading = !regionsProp && fetched.isLoading
  const error = !regionsProp && fetched.error

  const [innerView, setInnerView] = useState(defaultView)
  const [userPicked, setUserPicked] = useState(false)
  const view = viewProp || innerView
  const setView = useCallback(
    (v) => {
      if (!v) return
      setUserPicked(true)
      if (!viewProp) setInnerView(v)
      onViewChange?.(v)
    },
    [viewProp, onViewChange],
  )

  const interactive = mode === 'interactive'
  const brand = highlightColor || theme.fc.brand.primary
  const dark = theme.palette.mode === 'dark'
  const base = dark ? '#2A313C' : '#C9D0DA'
  const baseInactive = dark ? '#222831' : '#D5DBE3'

  const bySvg = useMemo(() => {
    const map = {}
    regions.forEach((r) => {
      if (r?.svg_id) map[r.svg_id] = r
    })
    return map
  }, [regions])

  // Warn (dev only, once) about API regions that have no drawable shape.
  useEffect(() => {
    if (!import.meta.env.DEV) return
    const known = new Set([...MUSCLE_SHAPES.front, ...MUSCLE_SHAPES.back].map((s) => s.id))
    regions.forEach((r) => {
      if (r?.svg_id && (r.view === 'front' || r.view === 'back') && !known.has(r.svg_id) && !warned.has(r.svg_id)) {
        warned.add(r.svg_id)
        console.warn(`[BodyMap] region "${r.svg_id}" has no matching SVG shape`)
      }
    })
  }, [regions])

  const primarySet = useMemo(() => new Set((highlight?.primary || []).map(Number)), [highlight])
  const secondarySet = useMemo(() => new Set((highlight?.secondary || []).map(Number)), [highlight])

  // Auto view: when highlighting, face the side with more primary hits (until the user flips).
  useEffect(() => {
    if (viewProp || userPicked || !autoView || !primarySet.size || !regions.length) return
    const score = (v) =>
      regions.filter((r) => r.view === v).reduce((n, r) => n + ((r.muscle_ids || []).some((id) => primarySet.has(id)) ? 2 : (r.muscle_ids || []).some((id) => secondarySet.has(id)) ? 1 : 0), 0)
    const best = score('back') > score('front') ? 'back' : 'front'
    setInnerView(best)
  }, [viewProp, userPicked, autoView, primarySet, secondarySet, regions])

  const [hover, setHover] = useState(null) // { svgId, x, y }
  const containerRef = useRef(null)
  const selectedSet = useMemo(() => new Set((selected || []).map(Number)), [selected])

  const intensityOf = useCallback(
    (region) => {
      if (!intensity) return null
      if (intensityKey === 'region') return intensity[region.id] ?? null
      let max = null
      ;(region.muscle_ids || []).forEach((id) => {
        const v = intensity[id]
        if (v !== undefined && v !== null && (max === null || v > max)) max = v
      })
      return max
    },
    [intensity, intensityKey],
  )

  const label = useCallback((r) => `${r.name}${typeof r.exercise_count === 'number' ? ` · ${t('exercises.bodyMap.exerciseCount', { count: r.exercise_count })}` : ''}`, [t])

  const shapeStates = useCallback(
    (v) => {
      const out = {}
      MUSCLE_SHAPES[v].forEach((shape) => {
        const region = bySvg[shape.id]
        if (!region) {
          out[shape.id] = { region: null, fill: baseInactive, glow: null }
          return
        }
        const color = region.muscles?.[0]?.color || brand
        const isSel = selectedSet.has(Number(region.id))
        const isHover = hover?.svgId === shape.id
        const ids = region.muscle_ids || []
        const isPrimary = ids.some((id) => primarySet.has(id))
        const isSecondary = !isPrimary && ids.some((id) => secondarySet.has(id))
        const heat = intensityOf(region)
        let fill = base
        let glow = null
        if (heat !== null && heat !== undefined && heat > 0) fill = heatColor(heat, intensityScale)
        if (isSecondary) fill = alpha(brand, 0.38)
        if (isPrimary) fill = brand
        if (isHover) {
          fill = isSel || isPrimary ? fill : alpha(color, 0.78)
          glow = color
        }
        if (isSel) {
          fill = color
          glow = color
        }
        out[shape.id] = { region, fill, glow, selected: isSel, pulse: isSel, focusable: interactive, label: label(region) }
      })
      return out
    },
    [bySvg, base, baseInactive, brand, selectedSet, hover, primarySet, secondarySet, intensityOf, intensityScale, interactive, label],
  )

  const frontStates = useMemo(() => shapeStates('front'), [shapeStates])
  const backStates = useMemo(() => shapeStates('back'), [shapeStates])

  const place = (svgId, clientX, clientY) => {
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect) return
    setHover({ svgId, x: clientX - rect.left, y: clientY - rect.top, w: rect.width })
  }
  const handlers = {
    onShapeEnter: (id, e) => e.pointerType === 'mouse' && place(id, e.clientX, e.clientY),
    onShapeMove: (id, e) => e.pointerType === 'mouse' && place(id, e.clientX, e.clientY),
    onShapeLeave: () => setHover(null),
    onShapeFocus: (id, el) => {
      const r = el.getBoundingClientRect()
      place(id, r.left + r.width / 2, r.top + r.height / 2)
    },
    onShapeBlur: () => setHover(null),
    onShapeActivate: (id, e) => {
      const region = bySvg[id]
      if (!region || !interactive) return
      const rid = Number(region.id)
      const next = multiple ? (selectedSet.has(rid) ? [...selectedSet].filter((x) => x !== rid) : [...selectedSet, rid]) : selectedSet.has(rid) && selectedSet.size === 1 ? [] : [rid]
      onSelect?.(next, region)
      if (e?.nativeEvent?.pointerType === 'touch' || e?.pointerType === 'touch') {
        place(id, e.clientX, e.clientY)
        window.setTimeout(() => setHover((h) => (h?.svgId === id ? null : h)), 1600)
      }
    },
  }

  const height = typeof size === 'string' ? SIZE_PRESETS[size] : size
  const hoverRegion = hover ? bySvg[hover.svgId] : null

  return (
    <Box
      sx={{
        position: 'relative',
        width: height ? 'auto' : '100%',
        '@keyframes fcBodyPulse': { '0%,100%': { opacity: 1 }, '50%': { opacity: 0.7 } },
        ...sx,
      }}
    >
      {showToggle && (
        <Stack direction="row" alignItems="center" justifyContent="center" spacing={1} sx={{ mb: 1.5 }}>
          <ToggleButtonGroup
            size="small"
            exclusive
            value={view}
            onChange={(_, v) => setView(v)}
            aria-label={t('exercises.bodyMap.view')}
            sx={{
              p: 0.5,
              borderRadius: 999,
              bgcolor: theme.fc.surface.sunken,
              border: `1px solid ${theme.fc.border}`,
              '& .MuiToggleButton-root': { border: 0, borderRadius: '999px !important', px: 2, py: 0.5, fontSize: '0.8125rem' },
              '& .Mui-selected': { bgcolor: `${alpha(brand, 0.16)} !important`, color: dark ? brand : 'text.primary' },
            }}
          >
            <ToggleButton value="front">{t('exercises.bodyMap.front')}</ToggleButton>
            <ToggleButton value="back">{t('exercises.bodyMap.back')}</ToggleButton>
          </ToggleButtonGroup>
          <Tooltip title={t('exercises.bodyMap.flip')}>
            <IconButton size="small" onClick={() => setView(view === 'front' ? 'back' : 'front')} aria-label={t('exercises.bodyMap.flip')} sx={{ border: `1px solid ${theme.fc.border}` }}>
              <ThreeSixtyRoundedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      )}

      <Box
        ref={containerRef}
        sx={{
          position: 'relative',
          mx: 'auto',
          aspectRatio: `${VIEWBOX.width} / ${VIEWBOX.height}`,
          height: height || 'auto',
          width: height ? 'auto' : '100%',
          maxHeight: height ? undefined : '72vh',
          perspective: 900,
          touchAction: 'manipulation',
        }}
      >
        {[
          ['front', frontStates],
          ['back', backStates],
        ].map(([v, states]) => {
          const active = v === view
          return (
            <Box
              key={v}
              sx={{
                position: 'absolute',
                inset: 0,
                opacity: active ? 1 : 0,
                transform: active ? 'rotateY(0deg) scale(1)' : `rotateY(${v === 'front' ? -70 : 70}deg) scale(0.94)`,
                transition: `opacity .45s ${theme.fc.ease}, transform .55s ${theme.fc.ease}, visibility .55s`,
                visibility: active ? 'visible' : 'hidden',
                pointerEvents: active ? 'auto' : 'none',
              }}
            >
              <Renderer view={v} shapes={states} loading={loading} hidden={!active} title={`${t('exercises.bodyMap.title')} · ${t(`exercises.bodyMap.${v}`)}`} {...handlers} />
            </Box>
          )
        })}

        {hoverRegion && (
          <Box
            role="tooltip"
            // Physical coordinates as inline style so the RTL stylis plugin does not flip them.
            style={{ left: Math.min(Math.max(hover.x, 70), Math.max(hover.w - 70, 70)), top: hover.y, transform: 'translate(-50%, calc(-100% - 14px))' }}
            sx={{
              position: 'absolute',
              pointerEvents: 'none',
              zIndex: 3,
              px: 1.25,
              py: 0.75,
              borderRadius: 2,
              whiteSpace: 'nowrap',
              bgcolor: dark ? alpha('#0A0C0F', 0.92) : alpha('#FFFFFF', 0.96),
              border: `1px solid ${theme.fc.borderStrong}`,
              boxShadow: `0 10px 30px -10px ${alpha('#000', 0.5)}`,
              backdropFilter: 'blur(8px)',
              animation: `fcFadeUp .15s ${theme.fc.ease} both`,
            }}
          >
            <Stack direction="row" spacing={1} alignItems="center">
              <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: hoverRegion.muscles?.[0]?.color || brand, boxShadow: `0 0 0 3px ${alpha(hoverRegion.muscles?.[0]?.color || brand, 0.25)}` }} />
              <Typography variant="subtitle2">{hoverRegion.name}</Typography>
            </Stack>
            {typeof hoverRegion.exercise_count === 'number' && (
              <Typography variant="caption" color="text.secondary" component="div" sx={{ mt: 0.25 }}>
                {t('exercises.bodyMap.exerciseCount', { count: hoverRegion.exercise_count })}
              </Typography>
            )}
            {tooltipExtra?.(hoverRegion)}
          </Box>
        )}

        {error && (
          <Stack alignItems="center" justifyContent="center" spacing={1} sx={{ position: 'absolute', inset: 0, textAlign: 'center', px: 2 }}>
            <Typography variant="body2" color="text.secondary">
              {t('exercises.bodyMap.loadFailed')}
            </Typography>
            <Button size="small" variant="outlined" color="inherit" startIcon={<ReplayRoundedIcon />} onClick={fetched.refetch}>
              {t('common.retry')}
            </Button>
          </Stack>
        )}
      </Box>

      {legend && (
        <Box sx={{ mt: 1.5, maxWidth: 260, mx: 'auto' }} aria-hidden>
          <Box sx={{ height: 6, borderRadius: 3, background: heatGradient(intensityScale) }} />
          <Stack direction="row" justifyContent="space-between" sx={{ mt: 0.5 }}>
            <Typography variant="caption" color="text.secondary">
              {legend.low || t('exercises.bodyMap.low')}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {legend.high || t('exercises.bodyMap.high')}
            </Typography>
          </Stack>
        </Box>
      )}
    </Box>
  )
}
