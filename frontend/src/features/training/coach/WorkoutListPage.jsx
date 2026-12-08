import { useState } from 'react'
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Tab, Tabs, TextField, Typography } from '@mui/material'
import { useQueryClient } from '@tanstack/react-query'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import dayjs from 'dayjs'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded'
import EventAvailableRoundedIcon from '@mui/icons-material/EventAvailableRounded'
import ArchiveRoundedIcon from '@mui/icons-material/ArchiveRounded'
import UnarchiveRoundedIcon from '@mui/icons-material/UnarchiveRounded'
import AutoAwesomeMotionRoundedIcon from '@mui/icons-material/AutoAwesomeMotionRounded'
import FitnessCenterRoundedIcon from '@mui/icons-material/FitnessCenterRounded'
import PageHeader from '../../../components/display/PageHeader'
import StatusChip from '../../../components/display/StatusChip'
import DataTable from '../../../components/table/DataTable'
import AsyncAutocomplete from '../../../components/inputs/AsyncAutocomplete'
import { useCan } from '../../../app/AuthProvider'
import { useToast } from '../../../app/ToastProvider'
import useFormat from '../../../hooks/useFormat'
import { api, unwrapList } from '../../../api/client'
import { adminTemplatesApi, coachWorkoutsApi } from '../api'
import '../i18n'

const STATUS = { draft: { color: 'default', labelKey: 'training.builder.draft' }, active: { color: 'success', labelKey: 'training.builder.active' }, archived: { color: 'warning', labelKey: 'training.builder.archived' } }

/** Coach workouts & templates (also mounted for admins at /admin/workout-templates). */
export default function WorkoutListPage({ admin = false }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const toast = useToast()
  const qc = useQueryClient()
  const { formatRelative } = useFormat()
  const canCreate = useCan('workouts.create')
  const canUpdate = useCan('workouts.update')
  const canAssign = useCan('workouts.assign')
  const resource = admin ? adminTemplatesApi : coachWorkoutsApi
  const [tab, setTab] = useState(admin ? 'templates' : 'all')
  const [assignFor, setAssignFor] = useState(null)
  const queryKey = ['workouts', admin ? 'admin' : 'coach', tab]
  const refresh = () => qc.invalidateQueries({ queryKey: ['workouts'] })
  const act = async (fn, msg) => {
    try {
      await fn()
      toast.success(msg)
      refresh()
    } catch (e) {
      toast.error(e)
    }
  }

  const extraParams = tab === 'templates' ? { filter: { is_template: 1 } } : tab === 'mine' ? { filter: { mine: 1 } } : tab === 'archived' ? { filter: { status: 'archived' } } : {}

  return (
    <Stack spacing={2.5}>
      <PageHeader
        title={admin ? t('training.list.templatesTitle') : t('training.list.title')}
        subtitle={t('training.list.subtitle')}
        actions={canCreate && <Button variant="contained" startIcon={<AddRoundedIcon />} component={RouterLink} to="new" sx={{ borderRadius: 999 }}>{admin ? t('training.builder.newTemplate') : t('training.builder.newTitle')}</Button>}
      >
        {!admin && (
          <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mt: 1 }}>
            <Tab value="all" label={t('training.list.all')} />
            <Tab value="mine" label={t('training.list.mine')} />
            <Tab value="templates" label={t('training.list.templates')} />
            <Tab value="archived" label={t('training.list.archived')} />
          </Tabs>
        )}
      </PageHeader>
      <DataTable
        key={tab}
        urlKey={`w${tab}`}
        queryKey={queryKey}
        fetcher={resource.list}
        extraParams={extraParams}
        defaultSort="-updated_at"
        searchPlaceholder={t('training.list.search')}
        onRowClick={(r) => navigate(`${r.id}/edit`)}
        columns={[
          {
            field: 'name', headerName: t('training.builder.nameEn'), sortable: true, primary: true,
            render: (r) => (
              <Stack direction="row" spacing={1.25} alignItems="center">
                {r.is_template ? <AutoAwesomeMotionRoundedIcon color="secondary" fontSize="small" /> : <FitnessCenterRoundedIcon color="primary" fontSize="small" />}
                <div>
                  <Typography fontWeight={700}>{r.name}</Typography>
                  <Typography variant="caption" color="text.secondary">{[r.template_category, r.goal?.name].filter(Boolean).join(' · ')}</Typography>
                </div>
              </Stack>
            ),
          },
          { field: 'exercise_count', headerName: t('training.builder.exercises'), render: (r) => r.exercise_count ?? '—' },
          { field: 'estimated_duration_minutes', headerName: t('training.builder.duration'), sortable: true, hideOnMobile: true, render: (r) => (r.estimated_duration_minutes ? t('training.minutes', { count: r.estimated_duration_minutes }) : '—') },
          { field: 'difficulty', headerName: t('training.builder.difficulty'), hideOnMobile: true, render: (r) => t(`training.difficulty.${r.difficulty}`, { defaultValue: r.difficulty }) },
          { field: 'status', headerName: t('common.status', { defaultValue: 'Status' }), render: (r) => <StatusChip status={r.status} map={STATUS} /> },
          { field: 'updated_at', headerName: t('training.list.updated'), sortable: true, hideOnMobile: true, render: (r) => formatRelative(r.updated_at) },
        ]}
        filters={[
          { key: 'difficulty', type: 'select', label: t('training.builder.difficulty'), options: ['beginner', 'intermediate', 'advanced'].map((d) => ({ value: d, label: t(`training.difficulty.${d}`) })) },
          { key: 'status', type: 'select', label: t('common.status', { defaultValue: 'Status' }), options: Object.keys(STATUS).map((s) => ({ value: s, label: t(STATUS[s].labelKey) })) },
        ]}
        rowActions={(r) => [
          { key: 'edit', label: t('common.edit', { defaultValue: 'Edit' }), icon: <EditRoundedIcon fontSize="small" />, onClick: () => navigate(`${r.id}/edit`), hidden: !canUpdate },
          { key: 'assign', label: t('training.list.assign'), icon: <EventAvailableRoundedIcon fontSize="small" />, onClick: () => setAssignFor(r), hidden: admin || !canAssign },
          { key: 'dup', label: t('training.builder.duplicate'), icon: <ContentCopyRoundedIcon fontSize="small" />, onClick: () => act(() => resource.action(r.id, 'duplicate'), t('training.list.duplicated')), hidden: !canCreate },
          { key: 'convert', label: r.is_template ? t('training.list.toWorkout') : t('training.list.toTemplate'), onClick: () => act(() => resource.action(r.id, 'convert', { to: r.is_template ? 'workout' : 'template' }), t('training.list.converted')), hidden: admin || !canCreate },
          r.status === 'archived'
            ? { key: 'restore', label: t('training.list.unarchive'), icon: <UnarchiveRoundedIcon fontSize="small" />, onClick: () => act(() => resource.action(r.id, 'restore'), t('training.list.restored')), hidden: !canUpdate }
            : { key: 'archive', label: t('training.list.archive'), icon: <ArchiveRoundedIcon fontSize="small" />, divider: true, confirm: { description: r.name }, onClick: () => act(() => resource.action(r.id, 'archive'), t('training.list.archivedMsg')), hidden: !canUpdate },
        ]}
        emptyState={{ title: t('training.list.emptyTitle'), description: t('training.list.emptyText'), action: canCreate ? { label: t('training.builder.newTitle'), onClick: () => navigate('new') } : undefined }}
      />
      {assignFor && <AssignWorkoutDialog workout={assignFor} onClose={() => setAssignFor(null)} onDone={refresh} />}
    </Stack>
  )
}

function AssignWorkoutDialog({ workout, onClose, onDone }) {
  const { t } = useTranslation()
  const toast = useToast()
  const [player, setPlayer] = useState(null)
  const [date, setDate] = useState(dayjs().format('YYYY-MM-DD'))
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async () => {
    setBusy(true)
    try {
      await coachWorkoutsApi.action(workout.id, 'assign', { player_id: player.value, date, notes: notes || null })
      toast.success(t('training.list.assigned'))
      onDone()
      onClose()
    } catch (e) {
      toast.error(e)
    } finally {
      setBusy(false)
    }
  }
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>{t('training.list.assignTitle', { name: workout.name })}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <AsyncAutocomplete
            label={t('training.list.player')}
            value={player}
            onChange={setPlayer}
            queryKey={['coach-players-select']}
            fetcher={(search) => api.get('/coach/players', { params: { search, per_page: 20 } }).then(unwrapList).then((r) => r.data)}
          />
          <TextField type="date" label={t('training.list.date')} value={date} onChange={(e) => setDate(e.target.value)} InputLabelProps={{ shrink: true }} />
          <TextField label={t('training.builder.notes')} value={notes} onChange={(e) => setNotes(e.target.value)} multiline minRows={2} />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t('common.cancel', { defaultValue: 'Cancel' })}</Button>
        <Button variant="contained" disabled={!player || !date || busy} onClick={submit}>{t('training.list.assign')}</Button>
      </DialogActions>
    </Dialog>
  )
}
