import { Box, Grid2 as Grid, LinearProgress, Stack, Typography, alpha, useTheme } from '@mui/material'
import MonitorWeightRoundedIcon from '@mui/icons-material/MonitorWeightRounded'
import HeightRoundedIcon from '@mui/icons-material/HeightRounded'
import CakeRoundedIcon from '@mui/icons-material/CakeRounded'
import EventAvailableRoundedIcon from '@mui/icons-material/EventAvailableRounded'
import FlagRoundedIcon from '@mui/icons-material/FlagRounded'
import { useTranslation } from 'react-i18next'
import MetricTile from '../../../../components/display/MetricTile'
import SectionCard from '../../../../components/display/SectionCard'
import KeyValueList from '../../../../components/display/KeyValueList'
import StatusChip from '../../../../components/display/StatusChip'
import EmptyState from '../../../../components/feedback/EmptyState'
import useFormat from '../../../../hooks/useFormat'
import { LookupIcon, humanizeStat } from '../../shared/ui'
import { GOAL_STATUS } from '../../shared/constants'
import { useUnits } from '../usePlayerPortal'

export function GoalProgress({ goal, currentWeight }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const { formatDate, formatWeight } = useFormat()
  const color = goal.training_goal?.color || theme.palette.primary.main
  const daysLeft = goal.target_date ? Math.ceil((new Date(goal.target_date) - Date.now()) / 86400000) : null
  const summary = [
    goal.target_weight_kg != null && t('admin.goals.targetWeightShort', { value: formatWeight(goal.target_weight_kg) }),
    goal.target_body_fat != null && `${goal.target_body_fat}%`,
    goal.target_value != null && `${goal.target_value} ${goal.target_unit || ''}`,
    goal.target_date && formatDate(goal.target_date),
  ].filter(Boolean).join(' · ')
  return (
    <Box sx={{ p: 1.75, borderRadius: 3, border: `1px solid ${alpha(color, 0.3)}`, bgcolor: alpha(color, 0.05) }}>
      <Stack direction="row" spacing={1.5} alignItems="center">
        <LookupIcon name={goal.training_goal?.icon} color={color} size={36} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ fontWeight: 650 }} noWrap>{goal.title}</Typography>
          <Typography variant="caption" color="text.secondary">{summary || t('admin.goals.noTarget')}</Typography>
        </Box>
        <StatusChip status={goal.status} map={GOAL_STATUS} />
      </Stack>
      {daysLeft !== null && goal.status === 'active' && (
        <Box sx={{ mt: 1.25 }}>
          <LinearProgress variant="determinate" value={Math.max(0, Math.min(100, 100 - daysLeft / 3.65))} sx={{ height: 5, borderRadius: 3, bgcolor: alpha(color, 0.15), '& .MuiLinearProgress-bar': { bgcolor: color } }} />
          <Typography variant="caption" color={daysLeft < 0 ? 'error.main' : 'text.secondary'}>
            {daysLeft < 0 ? t('admin.goals.overdue', { count: -daysLeft }) : t('admin.goals.daysLeft', { count: daysLeft })}
            {goal.target_weight_kg != null && currentWeight != null ? ` · ${t('admin.goals.toGo', { value: formatWeight(Math.abs(goal.target_weight_kg - currentWeight)) })}` : ''}
          </Typography>
        </Box>
      )}
    </Box>
  )
}

export default function OverviewTab({ player: p }) {
  const { t } = useTranslation()
  const { formatDate, formatWeight, formatRelative } = useFormat()
  const units = useUnits()
  const goals = (p.goals || []).slice().sort((a, b) => Number(b.is_primary) - Number(a.is_primary))
  const custom = Object.entries(p.custom_fields || {}).filter(([, v]) => v !== null && v !== '' && !(Array.isArray(v) && !v.length))
  const bmi = p.height_cm && p.weight_kg ? Math.round((p.weight_kg / (p.height_cm / 100) ** 2) * 10) / 10 : null
  return (
    <Grid container spacing={2.5}>
      <Grid size={{ xs: 12 }}>
        <Grid container spacing={2}>
          <Grid size={{ xs: 6, md: 3 }}><MetricTile label={t('admin.players.weight')} value={p.weight_kg != null ? formatWeight(p.weight_kg) : '—'} icon={<MonitorWeightRoundedIcon />} hint={bmi ? t('admin.players.bmi', { value: bmi }) : undefined} /></Grid>
          <Grid size={{ xs: 6, md: 3 }}><MetricTile label={t('admin.players.height')} value={units.formatHeight(p.height_cm) || '—'} icon={<HeightRoundedIcon />} /></Grid>
          <Grid size={{ xs: 6, md: 3 }}><MetricTile label={t('admin.players.age')} value={p.age ?? '—'} icon={<CakeRoundedIcon />} hint={p.gender ? t(`admin.genders.${p.gender}`) : undefined} /></Grid>
          <Grid size={{ xs: 6, md: 3 }}><MetricTile label={t('admin.players.startDate')} value={p.start_date ? formatDate(p.start_date) : '—'} icon={<EventAvailableRoundedIcon />} hint={p.start_date ? formatRelative(p.start_date) : undefined} /></Grid>
        </Grid>
      </Grid>
      <Grid size={{ xs: 12, md: 7 }}>
        <SectionCard icon={<FlagRoundedIcon fontSize="small" />} title={t('admin.players.tabs.goals')}>
          {goals.length ? (
            <Stack spacing={1.25}>{goals.slice(0, 4).map((g) => <GoalProgress key={g.id} goal={g} currentWeight={p.weight_kg} />)}</Stack>
          ) : (
            <EmptyState compact icon={<FlagRoundedIcon />} title={t('admin.goals.emptyTitle')} description={t('admin.goals.emptyText')} />
          )}
        </SectionCard>
      </Grid>
      <Grid size={{ xs: 12, md: 5 }}>
        <Stack spacing={2.5}>
          <SectionCard title={t('admin.players.keyInfo')}>
            <KeyValueList
              dense
              items={[
                { label: t('auth.email'), value: p.email },
                { label: t('account.phone'), value: p.phone },
                { label: t('admin.players.level'), value: p.experience_level?.name },
                { label: t('admin.players.visibility'), value: p.profile_visibility ? t(`admin.visibility.${p.profile_visibility}`) : null },
                { label: t('admin.players.lastLogin'), value: p.last_login_at ? formatRelative(p.last_login_at) : t('admin.players.never') },
              ]}
            />
          </SectionCard>
          {custom.length > 0 && (
            <SectionCard title={t('admin.customFields.sectionTitle')}>
              <KeyValueList dense items={custom.map(([k, v]) => ({ label: humanizeStat(t, k), value: Array.isArray(v) ? v.join(', ') : typeof v === 'boolean' ? (v ? t('common.yes') : t('common.no')) : String(v) }))} />
            </SectionCard>
          )}
        </Stack>
      </Grid>
    </Grid>
  )
}
