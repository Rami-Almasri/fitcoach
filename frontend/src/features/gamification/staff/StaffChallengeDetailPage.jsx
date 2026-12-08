import { useMemo, useState } from 'react'
import { Alert, Box, Button, Chip, Skeleton, Stack, Typography, alpha, useTheme } from '@mui/material'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import PersonAddAltRoundedIcon from '@mui/icons-material/PersonAddAltRounded'
import FlagRoundedIcon from '@mui/icons-material/FlagRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import TuneRoundedIcon from '@mui/icons-material/TuneRounded'
import PersonRemoveRoundedIcon from '@mui/icons-material/PersonRemoveRounded'
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded'
import StarsRoundedIcon from '@mui/icons-material/StarsRounded'
import FlagCircleRoundedIcon from '@mui/icons-material/FlagCircleRounded'
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { EmptyState, ErrorState, KeyValueList, MetricTile, PageHeader, SectionCard, StatusChip } from '../../../components'
import { useConfirm } from '../../../app/ConfirmProvider'
import { useToast } from '../../../app/ToastProvider'
import useFormat from '../../../hooks/useFormat'
import { challengesApiFor } from '../api'
import { ChallengeCover, CountdownChip, useTargetLabel } from '../components/ChallengeCard'
import ParticipantsBoard from '../components/ParticipantsBoard'
import { CHALLENGE_STATUS_MAP, MetricIcon } from '../lib/meta'
import ChallengeFormDialog from './ChallengeFormDialog'
import { InviteDialog, ProgressDialog } from './ChallengeDialogs'

/**
 * Staff challenge detail: summary, participants, invite, manual progress, finalize, delete.
 * @param {{ portal: 'admin'|'coach' }} props
 */
export default function StaffChallengeDetailPage({ portal = 'admin' }) {
  const { id } = useParams()
  const { t } = useTranslation()
  const theme = useTheme()
  const navigate = useNavigate()
  const toast = useToast()
  const confirm = useConfirm()
  const qc = useQueryClient()
  const { formatNumber, formatDateTime, formatDate } = useFormat()
  const target = useTargetLabel()
  const api = useMemo(() => challengesApiFor(portal), [portal])
  const [editing, setEditing] = useState(false)
  const [inviting, setInviting] = useState(false)
  const [progressFor, setProgressFor] = useState(null) // null | {} | participant
  const [busy, setBusy] = useState(false)

  const q = useQuery({ queryKey: [portal, 'challenges', 'detail', id], queryFn: () => api.get(id) })
  const c = q.data
  const refresh = () => {
    qc.invalidateQueries({ queryKey: [portal, 'challenges'] })
  }

  if (q.isLoading) return (<><Skeleton variant="rounded" height={220} sx={{ borderRadius: 5, mb: 3 }} /><Skeleton variant="rounded" height={320} sx={{ borderRadius: 4 }} /></>)
  if (q.isError) return <SectionCard><ErrorState error={q.error} onRetry={() => q.refetch()} /></SectionCard>

  const custom = c.metric === 'custom'
  const participants = c.top_participants || []
  const completed = participants.filter((p) => p.completed_at).length
  const closed = c.status === 'completed' || c.status === 'cancelled'

  const run = async (fn, msg) => {
    setBusy(true)
    try {
      await fn()
      toast.success(msg)
      refresh()
    } catch (e) {
      toast.error(e)
    } finally {
      setBusy(false)
    }
  }
  const finalize = async () => {
    if (await confirm({ title: t('gamification.staff.finalizeTitle'), description: c.name, consequence: t('gamification.staff.finalizeConsequence'), confirmText: t('gamification.staff.finalize') })) {
      run(() => api.finalize(c.id), t('gamification.staff.finalized'))
    }
  }
  const remove = async () => {
    if (await confirm({ destructive: true, description: c.name, consequence: t('gamification.staff.deleteConsequence') })) {
      setBusy(true)
      try {
        await api.remove(c.id)
        toast.success(t('gamification.staff.deleted'))
        qc.invalidateQueries({ queryKey: [portal, 'challenges'] })
        navigate('..', { relative: 'path' })
      } catch (e) {
        toast.error(e)
        setBusy(false)
      }
    }
  }
  const removeParticipant = async (p) => {
    if (await confirm({ destructive: true, title: t('gamification.staff.removeParticipant'), description: p.display_name, consequence: t('gamification.staff.removeConsequence'), confirmText: t('common.remove') })) {
      run(() => api.removeParticipant(c.id, p.player_id), t('gamification.staff.removed'))
    }
  }

  return (
    <>
      <PageHeader
        title={c.name}
        sx={{ '& h1': { display: 'none' }, mb: 1.5 }}
        actions={
          <>
            <Button variant="outlined" color="inherit" startIcon={<EditRoundedIcon />} onClick={() => setEditing(true)} disabled={busy}>{t('common.edit')}</Button>
            {!closed && <Button variant="outlined" color="inherit" startIcon={<PersonAddAltRoundedIcon />} onClick={() => setInviting(true)} disabled={busy}>{t('gamification.staff.invite')}</Button>}
            {!c.finalized_at && c.status !== 'cancelled' && <Button variant="contained" startIcon={<FlagRoundedIcon />} onClick={finalize} disabled={busy}>{t('gamification.staff.finalize')}</Button>}
            <Button color="error" startIcon={<DeleteOutlineRoundedIcon />} onClick={remove} disabled={busy}>{t('common.delete')}</Button>
          </>
        }
      />
      <Box sx={{ borderRadius: 5, overflow: 'hidden', border: `1px solid ${theme.fc.border}`, mb: 3, bgcolor: theme.fc.surface.paper }}>
        <ChallengeCover challenge={c} height={150}>
          <Stack direction="row" spacing={1} sx={{ position: 'absolute', top: 14, insetInlineStart: 14 }}>
            <CountdownChip challenge={c} size="medium" />
            <Chip label={t(`gamification.visibility.${c.visibility}`)} sx={{ bgcolor: alpha('#000', 0.45), color: '#fff' }} />
          </Stack>
        </ChallengeCover>
        <Box sx={{ p: { xs: 2.5, md: 3.5 } }}>
          <Stack direction="row" spacing={1} alignItems="center" sx={{ color: 'primary.main' }}>
            <MetricIcon metric={c.metric} sx={{ fontSize: 18 }} />
            <Typography variant="eyebrow">{t(`gamification.metrics.${c.metric}`, { defaultValue: c.metric })}</Typography>
            <StatusChip status={c.status} map={CHALLENGE_STATUS_MAP} />
          </Stack>
          <Typography variant="display2" component="h1" sx={{ mt: 0.75, wordBreak: 'break-word' }}>{c.name}</Typography>
          {c.description && <Typography color="text.secondary" sx={{ mt: 1, whiteSpace: 'pre-line', maxWidth: 760 }}>{c.description}</Typography>}
          {c.finalized_at && <Typography variant="body2" color="success.main" sx={{ mt: 1, fontWeight: 600 }}>{t('gamification.staff.finalizedAt', { date: formatDateTime(c.finalized_at) })}</Typography>}
          <Box sx={{ mt: 2.5, display: 'grid', gap: 1.5, gridTemplateColumns: { xs: 'repeat(2, minmax(0,1fr))', md: 'repeat(4, minmax(0,1fr))' } }}>
            <MetricTile icon={<GroupsRoundedIcon />} label={t('gamification.staff.participantsTitle')} value={formatNumber(c.participants_count ?? 0)} unit={c.max_participants ? `/ ${formatNumber(c.max_participants)}` : undefined} />
            <MetricTile icon={<FlagCircleRoundedIcon />} label={t('gamification.staff.fields.target')} value={formatNumber(c.target_value)} unit={t(`gamification.metricUnits.${c.metric}`, { defaultValue: '' }) || undefined} />
            <MetricTile icon={<CheckCircleRoundedIcon />} color={theme.palette.success.main} label={t('gamification.staff.completedStatus')} value={formatNumber(completed)} progress={participants.length ? (completed / participants.length) * 100 : 0} />
            <MetricTile icon={<StarsRoundedIcon />} color={theme.palette.warning.main} label={t('gamification.staff.fields.pointsReward')} value={formatNumber(c.points_reward)} />
          </Box>
        </Box>
      </Box>

      <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', lg: 'minmax(0,2fr) minmax(280px,1fr)' }, alignItems: 'start' }}>
        <SectionCard
          title={t('gamification.staff.participantsTitle')}
          subtitle={t('gamification.staff.participantsSub')}
          icon={<GroupsRoundedIcon />}
          action={custom && participants.length > 0 && !c.finalized_at && <Button size="small" startIcon={<TuneRoundedIcon />} onClick={() => setProgressFor({})}>{t('gamification.staff.setProgress')}</Button>}
        >
          {custom && <Alert severity="info" variant="outlined" sx={{ mb: 2 }}>{t('gamification.staff.customHint')}</Alert>}
          {participants.length ? (
            <ParticipantsBoard
              challenge={c}
              showStatus
              actions={(p) => [
                { key: 'progress', label: t('gamification.staff.setProgress'), icon: <TuneRoundedIcon fontSize="small" />, onClick: () => setProgressFor(p), hidden: !custom || Boolean(c.finalized_at) },
                { key: 'remove', label: t('gamification.staff.removeParticipant'), icon: <PersonRemoveRoundedIcon fontSize="small" />, color: 'error', onClick: removeParticipant, hidden: portal !== 'admin' },
              ]}
            />
          ) : (
            <EmptyState
              compact
              icon={<GroupsRoundedIcon />}
              title={t('gamification.staff.noParticipants')}
              description={t('gamification.staff.noParticipantsText')}
              action={!closed ? { label: t('gamification.staff.invite'), onClick: () => setInviting(true), icon: <PersonAddAltRoundedIcon /> } : undefined}
            />
          )}
        </SectionCard>
        <SectionCard title={t('common.details')}>
          <KeyValueList
            items={[
              { label: t('gamification.staff.fields.startsAt'), value: formatDateTime(c.starts_at) },
              { label: t('gamification.staff.fields.endsAt'), value: formatDateTime(c.ends_at) },
              { label: t('gamification.staff.fields.target'), value: target(c) },
              { label: t('gamification.staff.fields.maxParticipants'), value: c.max_participants ? formatNumber(c.max_participants) : t('gamification.staff.unlimited') },
              { label: t('gamification.staff.creator'), value: c.creator?.name, hidden: !c.creator },
              { label: t('common.createdAt'), value: formatDate(c.created_at) },
            ]}
          />
        </SectionCard>
      </Box>

      <ChallengeFormDialog open={editing} row={c} api={api} onClose={() => setEditing(false)} onSaved={() => (setEditing(false), refresh())} />
      <InviteDialog open={inviting} challenge={c} api={api} onClose={() => setInviting(false)} onDone={() => (setInviting(false), refresh())} />
      <ProgressDialog open={Boolean(progressFor)} challenge={c} participant={progressFor?.player_id ? progressFor : null} api={api} onClose={() => setProgressFor(null)} onDone={() => (setProgressFor(null), refresh())} />
    </>
  )
}
