import { Box, Chip, Stack, Typography, alpha } from '@mui/material'
import ScheduleRoundedIcon from '@mui/icons-material/ScheduleRounded'
import { useTranslation } from 'react-i18next'
import SectionCard from '../../../components/display/SectionCard'
import useFormat from '../../../hooks/useFormat'
import { round1, useMacroColors } from '../lib'
import MacroChips from './MacroChips'
import MacroSplit from './MacroSplit'

/** Read-only meal plan: header totals + macro split and a timeline of meals with foods. */
export default function PlanView({ plan, assignment }) {
  const { t } = useTranslation()
  const { formatNumber, formatDate } = useFormat()
  const colors = useMacroColors()
  const totals = plan.totals || {}
  return (
    <Stack spacing={2.5}>
      <SectionCard variant="hero" padding={{ xs: 2.5, md: 3 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} alignItems={{ md: 'center' }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mb: 0.5 }}>
              <Typography variant="h4" component="h2" sx={{ fontWeight: 800 }}>{plan.name}</Typography>
              {plan.goal && <Chip size="small" label={plan.goal} sx={{ textTransform: 'capitalize' }} />}
            </Stack>
            {plan.description && <Typography color="text.secondary" sx={{ mb: 1.5, maxWidth: 560 }}>{plan.description}</Typography>}
            {assignment && (
              <Typography variant="caption" color="text.secondary">
                {t('nutrition.plan.since', { date: formatDate(assignment.start_date) })}{assignment.end_date ? ` · ${t('nutrition.plan.until', { date: formatDate(assignment.end_date) })}` : ''}
              </Typography>
            )}
            <Stack direction="row" spacing={3} sx={{ mt: 2 }} flexWrap="wrap" useFlexGap>
              {[['calories', totals.calories, colors.calories, t('nutrition.kcal')], ['protein', totals.protein_g, colors.protein, 'g'], ['carbs', totals.carbs_g, colors.carbs, 'g'], ['fat', totals.fat_g, colors.fat, 'g']].map(([k, v, color, u]) => (
                <Box key={k}>
                  <Typography className="fc-num" sx={{ fontSize: 26, fontWeight: 800, color }}>{formatNumber(k === 'calories' ? Math.round(v || 0) : round1(v))}<Typography component="span" color="text.secondary" sx={{ fontSize: 13, fontWeight: 500 }}> {u}</Typography></Typography>
                  <Typography variant="caption" color="text.secondary">{k === 'calories' ? t('nutrition.plan.totalPerDay') : t(`nutrition.macro.${k}`)}</Typography>
                </Box>
              ))}
            </Stack>
          </Box>
          <MacroSplit totals={totals} />
        </Stack>
      </SectionCard>

      <Stack spacing={0}>
        {(plan.meals || []).map((meal, i, arr) => (
          <Stack key={meal.id ?? i} direction="row" spacing={2}>
            <Stack alignItems="center" sx={{ width: 56, flexShrink: 0 }}>
              <Typography variant="caption" className="fc-num" sx={{ fontWeight: 700, color: 'primary.main', minHeight: 20 }}>{meal.time_of_day || ''}</Typography>
              <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: 'primary.main', boxShadow: (th) => `0 0 0 4px ${alpha(th.palette.primary.main, 0.2)}` }} />
              {i < arr.length - 1 && <Box sx={{ flex: 1, width: 2, bgcolor: 'divider', mt: 0.5 }} />}
            </Stack>
            <Box sx={{ flex: 1, pb: 2.5, minWidth: 0 }}>
              <SectionCard
                title={meal.name}
                subtitle={meal.notes || undefined}
                icon={<ScheduleRoundedIcon fontSize="small" />}
                action={<Typography className="fc-num" sx={{ fontWeight: 700 }}>{formatNumber(Math.round(meal.totals?.calories || 0))} {t('nutrition.kcal')}</Typography>}
              >
                {(meal.items || []).length === 0 ? (
                  <Typography variant="body2" color="text.secondary">{t('nutrition.plan.noFoods')}</Typography>
                ) : (
                  (meal.items || []).map((it) => (
                    <Stack key={it.id} direction="row" spacing={1} alignItems="center" sx={{ py: 1, '&:not(:last-of-type)': { borderBottom: '1px solid', borderColor: 'divider' } }}>
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography noWrap sx={{ fontWeight: 600 }}>{it.food?.name}</Typography>
                        <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
                          <Typography variant="caption" color="text.secondary" className="fc-num">{formatNumber(it.quantity)} {it.serving_unit?.name || ''}</Typography>
                          <MacroChips item={it} />
                        </Stack>
                        {it.notes && <Typography variant="caption" color="text.secondary" sx={{ fontStyle: 'italic' }}>{it.notes}</Typography>}
                      </Box>
                      <Typography className="fc-num" sx={{ fontWeight: 700 }}>{formatNumber(Math.round(it.calories))}</Typography>
                    </Stack>
                  ))
                )}
                {(meal.items || []).length > 0 && <MacroChips item={meal.totals || {}} sx={{ mt: 1, justifyContent: 'flex-end' }} />}
              </SectionCard>
            </Box>
          </Stack>
        ))}
      </Stack>
    </Stack>
  )
}
