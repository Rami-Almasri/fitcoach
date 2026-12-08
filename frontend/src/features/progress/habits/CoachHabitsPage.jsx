import { useState } from 'react'
import { Box, Button, Chip, Grid2 as Grid, IconButton, Menu, MenuItem, Stack, Typography, alpha } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import MoreVertRoundedIcon from '@mui/icons-material/MoreVertRounded'
import GroupAddRoundedIcon from '@mui/icons-material/GroupAddRounded'
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import PageHeader from '../../../components/display/PageHeader'
import SectionCard from '../../../components/display/SectionCard'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorState from '../../../components/feedback/ErrorState'
import { CardsSkeleton } from '../../../components/feedback/LoadingState'
import { useConfirm } from '../../../app/ConfirmProvider'
import { useToast } from '../../../app/ToastProvider'
import { coachHabitsApi } from '../api'
import HabitAssignDialog from './HabitAssignDialog'
import HabitDialog from './HabitDialog'
import { HabitIcon } from './habitIcons'
import '../i18n'

/** Coach habit library: CRUD + assign to players. */
export default function CoachHabitsPage() {
  const { t } = useTranslation()
  const toast = useToast()
  const confirm = useConfirm()
  const qc = useQueryClient()
  const [dialog, setDialog] = useState({ open: false, habit: null })
  const [assign, setAssign] = useState(null)
  const [menu, setMenu] = useState({ el: null, habit: null })
  const q = useQuery({ queryKey: ['progress', 'habits'], queryFn: () => coachHabitsApi.list({ per_page: 100 }) })
  const habits = q.data?.data || []
  const remove = async (h) => {
    if (!(await confirm({ title: t('progress.habits.deleteTitle'), description: h.name, destructive: true }))) return
    try { await coachHabitsApi.remove(h.id); toast.success(t('progress.habits.deleted')); qc.invalidateQueries({ queryKey: ['progress', 'habits'] }) } catch (e) { toast.error(e) }
  }
  const newBtn = <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setDialog({ open: true, habit: null })}>{t('progress.habits.new')}</Button>
  return (
    <Stack spacing={3}>
      <PageHeader title={t('progress.habits.libraryTitle')} subtitle={t('progress.habits.librarySubtitle')} actions={newBtn} />
      {q.isLoading ? <CardsSkeleton count={4} /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : habits.length === 0 ? (
        <SectionCard variant="sunken"><EmptyState icon={<TaskAltRoundedIcon />} title={t('progress.habits.emptyTitle')} description={t('progress.habits.emptyText')} action={{ label: t('progress.habits.new'), onClick: () => setDialog({ open: true, habit: null }) }} /></SectionCard>
      ) : (
        <Grid container spacing={2}>
          {habits.map((h) => (
            <Grid key={h.id} size={{ xs: 12, sm: 6, xl: 4 }}>
              <SectionCard sx={{ height: '100%', opacity: h.is_active ? 1 : 0.65 }}>
                <Stack spacing={1.5}>
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <Box sx={{ width: 44, height: 44, borderRadius: 3, display: 'grid', placeItems: 'center', color: h.color, bgcolor: alpha(h.color || '#888', 0.15) }}><HabitIcon name={h.icon} /></Box>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="h5" noWrap>{h.name}</Typography>
                      <Typography variant="caption" color="text.secondary">{h.target_value != null ? `${h.target_value} ${h.unit || ''} · ` : ''}{t(`progress.habits.freq.${h.frequency}`)}</Typography>
                    </Box>
                    <IconButton size="small" aria-label={t('common.more')} onClick={(e) => setMenu({ el: e.currentTarget, habit: h })}><MoreVertRoundedIcon /></IconButton>
                  </Stack>
                  <Stack direction="row" spacing={0.75} useFlexGap flexWrap="wrap">
                    <Chip size="small" label={t('progress.checkins.playersCount', { count: h.assignments_count ?? 0 })} />
                    {h.metric_key && <Chip size="small" variant="outlined" label={t(`progress.habits.metric.${h.metric_key}`)} />}
                    {!h.is_active && <Chip size="small" label={t('progress.inactive')} />}
                  </Stack>
                  <Button size="small" startIcon={<GroupAddRoundedIcon />} sx={{ alignSelf: 'flex-start' }} onClick={() => setAssign(h)}>{t('progress.checkins.assign')}</Button>
                </Stack>
              </SectionCard>
            </Grid>
          ))}
        </Grid>
      )}
      <Menu anchorEl={menu.el} open={Boolean(menu.el)} onClose={() => setMenu({ el: null, habit: null })}>
        <MenuItem onClick={async () => { const h = menu.habit; setMenu({ el: null, habit: null }); try { setDialog({ open: true, habit: await coachHabitsApi.get(h.id) }) } catch (e) { toast.error(e) } }}>{t('common.edit')}</MenuItem>
        <MenuItem sx={{ color: 'error.main' }} onClick={() => { const h = menu.habit; setMenu({ el: null, habit: null }); remove(h) }}>{t('common.delete')}</MenuItem>
      </Menu>
      <HabitDialog open={dialog.open} habit={dialog.habit} onClose={() => setDialog({ open: false, habit: null })} />
      <HabitAssignDialog habit={assign} onClose={() => setAssign(null)} />
    </Stack>
  )
}
