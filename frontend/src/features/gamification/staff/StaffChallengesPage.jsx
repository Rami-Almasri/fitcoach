import { useMemo, useState } from 'react'
import { Box, Button, Stack, Typography } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import PersonAddAltRoundedIcon from '@mui/icons-material/PersonAddAltRounded'
import FlagRoundedIcon from '@mui/icons-material/FlagRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { DataTable, PageHeader, StatusChip } from '../../../components'
import { useToast } from '../../../app/ToastProvider'
import useFormat from '../../../hooks/useFormat'
import { challengesApiFor } from '../api'
import { ChallengeCover, useTargetLabel } from '../components/ChallengeCard'
import { CHALLENGE_METRICS, CHALLENGE_STATUSES, CHALLENGE_STATUS_MAP, MetricIcon, VISIBILITIES } from '../lib/meta'
import ChallengeFormDialog from './ChallengeFormDialog'
import { InviteDialog } from './ChallengeDialogs'

/**
 * Staff challenge list (admin & coach portals).
 * @param {{ portal: 'admin'|'coach' }} props
 */
export default function StaffChallengesPage({ portal = 'admin' }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const toast = useToast()
  const qc = useQueryClient()
  const { formatDate, formatNumber } = useFormat()
  const target = useTargetLabel()
  const api = useMemo(() => challengesApiFor(portal), [portal])
  const queryKey = [portal, 'challenges']
  const [form, setForm] = useState(null) // null | {} | row
  const [invite, setInvite] = useState(null)
  const refresh = () => qc.invalidateQueries({ queryKey })

  const finalize = async (r) => {
    await api.finalize(r.id)
    toast.success(t('gamification.staff.finalized'))
    refresh()
  }
  const remove = async (r) => {
    await api.remove(r.id)
    toast.success(t('gamification.staff.deleted'))
    refresh()
  }

  return (
    <>
      <PageHeader
        title={t('gamification.staff.title')}
        subtitle={t('gamification.staff.subtitle')}
        actions={<Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setForm({})}>{t('gamification.staff.new')}</Button>}
      />
      <DataTable
        queryKey={queryKey}
        fetcher={api.list}
        defaultSort="-created_at"
        columns={[
          {
            field: 'name',
            headerName: t('gamification.staff.fields.name'),
            primary: true,
            render: (r) => (
              <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 220 }}>
                <ChallengeCover challenge={r} height={40} sx={{ width: 56, borderRadius: 1.5, flexShrink: 0 }} />
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>{r.name}</Typography>
                  <Typography variant="caption" color="text.secondary" noWrap>{t(`gamification.visibility.${r.visibility}`)}{r.creator?.name ? ` · ${r.creator.name}` : ''}</Typography>
                </Box>
              </Stack>
            ),
          },
          {
            field: 'metric',
            headerName: t('gamification.staff.fields.target'),
            render: (r) => (
              <Stack direction="row" spacing={0.75} alignItems="center">
                <MetricIcon metric={r.metric} sx={{ fontSize: 18, color: 'primary.main' }} />
                <Typography variant="body2" className="fc-num">{r.metric === 'custom' ? formatNumber(r.target_value) : target(r)}</Typography>
              </Stack>
            ),
          },
          { field: 'starts_at', headerName: t('gamification.staff.dates'), sortable: true, hideOnMobile: true, render: (r) => `${formatDate(r.starts_at)} – ${formatDate(r.ends_at)}` },
          { field: 'participants_count', headerName: t('gamification.staff.participantsTitle'), align: 'right', render: (r) => <span className="fc-num">{formatNumber(r.participants_count ?? 0)}{r.max_participants ? ` / ${formatNumber(r.max_participants)}` : ''}</span> },
          { field: 'points_reward', headerName: t('gamification.staff.fields.pointsReward'), align: 'right', hideOnMobile: true, render: (r) => <span className="fc-num">{formatNumber(r.points_reward)}</span> },
          { field: 'status', headerName: t('common.status'), render: (r) => <StatusChip status={r.status} map={CHALLENGE_STATUS_MAP} /> },
        ]}
        filters={[
          { key: 'status', type: 'multiselect', label: t('common.status'), options: CHALLENGE_STATUSES.map((s) => ({ value: s, label: t(`gamification.challengeStatus.${s}`) })) },
          { key: 'metric', type: 'select', label: t('gamification.staff.fields.metric'), options: CHALLENGE_METRICS.map((m) => ({ value: m, label: t(`gamification.metrics.${m}`) })) },
          { key: 'visibility', type: 'select', label: t('gamification.staff.fields.visibility'), options: VISIBILITIES.map((v) => ({ value: v, label: t(`gamification.visibility.${v}`) })) },
          { key: 'ends_at', type: 'dateRange', label: t('gamification.staff.fields.endsAt') },
        ]}
        rowActions={(r) => [
          { key: 'edit', label: t('common.edit'), icon: <EditRoundedIcon fontSize="small" />, onClick: () => setForm(r) },
          { key: 'invite', label: t('gamification.staff.invite'), icon: <PersonAddAltRoundedIcon fontSize="small" />, onClick: () => setInvite(r), hidden: r.status === 'completed' || r.status === 'cancelled' },
          {
            key: 'finalize',
            label: t('gamification.staff.finalize'),
            icon: <FlagRoundedIcon fontSize="small" />,
            hidden: Boolean(r.finalized_at) || r.status === 'cancelled',
            confirm: { title: t('gamification.staff.finalizeTitle'), description: r.name, consequence: t('gamification.staff.finalizeConsequence'), confirmText: t('gamification.staff.finalize') },
            onClick: () => finalize(r),
          },
          {
            key: 'delete',
            label: t('common.delete'),
            color: 'error',
            divider: true,
            icon: <DeleteOutlineRoundedIcon fontSize="small" />,
            confirm: { destructive: true, description: r.name, consequence: t('gamification.staff.deleteConsequence') },
            onClick: () => remove(r),
          },
        ]}
        onRowClick={(r) => navigate(String(r.id))}
        emptyState={{ icon: <EmojiEventsRoundedIcon />, title: t('gamification.staff.empty'), description: t('gamification.staff.emptyText'), action: { label: t('gamification.staff.new'), onClick: () => setForm({}) } }}
      />
      <ChallengeFormDialog
        open={Boolean(form)}
        row={form}
        api={api}
        onClose={() => setForm(null)}
        onSaved={(c) => {
          const created = !form?.id
          setForm(null)
          refresh()
          if (created && c?.id) navigate(String(c.id))
        }}
      />
      <InviteDialog open={Boolean(invite)} challenge={invite} api={api} onClose={() => setInvite(null)} onDone={() => (setInvite(null), refresh())} />
    </>
  )
}
