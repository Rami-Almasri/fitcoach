import { Box, Button, Chip, Stack, Typography, alpha } from '@mui/material'
import UndoRoundedIcon from '@mui/icons-material/UndoRounded'
import LocalDrinkRoundedIcon from '@mui/icons-material/LocalDrinkRounded'
import WaterDropRoundedIcon from '@mui/icons-material/WaterDropRounded'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../../app/ToastProvider'
import SectionCard from '../../../components/display/SectionCard'
import useFormat from '../../../hooks/useFormat'
import { playerNutritionApi } from '../api'
import { useMacroColors, useWaterUnit } from '../lib'

function WaterOrb({ percent, color, label }) {
  const p = Math.max(0, Math.min(100, percent || 0))
  return (
    <Box
      role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p)} aria-label={label}
      sx={{
        position: 'relative', width: 132, height: 132, borderRadius: '50%', overflow: 'hidden', flexShrink: 0, border: '3px solid', borderColor: alpha(color, 0.5), bgcolor: alpha(color, 0.08),
        '@keyframes fcWave': { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } },
        '@media (prefers-reduced-motion: reduce)': { '& .wave': { animation: 'none !important' } },
      }}
    >
      <Box sx={{ position: 'absolute', insetInline: 0, bottom: 0, height: `${p}%`, transition: 'height .8s cubic-bezier(.2,.8,.2,1)', bgcolor: alpha(color, 0.55) }}>
        {p > 0 && p < 100 && (
          <Box className="wave" sx={{ position: 'absolute', top: -10, left: 0, width: '200%', height: 12, animation: 'fcWave 3.2s linear infinite', direction: 'ltr' }}>
            <svg viewBox="0 0 200 12" preserveAspectRatio="none" width="100%" height="12">
              <path d="M0 6 Q 25 0 50 6 T 100 6 T 150 6 T 200 6 V12 H0Z" fill={alpha(color, 0.55)} />
            </svg>
          </Box>
        )}
      </Box>
      <Stack alignItems="center" justifyContent="center" sx={{ position: 'absolute', inset: 0 }}>
        <WaterDropRoundedIcon sx={{ color, fontSize: 22 }} />
        <Typography className="fc-num" sx={{ fontWeight: 800, fontSize: 24, lineHeight: 1.1 }}>{Math.round(p)}%</Typography>
      </Stack>
    </Box>
  )
}

/** Water progress + quick-add buttons (display unit follows the gym units) + undo. */
export default function WaterTracker({ water, date }) {
  const { t } = useTranslation()
  const toast = useToast()
  const qc = useQueryClient()
  const { formatNumber } = useFormat()
  const wu = useWaterUnit()
  const color = useMacroColors().water
  const refresh = () => qc.invalidateQueries({ queryKey: ['nutrition', 'today'] })
  const add = useMutation({ mutationFn: (ml) => playerNutritionApi.addWater({ amount_ml: ml, log_date: date }), onSuccess: refresh, onError: (e) => toast.error(e) })
  const undo = useMutation({ mutationFn: (id) => playerNutritionApi.removeWater(id), onSuccess: refresh, onError: (e) => toast.error(e) })
  const logs = water?.logs || []
  const last = logs[logs.length - 1]
  const icons = [LocalDrinkRoundedIcon, LocalDrinkRoundedIcon, WaterDropRoundedIcon]
  return (
    <SectionCard title={t('nutrition.water.title')} icon={<WaterDropRoundedIcon fontSize="small" />}>
      <Stack direction="row" spacing={2.5} alignItems="center">
        <WaterOrb percent={water?.percent} color={color} label={t('nutrition.water.title')} />
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography className="fc-num" sx={{ fontSize: 26, fontWeight: 800 }}>
            {formatNumber(wu.toDisplay(water?.consumed_ml || 0))}
            <Typography component="span" color="text.secondary" sx={{ fontSize: 14, fontWeight: 500 }}> / {formatNumber(wu.toDisplay(water?.target_ml || 0))} {wu.unit}</Typography>
          </Typography>
          <Typography variant="body2" color="text.secondary">{t('nutrition.water.remaining', { value: formatNumber(wu.toDisplay(Math.max(0, water?.remaining_ml || 0))), unit: wu.unit })}</Typography>
        </Box>
      </Stack>
      <Stack direction="row" spacing={1} sx={{ mt: 2 }} flexWrap="wrap" useFlexGap>
        {wu.quick.map((v, i) => {
          const Icon = icons[i]
          return (
            <Button key={v} variant="outlined" color="inherit" size="small" startIcon={<Icon fontSize="small" sx={{ color }} />} disabled={add.isPending} onClick={() => add.mutate(wu.toMl(v))} sx={{ borderRadius: 5, flex: '1 1 0', minWidth: 90 }}>
              +{formatNumber(v)} {wu.unit}
            </Button>
          )
        })}
        <Chip icon={<UndoRoundedIcon />} label={t('nutrition.water.undo')} disabled={!last || undo.isPending} onClick={() => last && undo.mutate(last.id)} clickable sx={{ height: 32 }} />
      </Stack>
    </SectionCard>
  )
}
