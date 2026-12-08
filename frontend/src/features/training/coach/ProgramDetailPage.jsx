import { useState } from 'react'
import { Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, List, ListItem, ListItemText, Stack, TextField, Typography, alpha, useTheme } from '@mui/material'
import { Grid2 as Grid } from '@mui/material'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import dayjs from 'dayjs'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import PublishRoundedIcon from '@mui/icons-material/PublishRounded'
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded'
import ArchiveRoundedIcon from '@mui/icons-material/ArchiveRounded'
import GroupAddRoundedIcon from '@mui/icons-material/GroupAddRounded'
import HotelRoundedIcon from '@mui/icons-material/HotelRounded'
import PageHeader from '../../../components/display/PageHeader'
import SectionCard from '../../../components/display/SectionCard'
import StatCard from '../../../components/display/StatCard'
import StatusChip from '../../../components/display/StatusChip'
import ErrorState from '../../../components/feedback/ErrorState'
import { DetailSkeleton } from '../../../components/feedback/LoadingState'
import AsyncAutocomplete from '../../../components/inputs/AsyncAutocomplete'
import { useCan } from '../../../app/AuthProvider'
import { useConfirm } from '../../../app/ConfirmProvider'
import { useToast } from '../../../app/ToastProvider'
import { api, unwrapList } from '../../../api/client'
import { adminProgramsApi, coachProgramsApi } from '../api'
import { PROGRAM_STATUS } from './ProgramListPage'
import '../i18n'

/** Program overview: stats, phase timeline, weekly grid, and assign/publish actions. */
export default function ProgramDetailPage({ admin = false }) {
  const { id } = useParams()
  const { t } = useTranslation()
  const theme = useTheme()
  const navigate = useNavigate()
  const toast = useToast()
  const confirm = useConfirm()
  const qc = useQueryClient()
  const resource = admin ? adminProgramsApi : coachProgramsApi
  const canUpdate = useCan('programs.update')
  const canAssign = useCan('programs.assign')
  const canCreate = useCan('programs.create')
  const [assignOpen, setAssignOpen] = useState(false)
  const q = useQuery({ queryKey: ['program', admin, id], queryFn: () => resource.get(id) })

  const act = async (action, msg, data) => {
    try {
      const res = await resource.action(id, action, data)
      toast.success(msg)
      qc.invalidateQueries({ queryKey: ['program'] })
      qc.invalidateQueries({ queryKey: ['programs'] })
      return res
    } catch (e) {
      toast.error(e)
      return null
    }
  }

  if (q.isLoading) return <DetailSkeleton />
  if (q.isError) return <ErrorState error={q.error} onRetry={q.refetch} />
  const p = q.data
  const phases = p.phases || []
  const allWeeks = phases.flatMap((ph) => (ph.weeks || []).map((w) => ({ ...w, phase: ph.name })))
  const sessions = allWeeks.reduce((n, w) => n + (w.days || []).reduce((m, d) => m + (d.workouts || []).length, 0), 0)

  return (
    <Stack spacing={3}>
      <PageHeader
        title={p.name}
        subtitle={p.description}
        actions={
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 1 }}>
            <StatusChip status={p.status} map={PROGRAM_STATUS} size="medium" />
            {canUpdate && <Button startIcon={<EditRoundedIcon />} component={RouterLink} to="edit">{t('common.edit', { defaultValue: 'Edit' })}</Button>}
            {canUpdate && p.status === 'draft' && <Button variant="outlined" startIcon={<PublishRoundedIcon />} onClick={() => act('publish', t('training.program.publishedMsg'))}>{t('training.program.publish')}</Button>}
            {canCreate && <Button startIcon={<ContentCopyRoundedIcon />} onClick={async () => { const r = await act('duplicate', t('training.list.duplicated')); if (r?.id) navigate(`../${r.id}`, { relative: 'path' }) }}>{t('training.builder.duplicate')}</Button>}
            {canUpdate && p.status !== 'archived' && (
              <Button color="warning" startIcon={<ArchiveRoundedIcon />} onClick={async () => { if (await confirm({ title: t('training.list.archive'), description: p.name })) act('archive', t('training.list.archivedMsg')) }}>{t('training.list.archive')}</Button>
            )}
            {!admin && canAssign && <Button variant="contained" startIcon={<GroupAddRoundedIcon />} disabled={p.status !== 'published'} onClick={() => setAssignOpen(true)} sx={{ borderRadius: 999 }}>{t('training.program.assign')}</Button>}
          </Stack>
        }
      />
      {p.status !== 'published' && !admin && <Alert severity="info">{t('training.program.publishFirst')}</Alert>}
      <Grid container spacing={2}>
        <Grid size={{ xs: 6, md: 3 }}><StatCard variant="hero" label={t('training.program.duration')} value={t('training.program.weeksShort', { count: p.duration_weeks || allWeeks.length })} /></Grid>
        <Grid size={{ xs: 6, md: 3 }}><StatCard label={t('training.program.phases')} value={phases.length} /></Grid>
        <Grid size={{ xs: 6, md: 3 }}><StatCard label={t('training.program.sessions')} value={sessions} /></Grid>
        <Grid size={{ xs: 6, md: 3 }}><StatCard label={t('training.program.activePlayers')} value={p.active_assignments_count ?? 0} /></Grid>
      </Grid>

      <SectionCard title={t('training.program.structure')}>
        <Stack direction="row" spacing={0.5} sx={{ mb: 2, height: 10, borderRadius: 5, overflow: 'hidden' }}>
          {phases.map((ph, i) => (
            <Box key={ph.id} title={ph.name} sx={{ flex: (ph.weeks || []).length || 1, bgcolor: [theme.palette.primary.main, theme.palette.secondary.main, '#FF6B4A', '#2EC5FF'][i % 4] }} />
          ))}
        </Stack>
        <Box sx={{ overflowX: 'auto' }}>
          <Box sx={{ minWidth: 760 }}>
            <Box sx={{ display: 'grid', gridTemplateColumns: '120px repeat(7, 1fr)', gap: 0.75, mb: 0.75 }}>
              <span />
              {Array.from({ length: 7 }, (_, d) => <Typography key={d} variant="caption" color="text.secondary" fontWeight={700} textAlign="center">{t('training.day', { n: d + 1 })}</Typography>)}
            </Box>
            {allWeeks.map((w) => (
              <Box key={w.id} sx={{ display: 'grid', gridTemplateColumns: '120px repeat(7, 1fr)', gap: 0.75, mb: 0.75 }}>
                <Box>
                  <Typography fontWeight={800} variant="body2">{t('training.week', { n: w.week_number })}</Typography>
                  <Typography variant="caption" color="text.secondary" noWrap display="block">{w.deload ? t('training.program.deload') : w.phase}</Typography>
                </Box>
                {Array.from({ length: 7 }, (_, d) => {
                  const day = (w.days || []).find((x) => x.day_number === d + 1)
                  return (
                    <Box key={d} sx={{ minHeight: 44, p: 0.5, borderRadius: 1.5, bgcolor: day?.workouts?.length ? alpha(theme.palette.primary.main, 0.12) : alpha(theme.palette.text.primary, 0.03), display: 'grid', placeItems: 'center', textAlign: 'center' }}>
                      {day?.is_rest_day ? <HotelRoundedIcon fontSize="small" color="disabled" /> : (
                        <Typography variant="caption" fontWeight={700} sx={{ lineHeight: 1.15 }}>{(day?.workouts || []).map((x) => x.workout?.name).join(' + ')}</Typography>
                      )}
                    </Box>
                  )
                })}
              </Box>
            ))}
          </Box>
        </Box>
      </SectionCard>
      {(p.progression_rules || []).length > 0 && (
        <SectionCard title={t('training.program.rules')}>
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 1 }}>
            {p.progression_rules.map((r, i) => (
              <Chip key={i} label={`${t(`training.program.rule.${r.type}`)}${r.increase_kg ? ` · +${r.increase_kg} kg` : ''}${r.max_rpe ? ` · RPE ≤ ${r.max_rpe}` : ''}`} />
            ))}
          </Stack>
        </SectionCard>
      )}
      {assignOpen && <AssignProgramDialog programId={id} onClose={() => setAssignOpen(false)} onDone={() => qc.invalidateQueries({ queryKey: ['program'] })} />}
    </Stack>
  )
}

function AssignProgramDialog({ programId, onClose, onDone }) {
  const { t } = useTranslation()
  const toast = useToast()
  const [players, setPlayers] = useState([])
  const [startDate, setStartDate] = useState(dayjs().add(1, 'day').format('YYYY-MM-DD'))
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const submit = async () => {
    setBusy(true)
    try {
      const res = await coachProgramsApi.action(programId, 'assign', { player_ids: players.map((p) => p.value), start_date: startDate, notes: notes || null })
      setResult(Array.isArray(res) ? res : [])
      toast.success(t('training.program.assignedMsg'))
      onDone()
    } catch (e) {
      toast.error(e)
    } finally {
      setBusy(false)
    }
  }
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{t('training.program.assign')}</DialogTitle>
      <DialogContent>
        {result ? (
          <List dense>
            {result.map((a) => (
              <ListItem key={a.id} secondaryAction={<Chip size="small" color={a.created ? 'success' : 'default'} label={a.created ? t('training.program.assignedNew') : t('training.program.alreadyAssigned')} />}>
                <ListItemText primary={a.player?.name} secondary={`${a.start_date} → ${a.end_date}`} />
              </ListItem>
            ))}
          </List>
        ) : (
          <Stack spacing={2} sx={{ mt: 1 }}>
            <AsyncAutocomplete
              multiple
              label={t('training.program.players')}
              value={players}
              onChange={(v) => setPlayers(v || [])}
              queryKey={['coach-players-select']}
              fetcher={(search) => api.get('/coach/players', { params: { search, per_page: 20 } }).then(unwrapList).then((r) => r.data)}
            />
            <TextField type="date" label={t('training.program.startDate')} value={startDate} onChange={(e) => setStartDate(e.target.value)} InputLabelProps={{ shrink: true }} />
            <TextField label={t('training.builder.notes')} value={notes} onChange={(e) => setNotes(e.target.value)} multiline minRows={2} />
            <Typography variant="caption" color="text.secondary">{t('training.program.snapshotNote')}</Typography>
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{result ? t('common.close', { defaultValue: 'Close' }) : t('common.cancel', { defaultValue: 'Cancel' })}</Button>
        {!result && <Button variant="contained" disabled={!players.length || !startDate || busy} onClick={submit}>{t('training.program.assign')}</Button>}
      </DialogActions>
    </Dialog>
  )
}
