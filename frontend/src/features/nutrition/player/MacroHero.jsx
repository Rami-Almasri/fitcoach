import { Box, LinearProgress, Stack, Typography, alpha, useTheme } from '@mui/material'
import { useTranslation } from 'react-i18next'
import RingProgress from '../../../components/display/RingProgress'
import SectionCard from '../../../components/display/SectionCard'
import useFormat from '../../../hooks/useFormat'
import { round1, useMacroColors } from '../lib'

export function MacroBar({ label, value, target, color }) {
  const { t } = useTranslation()
  const { formatNumber } = useFormat()
  const pct = target ? Math.min(100, (value / target) * 100) : 0
  const over = target && value > target
  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="baseline" sx={{ mb: 0.5 }}>
        <Typography variant="body2" sx={{ fontWeight: 700 }}>{label}</Typography>
        <Typography variant="body2" className="fc-num" color="text.secondary">
          <Box component="span" sx={{ color: 'text.primary', fontWeight: 700 }}>{formatNumber(round1(value))}</Box>
          {target ? ` / ${formatNumber(round1(target))} g` : ' g'}
        </Typography>
      </Stack>
      <LinearProgress
        variant="determinate" value={pct} aria-label={label}
        sx={{ height: 8, borderRadius: 4, bgcolor: alpha(color, 0.14), '& .MuiLinearProgress-bar': { borderRadius: 4, bgcolor: over ? 'warning.main' : color, transition: 'transform .6s cubic-bezier(.2,.8,.2,1)' } }}
      />
      {target > 0 && <Typography variant="caption" color={over ? 'warning.main' : 'text.secondary'}>{over ? t('nutrition.over', { value: formatNumber(round1(value - target)) }) : t('nutrition.left', { value: formatNumber(round1(target - value)) })}</Typography>}
    </Box>
  )
}

/** Calorie ring + macro progress bars. */
export default function MacroHero({ data }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const { formatNumber } = useFormat()
  const c = useMacroColors()
  const tg = data.targets
  const consumed = data.consumed?.calories || 0
  const target = tg?.calories || 0
  const remaining = target ? target - consumed : null
  const over = remaining !== null && remaining < 0
  return (
    <SectionCard variant="hero" padding={{ xs: 2.5, md: 3.5 }}>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={{ xs: 3, md: 5 }} alignItems="center">
        <RingProgress
          value={Math.min(consumed, target || consumed || 1)} max={target || 1} size={208} thickness={16} color={over ? theme.palette.warning.main : c.calories}
          aria-label={t('nutrition.calories')}
          label={<Typography component="span" className="fc-num" sx={{ fontSize: 40, fontWeight: 800, lineHeight: 1 }}>{formatNumber(Math.round(consumed))}</Typography>}
          caption={target ? t('nutrition.ofTarget', { target: formatNumber(target) }) : t('nutrition.kcal')}
        />
        <Stack spacing={2.25} sx={{ flex: 1, width: '100%' }}>
          <Box>
            {target ? (
              <>
                <Typography className="fc-num" sx={{ fontSize: 28, fontWeight: 800, color: over ? 'warning.main' : 'text.primary' }}>
                  {formatNumber(Math.abs(Math.round(remaining)))} <Typography component="span" color="text.secondary" sx={{ fontSize: 16, fontWeight: 500 }}>{over ? t('nutrition.kcalOver') : t('nutrition.kcalRemaining')}</Typography>
                </Typography>
              </>
            ) : (
              <Typography color="text.secondary">{t('nutrition.noTarget')}</Typography>
            )}
          </Box>
          <MacroBar label={t('nutrition.macro.protein')} value={data.consumed?.protein_g || 0} target={tg?.protein_g} color={c.protein} />
          <MacroBar label={t('nutrition.macro.carbs')} value={data.consumed?.carbs_g || 0} target={tg?.carbs_g} color={c.carbs} />
          <MacroBar label={t('nutrition.macro.fat')} value={data.consumed?.fat_g || 0} target={tg?.fat_g} color={c.fat} />
        </Stack>
      </Stack>
    </SectionCard>
  )
}
