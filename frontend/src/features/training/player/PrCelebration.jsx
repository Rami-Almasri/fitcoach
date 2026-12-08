import { Box, Stack, Typography, alpha, keyframes, useTheme } from '@mui/material'
import { useTranslation } from 'react-i18next'
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded'
import { useWeightUnit } from '../units'

const pop = keyframes`
  0% { transform: scale(0.6) translateY(12px); opacity: 0; }
  60% { transform: scale(1.04) translateY(0); opacity: 1; }
  100% { transform: scale(1); opacity: 1; }
`
const fall = keyframes`
  0% { transform: translateY(-20px) rotate(0deg); opacity: 0; }
  10% { opacity: 1; }
  100% { transform: translateY(260px) rotate(540deg); opacity: 0; }
`

/** Formats a PR value according to its type. */
export function usePrValue() {
  const w = useWeightUnit()
  return (pr) => {
    if (!pr) return ''
    switch (pr.type) {
      case 'max_weight':
      case 'estimated_1rm':
        return w.fmt(pr.value)
      case 'max_volume':
        return w.fmtVolume(pr.value)
      case 'max_distance':
        return w.fmtDistance(pr.value)
      case 'max_duration': {
        const s = Math.round(pr.value)
        return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
      }
      default:
        return `${pr.value} ${pr.unit || ''}`.trim()
    }
  }
}

/** Animated celebration for newly set personal records (respects reduced motion). */
export default function PrCelebration({ records = [] }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const fmt = usePrValue()
  if (!records.length) return null
  const gold = '#FFC93C'
  const confetti = [theme.palette.primary.main, theme.palette.secondary.main, gold, theme.palette.success.main]

  return (
    <Box sx={{ position: 'relative', overflow: 'hidden', borderRadius: 4, p: { xs: 2.5, md: 3 }, border: `1px solid ${alpha(gold, 0.4)}`, background: `radial-gradient(100% 120% at 50% 0%, ${alpha(gold, 0.22)}, transparent 60%)` }}>
      <Box aria-hidden sx={{ position: 'absolute', inset: 0, pointerEvents: 'none', '@media (prefers-reduced-motion: reduce)': { display: 'none' } }}>
        {Array.from({ length: 24 }).map((_, i) => (
          <Box
            key={i}
            sx={{
              position: 'absolute',
              top: 0,
              left: `${(i * 37) % 100}%`,
              width: 7,
              height: 12,
              borderRadius: 1,
              bgcolor: confetti[i % confetti.length],
              animation: `${fall} ${1.8 + (i % 5) * 0.35}s ease-in ${(i % 7) * 0.12}s both`,
            }}
          />
        ))}
      </Box>
      <Stack spacing={2} alignItems="center" sx={{ position: 'relative', textAlign: 'center' }}>
        <Box sx={{ width: 72, height: 72, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: alpha(gold, 0.18), color: gold, animation: `${pop} 0.6s ease-out both`, '@media (prefers-reduced-motion: reduce)': { animation: 'none' } }}>
          <EmojiEventsRoundedIcon sx={{ fontSize: 40 }} />
        </Box>
        <Typography variant="display3">{records.length > 1 ? t('training.pr.newPrs') : t('training.pr.newPr')}</Typography>
        <Stack spacing={1} sx={{ width: '100%', maxWidth: 460 }}>
          {records.map((pr, i) => (
            <Stack
              key={pr.id || i}
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              spacing={2}
              sx={{ p: 1.5, borderRadius: 3, bgcolor: alpha(theme.palette.background.paper, 0.7), border: `1px solid ${theme.palette.divider}`, animation: `${pop} 0.5s ease-out ${0.15 + i * 0.1}s both`, '@media (prefers-reduced-motion: reduce)': { animation: 'none' } }}
            >
              <Box sx={{ textAlign: 'start', minWidth: 0 }}>
                <Typography fontWeight={700} noWrap>{pr.exercise?.name}</Typography>
                <Typography variant="caption" color="text.secondary">{t(`training.pr.${pr.type}`, { defaultValue: pr.type })}</Typography>
              </Box>
              <Box sx={{ textAlign: 'end', flexShrink: 0 }}>
                <Typography variant="stat" dir="ltr" sx={{ fontSize: '1.4rem', color: gold }}>{fmt(pr)}</Typography>
                {pr.improvement ? (
                  <Typography variant="caption" color="success.main" display="block" dir="ltr">
                    {t('training.pr.improvement', { value: fmt({ ...pr, value: pr.improvement }) })}
                  </Typography>
                ) : null}
              </Box>
            </Stack>
          ))}
        </Stack>
      </Stack>
    </Box>
  )
}
