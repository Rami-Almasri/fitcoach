import { useMemo, useState } from 'react'
import { Box, Button, Chip, InputAdornment, Paper, Skeleton, Stack, TextField, Typography } from '@mui/material'
import SearchRoundedIcon from '@mui/icons-material/SearchRounded'
import MarkEmailUnreadRoundedIcon from '@mui/icons-material/MarkEmailUnreadRounded'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useConfirm } from '../../app/ConfirmProvider'
import { useToast } from '../../app/ToastProvider'
import { PageHeader } from '../../components'
import EmptyState from '../../components/feedback/EmptyState'
import ErrorState from '../../components/feedback/ErrorState'
import { templatesApi } from './api'

const BASE = '/admin/notification-templates'

export default function TemplatesPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const toast = useToast()
  const confirm = useConfirm()
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const events = useQuery({ queryKey: ['admin', 'notification-events'], queryFn: () => templatesApi.events() })
  const tpls = useQuery({ queryKey: ['admin', 'notification-templates'], queryFn: () => templatesApi.all() })
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin', 'notification-templates'] })

  const customize = useMutation({
    mutationFn: (id) => templatesApi.customize(id),
    onSuccess: (row) => { toast.success(t('notifications.tpl.customized')); refresh(); navigate(`${BASE}/${row.id}`) },
    onError: (e) => toast.error(e),
  })
  const reset = useMutation({
    mutationFn: (id) => templatesApi.reset(id),
    onSuccess: () => { toast.success(t('notifications.tpl.resetDone')); refresh() },
    onError: (e) => toast.error(e),
  })

  const groups = useMemo(() => {
    const rows = tpls.data?.data || []
    const term = search.trim().toLowerCase()
    return (events.data || [])
      .filter((e) => !term || e.event.includes(term) || e.description.toLowerCase().includes(term))
      .map((e) => {
        const channels = e.channels.map((ch) => {
          const forChannel = rows.filter((r) => r.event === e.event && r.channel === ch)
          const gym = forChannel.find((r) => r.scope === 'gym')
          const platform = forChannel.find((r) => r.scope === 'platform')
          return { channel: ch, effective: gym || platform || null, platform, gym }
        })
        return { ...e, rows: channels }
      })
  }, [events.data, tpls.data, search])

  const onReset = async (row) => {
    if (await confirm({ title: t('notifications.tpl.resetTitle'), description: t('notifications.tpl.resetText'), destructive: true, confirmText: t('notifications.tpl.reset') })) reset.mutate(row.id)
  }

  return (
    <>
      <PageHeader title={t('notifications.tpl.title')} subtitle={t('notifications.tpl.subtitle')} />
      <TextField
        fullWidth size="small" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('notifications.tpl.search')} sx={{ mb: 2, maxWidth: 420 }}
        slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchRoundedIcon fontSize="small" /></InputAdornment> }, htmlInput: { 'aria-label': t('notifications.tpl.search') } }}
      />
      {events.isLoading || tpls.isLoading ? (
        <Stack spacing={2}>{[0, 1, 2].map((i) => <Skeleton key={i} variant="rounded" height={120} />)}</Stack>
      ) : events.isError || tpls.isError ? (
        <ErrorState error={events.error || tpls.error} onRetry={() => { events.refetch(); tpls.refetch() }} />
      ) : groups.length === 0 ? (
        <EmptyState icon={<MarkEmailUnreadRoundedIcon />} title={t('notifications.tpl.empty')} />
      ) : (
        <Stack spacing={2}>
          {groups.map((g) => (
            <Paper key={g.event} variant="outlined" sx={{ borderRadius: 4, overflow: 'hidden' }}>
              <Box sx={{ px: 2.5, py: 1.75, borderBottom: '1px solid', borderColor: 'divider' }}>
                <Typography sx={{ fontWeight: 800 }}>{g.description}</Typography>
                <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>{g.event}</Typography>
              </Box>
              {g.rows.map((r, i) => {
                const e = r.effective
                return (
                  <Stack key={r.channel} direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }} sx={{ px: 2.5, py: 1.5, borderTop: i ? '1px solid' : 'none', borderColor: 'divider' }}>
                    <Chip size="small" label={t(`notifications.channel.${r.channel}`, { defaultValue: r.channel })} sx={{ alignSelf: 'flex-start', minWidth: 72 }} />
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      {e ? (
                        <>
                          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                            <Typography noWrap sx={{ fontWeight: 600, maxWidth: '100%' }}>{e.title}</Typography>
                            <Chip size="small" color={e.scope === 'gym' ? 'primary' : 'default'} variant="outlined" label={e.scope === 'gym' ? t('notifications.tpl.override') : t('notifications.tpl.platformDefault')} />
                            {!e.is_active && <Chip size="small" color="warning" variant="outlined" label={t('notifications.tpl.inactive')} />}
                          </Stack>
                          <Typography variant="body2" color="text.secondary" noWrap>{e.body}</Typography>
                        </>
                      ) : <Typography color="text.disabled">{t('notifications.tpl.noTemplate')}</Typography>}
                    </Box>
                    <Stack direction="row" spacing={1}>
                      {e && (e.editable ? <Button size="small" onClick={() => navigate(`${BASE}/${e.id}`)}>{t('common.edit')}</Button> : <Button size="small" onClick={() => navigate(`${BASE}/${e.id}`)}>{t('notifications.tpl.view')}</Button>)}
                      {e?.scope === 'platform' && !e.editable && <Button size="small" variant="outlined" disabled={customize.isPending} onClick={() => customize.mutate(e.id)}>{t('notifications.tpl.customize')}</Button>}
                      {e?.scope === 'gym' && <Button size="small" color="error" disabled={reset.isPending} onClick={() => onReset(e)}>{t('notifications.tpl.reset')}</Button>}
                      {!e && <Button size="small" variant="outlined" onClick={() => navigate(`${BASE}/new?event=${g.event}&channel=${r.channel}`)}>{t('common.create')}</Button>}
                    </Stack>
                  </Stack>
                )
              })}
            </Paper>
          ))}
        </Stack>
      )}
    </>
  )
}
