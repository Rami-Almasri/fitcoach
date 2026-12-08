import { useMemo, useState } from 'react'
import { Box, Button, Chip, Grid2 as Grid, IconButton, LinearProgress, Menu, MenuItem, Stack, Typography, alpha, useTheme } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import FlagRoundedIcon from '@mui/icons-material/FlagRounded'
import MoreVertRoundedIcon from '@mui/icons-material/MoreVertRounded'
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded'
import StarRoundedIcon from '@mui/icons-material/StarRounded'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import SectionCard from '../../../components/display/SectionCard'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorState from '../../../components/feedback/ErrorState'
import { CardsSkeleton } from '../../../components/feedback/LoadingState'
import { useConfirm } from '../../../app/ConfirmProvider'
import { useToast } from '../../../app/ToastProvider'
import useFormat from '../../../hooks/useFormat'
import { goalsApi, measurementsApi } from '../api'
import Celebration from './Celebration'
import GoalFormDialog from './GoalFormDialog'
import '../i18n'

const daysUntil = (iso) => Math.ceil((new Date(`${iso}T23:59:59`).getTime() - Date.now()) / 86400000)

/** 0..1 progress from first to latest toward target; works for both gain and loss goals. */
function progressToward(first, latest, target) {
  if (first == null || latest == null || target == null) return null
  if (first === target) return latest === target ? 1 : 0
  return Math.max(0, Math.min(1, (latest - first) / (target - first)))
}

function GoalCard({ goal, metrics, onEdit, onAchieve, onDelete, onReopen }) {
  const theme = useTheme()
  const { t } = useTranslation()
  const { formatDate, formatNumber, formatWeight } = useFormat()
  const [anchor, setAnchor] = useState(null)
  const achieved = goal.status === 'achieved'
  const left = goal.target_date ? daysUntil(goal.target_date) : null

  const tracks = []
  if (goal.target_weight_kg != null && metrics.weight) {
    const m = metrics.weight
    tracks.push({ key: 'w', label: t('progress.goals.weight'), pct: progressToward(m.first, m.latest, Number(goal.target_weight_kg)), now: formatWeight(m.latest, 'kg'), target: formatWeight(goal.target_weight_kg, 'kg') })
  }
  if (goal.target_body_fat != null && metrics.fat) {
    const m = metrics.fat
    tracks.push({ key: 'f', label: t('progress.goals.bodyFat'), pct: progressToward(m.first, m.latest, Number(goal.target_body_fat)), now: `${formatNumber(m.latest, { maximumFractionDigits: 1 })}%`, target: `${formatNumber(goal.target_body_fat, { maximumFractionDigits: 1 })}%` })
  }
  if (goal.target_value != null) {
    tracks.push({ key: 'v', label: t('progress.goals.target'), pct: null, now: null, target: `${formatNumber(goal.target_value)} ${goal.target_unit || ''}` })
  }

  return (
    <SectionCard variant={achieved ? 'accent' : 'default'} sx={{ height: '100%' }}>
      <Stack spacing={1.5}>
        <Stack direction="row" alignItems="flex-start" spacing={1}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mb: 0.5 }}>
              {goal.is_primary && <Chip size="small" color="primary" icon={<StarRoundedIcon />} label={t('progress.goals.primaryBadge')} />}
              {achieved && <Chip size="small" color="success" icon={<CheckCircleRoundedIcon />} label={t('progress.goals.achieved')} />}
              {goal.status === 'abandoned' && <Chip size="small" label={t('progress.goals.abandoned')} />}
            </Stack>
            <Typography variant="h5" sx={{ overflowWrap: 'anywhere' }}>{goal.title}</Typography>
            {goal.training_goal?.name && <Typography variant="caption" color="text.secondary">{goal.training_goal.name}</Typography>}
          </Box>
          <IconButton aria-label={t('common.more', { defaultValue: 'More' })} size="small" onClick={(e) => setAnchor(e.currentTarget)}><MoreVertRoundedIcon /></IconButton>
          <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
            <MenuItem onClick={() => { setAnchor(null); onEdit() }}>{t('common.edit')}</MenuItem>
            {goal.status === 'active' && <MenuItem onClick={() => { setAnchor(null); onAchieve() }}>{t('progress.goals.markAchieved')}</MenuItem>}
            {goal.status !== 'active' && <MenuItem onClick={() => { setAnchor(null); onReopen() }}>{t('progress.goals.reopen')}</MenuItem>}
            <MenuItem sx={{ color: 'error.main' }} onClick={() => { setAnchor(null); onDelete() }}>{t('common.delete')}</MenuItem>
          </Menu>
        </Stack>

        {tracks.map((tr) => (
          <Box key={tr.key}>
            <Stack direction="row" justifyContent="space-between" alignItems="baseline">
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>{tr.label}</Typography>
              <Typography variant="caption" className="fc-num" sx={{ fontWeight: 700 }}>{tr.now ? `${tr.now} → ${tr.target}` : tr.target}</Typography>
            </Stack>
            {tr.pct != null && (
              <LinearProgress variant="determinate" value={(achieved ? 1 : tr.pct) * 100} aria-label={tr.label} sx={{ mt: 0.75, height: 8, borderRadius: 4, bgcolor: alpha(theme.palette.text.primary, 0.08), '& .MuiLinearProgress-bar': { borderRadius: 4 } }} />
            )}
            {tr.pct != null && <Typography variant="caption" color="text.secondary">{t('progress.goals.percentDone', { n: Math.round((achieved ? 1 : tr.pct) * 100) })}</Typography>}
          </Box>
        ))}

        {goal.target_date && (
          <Typography variant="body2" sx={{ fontWeight: 600, color: !achieved && left < 0 ? 'error.main' : 'text.secondary' }}>
            {achieved ? t('progress.goals.achievedOn', { date: formatDate(goal.achieved_at, { dateStyle: 'medium' }) }) : left < 0 ? t('progress.goals.overdue', { count: Math.abs(left) }) : left === 0 ? t('progress.goals.dueToday') : t('progress.goals.daysLeft', { count: left })}
            <Typography component="span" variant="caption" color="text.secondary"> · {formatDate(goal.target_date, { dateStyle: 'medium' })}</Typography>
          </Typography>
        )}
        {!goal.target_date && achieved && goal.achieved_at && <Typography variant="body2" color="text.secondary">{t('progress.goals.achievedOn', { date: formatDate(goal.achieved_at, { dateStyle: 'medium' }) })}</Typography>}
        {goal.notes && <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>{goal.notes}</Typography>}
        {goal.status === 'active' && <Button size="small" variant="outlined" startIcon={<CheckCircleRoundedIcon />} onClick={onAchieve} sx={{ alignSelf: 'flex-start' }}>{t('progress.goals.markAchieved')}</Button>}
      </Stack>
    </SectionCard>
  )
}

/** Player goals: cards with progress, create/edit, achieve with celebration. */
export default function GoalsPanel() {
  const { t } = useTranslation()
  const toast = useToast()
  const confirm = useConfirm()
  const qc = useQueryClient()
  const [dialog, setDialog] = useState({ open: false, goal: null })
  const [celebrate, setCelebrate] = useState(null)

  const q = useQuery({ queryKey: ['progress', 'goals'], queryFn: () => goalsApi.list({ per_page: 50 }) })
  const summary = useQuery({ queryKey: ['progress', 'measurements', '/player', 'summary'], queryFn: measurementsApi('/player').summary })
  const metrics = useMemo(() => {
    const pick = (re) => {
      const s = (summary.data || []).find((x) => re.test(x.type?.slug || '') && x.count > 0)
      return s ? { first: Number(s.first?.value ?? s.latest.value), latest: Number(s.latest.value) } : null
    }
    return { weight: pick(/weight/), fat: pick(/fat/) }
  }, [summary.data])

  const refresh = () => qc.invalidateQueries({ queryKey: ['progress', 'goals'] })
  const achieve = async (g) => {
    try { await goalsApi.achieve(g.id); setCelebrate(g); refresh() } catch (e) { toast.error(e) }
  }
  const remove = async (g) => {
    if (!(await confirm({ title: t('progress.goals.deleteTitle'), description: g.title, destructive: true }))) return
    try { await goalsApi.remove(g.id); toast.success(t('progress.goals.deleted')); refresh() } catch (e) { toast.error(e) }
  }
  const reopen = async (g) => {
    try { await goalsApi.update(g.id, { status: 'active' }); refresh() } catch (e) { toast.error(e) }
  }

  const goals = q.data?.data || []
  const newBtn = <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setDialog({ open: true, goal: null })}>{t('progress.goals.new')}</Button>

  return (
    <Stack spacing={2.5}>
      {goals.length > 0 && <Stack direction="row" justifyContent="flex-end">{newBtn}</Stack>}
      {q.isLoading ? <CardsSkeleton count={3} /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : goals.length === 0 ? (
        <SectionCard variant="sunken">
          <EmptyState icon={<FlagRoundedIcon />} title={t('progress.goals.emptyTitle')} description={t('progress.goals.emptyText')} action={{ label: t('progress.goals.new'), onClick: () => setDialog({ open: true, goal: null }) }} />
        </SectionCard>
      ) : (
        <Grid container spacing={2}>
          {goals.map((g) => (
            <Grid key={g.id} size={{ xs: 12, md: 6, xl: 4 }}>
              <GoalCard goal={g} metrics={metrics} onEdit={() => setDialog({ open: true, goal: g })} onAchieve={() => achieve(g)} onDelete={() => remove(g)} onReopen={() => reopen(g)} />
            </Grid>
          ))}
        </Grid>
      )}
      <GoalFormDialog open={dialog.open} goal={dialog.goal} onClose={() => setDialog({ open: false, goal: null })} />
      <Celebration goal={celebrate} onClose={() => setCelebrate(null)} />
    </Stack>
  )
}
