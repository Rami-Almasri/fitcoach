import { Box, Chip, Stack, Typography, alpha, useTheme } from '@mui/material'
import CheckRoundedIcon from '@mui/icons-material/CheckRounded'
import { useTranslation } from 'react-i18next'
import useFormat from '../../../hooks/useFormat'
import { intervalLabel, moduleLabel } from '../constants'

/** Formats a plan price without trailing ".00" for whole amounts. */
export function usePlanPrice() {
  const { formatCurrency } = useFormat()
  return (amount, currency) => formatCurrency(amount, currency, Number(amount) % 1 === 0 ? { minimumFractionDigits: 0, maximumFractionDigits: 0 } : undefined)
}

/**
 * Pricing-page style plan card.
 *
 * @param {object} props
 * @param {object} props.plan                 MembershipPlan resource (or editor preview values).
 * @param {boolean} [props.highlighted]       Brand glow + ribbon (popular / current plan).
 * @param {React.ReactNode} [props.ribbon]    Small label pinned to the top.
 * @param {React.ReactNode} [props.topEnd]    Slot in the top-end corner (menu, drag handle).
 * @param {React.ReactNode} [props.badges]    Chips under the name.
 * @param {React.ReactNode} [props.footer]    CTA area.
 * @param {boolean} [props.dimmed]            Archived / inactive look.
 * @param {number} [props.maxModules=4]
 */
export default function PlanCard({ plan, highlighted = false, ribbon, topEnd, badges, footer, dimmed = false, maxModules = 4, sx }) {
  const theme = useTheme()
  const { t } = useTranslation()
  const price = usePlanPrice()
  const brand = theme.fc.brand.primary
  const features = (plan.features || []).filter(Boolean)
  const modules = plan.included_modules || []

  return (
    <Box
      sx={{
        position: 'relative',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        borderRadius: 5,
        p: { xs: 2.5, md: 3 },
        bgcolor: theme.fc.surface.paper,
        border: `1px solid ${highlighted ? alpha(brand, 0.55) : theme.fc.border}`,
        boxShadow: highlighted ? theme.fc.glow(brand, 0.28) : 'none',
        background: highlighted ? `radial-gradient(120% 80% at 50% -10%, ${alpha(brand, 0.16)} 0%, transparent 60%), ${theme.fc.surface.paper}` : undefined,
        opacity: dimmed ? 0.62 : 1,
        transition: 'border-color .2s, box-shadow .2s, transform .2s',
        ...sx,
      }}
    >
      {ribbon && (
        <Box sx={{ position: 'absolute', top: -11, insetInlineStart: 24, px: 1.25, py: 0.25, borderRadius: 99, fontSize: '0.6875rem', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', bgcolor: brand, color: theme.fc.brand.primaryContrast, boxShadow: theme.fc.glow(brand, 0.4) }}>
          {ribbon}
        </Box>
      )}
      <Stack direction="row" alignItems="flex-start" spacing={1}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="h4" component="h3" sx={{ fontWeight: 700, wordBreak: 'break-word' }}>
            {plan.name || '—'}
          </Typography>
          {badges && (
            <Stack direction="row" spacing={0.75} sx={{ mt: 0.75 }} flexWrap="wrap" useFlexGap>
              {badges}
            </Stack>
          )}
        </Box>
        {topEnd}
      </Stack>

      {plan.description && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {plan.description}
        </Typography>
      )}

      <Box sx={{ mt: 2.5, display: 'flex', alignItems: 'baseline', gap: 1, flexWrap: 'wrap' }}>
        <Typography variant="stat" className="fc-num" sx={{ fontSize: { xs: '2.5rem', md: '2.75rem' }, color: 'text.primary' }}>
          {price(plan.price, plan.currency)}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>
          {intervalLabel(t, plan)}
        </Typography>
      </Box>
      <Stack direction="row" spacing={0.75} sx={{ mt: 1, minHeight: 24 }} flexWrap="wrap" useFlexGap>
        {plan.trial_days > 0 && <Chip size="small" color="secondary" variant="outlined" label={t('billing.plans.trial', { count: plan.trial_days })} />}
        {plan.billing_interval === 'one_time' && plan.duration_days > 0 && <Chip size="small" variant="outlined" label={t('billing.plans.duration', { count: plan.duration_days })} />}
        {plan.max_sessions > 0 && <Chip size="small" variant="outlined" label={t('billing.plans.sessions', { count: plan.max_sessions })} />}
      </Stack>

      <Box sx={{ my: 2.25, height: '1px', bgcolor: theme.fc.border }} />

      <Stack spacing={1.1} sx={{ flex: 1 }} component="ul" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {features.map((f, i) => (
          <Stack key={i} component="li" direction="row" spacing={1.25} alignItems="flex-start">
            <Box sx={{ mt: '2px', width: 18, height: 18, borderRadius: '50%', display: 'grid', placeItems: 'center', flexShrink: 0, bgcolor: alpha(theme.palette.success.main, 0.15), color: 'success.main' }}>
              <CheckRoundedIcon sx={{ fontSize: 13 }} />
            </Box>
            <Typography variant="body2" sx={{ wordBreak: 'break-word' }}>
              {f}
            </Typography>
          </Stack>
        ))}
      </Stack>

      {modules.length > 0 && (
        <Box sx={{ mt: 2 }}>
          <Typography variant="eyebrow" color="text.secondary">
            {t('billing.plans.includes')}
          </Typography>
          <Stack direction="row" spacing={0.5} sx={{ mt: 0.75 }} flexWrap="wrap" useFlexGap>
            {modules.slice(0, maxModules).map((m) => (
              <Chip key={m} size="small" label={moduleLabel(t, m)} sx={{ bgcolor: alpha(brand, 0.1), color: 'text.primary', fontWeight: 500 }} />
            ))}
            {modules.length > maxModules && <Chip size="small" variant="outlined" label={t('billing.plans.moreModules', { count: modules.length - maxModules })} />}
          </Stack>
        </Box>
      )}

      {footer && <Box sx={{ mt: 2.5 }}>{footer}</Box>}
    </Box>
  )
}
