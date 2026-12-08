import { useEffect, useState } from 'react'
import { Alert, Box, Button, Paper, Skeleton, Stack, Switch, Table, TableBody, TableCell, TableHead, TableRow, Tooltip, Typography } from '@mui/material'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../app/ToastProvider'
import { PageHeader } from '../../components'
import ErrorState from '../../components/feedback/ErrorState'
import { notificationsApi } from './api'

const k = (e, c) => `${e}|${c}`

/** Events × channels toggle matrix. A channel that has no template / is disabled by the gym is shown but locked. */
export default function PreferencesPage() {
  const { t } = useTranslation()
  const toast = useToast()
  const qc = useQueryClient()
  const q = useQuery({ queryKey: ['notifications', 'preferences'], queryFn: () => notificationsApi.preferences() })
  const [draft, setDraft] = useState({})
  useEffect(() => {
    if (!q.data) return
    const d = {}
    q.data.events.forEach((e) => e.channels.forEach((c) => { d[k(e.event, c.channel)] = c.enabled }))
    setDraft(d)
  }, [q.data])

  const original = {}
  q.data?.events.forEach((e) => e.channels.forEach((c) => { original[k(e.event, c.channel)] = c.enabled }))
  const changed = Object.keys(draft).filter((key) => draft[key] !== original[key])

  const save = useMutation({
    mutationFn: () => notificationsApi.savePreferences(changed.map((key) => { const [event, channel] = key.split('|'); return { event, channel, enabled: draft[key] } })),
    onSuccess: () => { toast.success(t('notifications.prefsSaved')); qc.invalidateQueries({ queryKey: ['notifications', 'preferences'] }) },
    onError: (e) => toast.error(e),
  })

  const channels = q.data?.channels || []
  return (
    <>
      <PageHeader
        title={t('notifications.prefsTitle')} subtitle={t('notifications.prefsSubtitle')}
        actions={<Button variant="contained" disabled={!changed.length || save.isPending} onClick={() => save.mutate()}>{t('common.save')}</Button>}
      />
      {q.isLoading ? <Skeleton variant="rounded" height={320} /> : q.isError ? <ErrorState error={q.error} onRetry={q.refetch} /> : (
        <Stack spacing={2}>
          <Alert severity="info" variant="outlined">{t('notifications.prefsHint')}</Alert>
          <Paper variant="outlined" sx={{ borderRadius: 4, overflow: 'auto' }}>
            <Table size="medium" aria-label={t('notifications.prefsTitle')}>
              <TableHead>
                <TableRow>
                  <TableCell>{t('notifications.event')}</TableCell>
                  {channels.map((c) => <TableCell key={c} align="center" sx={{ width: 96 }}>{t(`notifications.channel.${c}`, { defaultValue: c })}</TableCell>)}
                </TableRow>
              </TableHead>
              <TableBody>
                {q.data.events.map((e) => (
                  <TableRow key={e.event} hover>
                    <TableCell><Typography sx={{ fontWeight: 600 }}>{e.description}</Typography><Typography variant="caption" color="text.disabled">{e.event}</Typography></TableCell>
                    {channels.map((ch) => {
                      const cell = e.channels.find((c) => c.channel === ch)
                      return (
                        <TableCell key={ch} align="center">
                          {cell ? (
                            <Tooltip title={cell.available ? '' : t('notifications.unavailable')}>
                              <Box component="span">
                                <Switch size="small" checked={Boolean(draft[k(e.event, ch)])} disabled={!cell.available} onChange={(ev) => setDraft((d) => ({ ...d, [k(e.event, ch)]: ev.target.checked }))} inputProps={{ 'aria-label': `${e.description} — ${t(`notifications.channel.${ch}`, { defaultValue: ch })}` }} />
                              </Box>
                            </Tooltip>
                          ) : <Typography color="text.disabled">—</Typography>}
                        </TableCell>
                      )
                    })}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Paper>
        </Stack>
      )}
    </>
  )
}
