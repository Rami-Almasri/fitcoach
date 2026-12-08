import { useEffect, useState } from 'react'
import { Alert, Box, Button, Grid2 as Grid, MenuItem, Skeleton, Stack, TextField, Typography } from '@mui/material'
import SendRoundedIcon from '@mui/icons-material/SendRounded'
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { api, unwrapList } from '../../api/client'
import { usePortal } from '../../app/AuthProvider'
import { useConfirm } from '../../app/ConfirmProvider'
import { useToast } from '../../app/ToastProvider'
import { PageHeader, SectionCard } from '../../components'
import ErrorState from '../../components/feedback/ErrorState'
import AsyncAutocomplete from '../../components/inputs/AsyncAutocomplete'
import useFormat from '../../hooks/useFormat'
import { announcementsApi } from './api'

const AUDIENCES = ['all', 'players', 'coaches', 'role', 'custom']
const toLocalInput = (iso) => { if (!iso) return ''; const d = new Date(iso); const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}` }

export default function AnnouncementFormPage() {
  const { t } = useTranslation()
  const { id } = useParams()
  const editing = Boolean(id) && id !== 'new'
  const { current } = usePortal()
  const base = `/${current}/announcements`
  const navigate = useNavigate()
  const toast = useToast()
  const confirm = useConfirm()
  const qc = useQueryClient()
  const { formatNumber } = useFormat()
  const [form, setForm] = useState(editing ? null : { title: '', body: '', audience: 'all', role: null, users: [], scheduled_at: '' })
  const [errors, setErrors] = useState({})

  const q = useQuery({ queryKey: ['announcements', 'one', id], queryFn: () => announcementsApi.get(id), enabled: editing })
  const count = useQuery({ queryKey: ['announcements', 'count', id, q.data?.updated_at], queryFn: () => announcementsApi.recipientsCount(id), enabled: editing })
  useEffect(() => {
    const a = q.data
    if (!a || form) return
    setForm({ title: a.title, body: a.body, audience: a.audience, role: a.role_id ? { value: a.role_id, label: a.role_name || `#${a.role_id}` } : null, users: (a.user_ids || []).map((uid) => ({ value: uid, label: `#${uid}` })), scheduled_at: toLocalInput(a.scheduled_at) })
  }, [q.data, form])

  const set = (patch) => { setForm((f) => ({ ...f, ...patch })); setErrors({}) }
  const payload = () => ({
    title: form.title.trim(), body: form.body, audience: form.audience,
    role_id: form.audience === 'role' ? form.role?.value ?? null : null,
    user_ids: form.audience === 'custom' ? form.users.map((u) => u.value) : null,
    scheduled_at: form.scheduled_at ? new Date(form.scheduled_at).toISOString() : null,
  })
  const save = useMutation({
    mutationFn: () => (editing ? announcementsApi.update(id, payload()) : announcementsApi.create(payload())),
    onSuccess: (a) => {
      toast.success(t('notifications.ann.saved'))
      qc.invalidateQueries({ queryKey: ['announcements'] })
      if (!editing) navigate(`${base}/${a.id}`, { replace: true })
    },
    onError: (e) => { setErrors(e?.errors || {}); toast.error(e) },
  })
  const send = useMutation({
    mutationFn: () => announcementsApi.send(id),
    onSuccess: () => { toast.success(t('notifications.ann.queued')); qc.invalidateQueries({ queryKey: ['announcements'] }); navigate(base) },
    onError: (e) => toast.error(e),
  })
  const onSend = async () => {
    if (await confirm({ title: t('notifications.ann.sendTitle'), description: form.title, consequence: t('notifications.ann.sendConsequence'), confirmText: t('notifications.ann.sendNow') })) send.mutate()
  }

  const title = editing ? t('notifications.ann.edit') : t('notifications.ann.new')
  if (editing && q.isError) return <><PageHeader title={title} /><ErrorState error={q.error} onRetry={q.refetch} /></>
  if (!form) return <><PageHeader title={title} /><Skeleton variant="rounded" height={360} /></>
  const locked = editing && q.data && !q.data.editable
  const err = (f) => errors[f]?.[0]
  const valid = form.title.trim() && form.body.trim() && (form.audience !== 'role' || form.role) && (form.audience !== 'custom' || form.users.length)

  return (
    <>
      <PageHeader
        title={title}
        actions={
          <Stack direction="row" spacing={1}>
            <Button color="inherit" onClick={() => navigate(base)}>{t('common.cancel')}</Button>
            <Button variant="outlined" disabled={!valid || save.isPending || locked} onClick={() => save.mutate()}>{editing ? t('common.save') : t('notifications.ann.saveDraft')}</Button>
            {editing && <Button variant="contained" startIcon={<SendRoundedIcon />} disabled={!valid || send.isPending || locked} onClick={onSend}>{form.scheduled_at ? t('notifications.ann.sendNowInstead') : t('notifications.ann.sendNow')}</Button>}
          </Stack>
        }
      />
      {locked && <Alert severity="info" sx={{ mb: 2 }}>{t('notifications.ann.locked')}</Alert>}
      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <SectionCard>
            <Stack spacing={2}>
              <TextField label={t('notifications.ann.titleField')} value={form.title} onChange={(e) => set({ title: e.target.value })} required disabled={locked} error={Boolean(err('title'))} helperText={err('title')} slotProps={{ htmlInput: { maxLength: 200 } }} />
              <TextField label={t('notifications.ann.body')} value={form.body} onChange={(e) => set({ body: e.target.value })} required multiline minRows={6} disabled={locked} error={Boolean(err('body'))} helperText={err('body')} />
              <TextField select label={t('notifications.ann.audience')} value={form.audience} onChange={(e) => set({ audience: e.target.value })} disabled={locked}>
                {AUDIENCES.map((a) => <MenuItem key={a} value={a}>{t(`notifications.ann.aud.${a}`)}</MenuItem>)}
              </TextField>
              {form.audience === 'role' && (
                <AsyncAutocomplete label={t('notifications.ann.role')} value={form.role} onChange={(v) => set({ role: v })} queryKey={['ann-roles']} fetcher={(s) => api.get('/admin/roles', { params: { search: s, per_page: 20 } }).then(unwrapList)} mapOption={(r) => ({ value: r.id, label: r.display_name || r.name })} error={Boolean(err('role_id'))} helperText={err('role_id')} disabled={locked} />
              )}
              {form.audience === 'custom' && (
                <AsyncAutocomplete multiple label={t('notifications.ann.people')} value={form.users} onChange={(v) => set({ users: v })} queryKey={['ann-users']} fetcher={(s) => api.get('/messaging/contacts', { params: { search: s, per_page: 20 } }).then(unwrapList)} mapOption={(u) => ({ value: u.id, label: u.name })} error={Boolean(err('user_ids'))} helperText={err('user_ids')} disabled={locked} />
              )}
              <TextField type="datetime-local" label={t('notifications.ann.schedule')} value={form.scheduled_at} onChange={(e) => set({ scheduled_at: e.target.value })} disabled={locked} slotProps={{ inputLabel: { shrink: true } }} error={Boolean(err('scheduled_at'))} helperText={err('scheduled_at') || t('notifications.ann.scheduleHelp')} />
            </Stack>
          </SectionCard>
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <SectionCard title={t('notifications.ann.recipients')} icon={<GroupsRoundedIcon fontSize="small" />} variant="accent">
            {editing ? (
              count.isLoading ? <Skeleton width={80} height={48} /> : count.isError ? <ErrorState compact error={count.error} onRetry={count.refetch} /> : (
                <Box>
                  <Typography className="fc-num" sx={{ fontSize: 40, fontWeight: 800, lineHeight: 1 }}>{formatNumber(count.data?.count ?? 0)}</Typography>
                  <Typography variant="body2" color="text.secondary">{t('notifications.ann.recipientsHelp')}</Typography>
                </Box>
              )
            ) : <Typography variant="body2" color="text.secondary">{t('notifications.ann.recipientsAfterSave')}</Typography>}
          </SectionCard>
        </Grid>
      </Grid>
    </>
  )
}
