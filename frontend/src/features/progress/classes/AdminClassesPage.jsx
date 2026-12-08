import { useState } from 'react'
import { Box, Button, Chip, Grid2 as Grid, IconButton, Menu, MenuItem, Stack, Typography, alpha } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import MoreVertRoundedIcon from '@mui/icons-material/MoreVertRounded'
import EventRepeatRoundedIcon from '@mui/icons-material/EventRepeatRounded'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import PageHeader from '../../../components/display/PageHeader'
import SectionCard from '../../../components/display/SectionCard'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorState from '../../../components/feedback/ErrorState'
import { CardsSkeleton } from '../../../components/feedback/LoadingState'
import { useConfirm } from '../../../app/ConfirmProvider'
import { useToast } from '../../../app/ToastProvider'
import { adminClassesApi } from '../api'
import ClassDialog from './ClassDialog'
import SessionsDialog from './SessionsDialog'
import '../i18n'

/** Admin: class CRUD + sessions management. */
export default function AdminClassesPage() {
  const { t } = useTranslation()
  const toast = useToast()
  const confirm = useConfirm()
  const qc = useQueryClient()
  const [dialog, setDialog] = useState({ open: false, cls: null })
  const [sessions, setSessions] = useState(null)
  const [menu, setMenu] = useState({ el: null, cls: null })
  const q = useQuery({ queryKey: ['progress', 'classes', 'list'], queryFn: () => adminClassesApi.list({ per_page: 100 }) })
  const rows = q.data?.data || []
  const remove = async (c) => {
    if (!(await confirm({ title: t('progress.classes.deleteTitle'), description: c.name, destructive: true }))) return
    try { await adminClassesApi.remove(c.id); toast.success(t('progress.classes.deleted')); qc.invalidateQueries({ queryKey: ['progress', 'classes'] }) } catch (e) { toast.error(e) }
  }
  const edit = async (c) => {
    try { setDialog({ open: true, cls: await adminClassesApi.get(c.id) }) } catch (e) { toast.error(e) }
  }
  const newBtn = <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setDialog({ open: true, cls: null })}>{t('progress.classes.new')}</Button>
  return (
    <Stack spacing={3}>
      <PageHeader title={t('progress.classes.adminTitle')} subtitle={t('progress.classes.adminSubtitle')} actions={newBtn} />
      {q.isLoading ? <CardsSkeleton count={3} /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : rows.length === 0 ? (
        <SectionCard variant="sunken"><EmptyState icon={<EventRepeatRoundedIcon />} title={t('progress.classes.emptyTitle')} description={t('progress.classes.emptyText')} action={{ label: t('progress.classes.new'), onClick: () => setDialog({ open: true, cls: null }) }} /></SectionCard>
      ) : (
        <Grid container spacing={2}>
          {rows.map((c) => (
            <Grid key={c.id} size={{ xs: 12, md: 6, xl: 4 }}>
              <SectionCard sx={{ height: '100%', opacity: c.is_active ? 1 : 0.65, borderInlineStart: `4px solid ${c.color || 'transparent'}` }}>
                <Stack spacing={1.5}>
                  <Stack direction="row" alignItems="flex-start" spacing={1}>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="h5">{c.name}</Typography>
                      <Typography variant="caption" color="text.secondary">{[c.coach?.name, c.location].filter(Boolean).join(' · ')}</Typography>
                    </Box>
                    <IconButton size="small" aria-label={t('common.more')} onClick={(e) => setMenu({ el: e.currentTarget, cls: c })}><MoreVertRoundedIcon /></IconButton>
                  </Stack>
                  <Stack direction="row" spacing={0.75} useFlexGap flexWrap="wrap">
                    <Chip size="small" label={t('progress.classes.spots', { count: c.capacity })} />
                    <Chip size="small" label={`${c.duration_minutes} ${t('progress.calendar.min')}`} />
                    <Chip size="small" variant="outlined" sx={{ bgcolor: alpha(c.color || '#888888', 0.12) }} label={t('progress.classes.upcoming', { count: c.upcoming_sessions_count ?? 0 })} />
                    {!c.is_active && <Chip size="small" label={t('progress.inactive')} />}
                  </Stack>
                  <Button size="small" variant="outlined" startIcon={<EventRepeatRoundedIcon />} sx={{ alignSelf: 'flex-start' }} onClick={() => setSessions(c)}>{t('progress.classes.manageSessions')}</Button>
                </Stack>
              </SectionCard>
            </Grid>
          ))}
        </Grid>
      )}
      <Menu anchorEl={menu.el} open={Boolean(menu.el)} onClose={() => setMenu({ el: null, cls: null })}>
        <MenuItem onClick={() => { const c = menu.cls; setMenu({ el: null, cls: null }); edit(c) }}>{t('common.edit')}</MenuItem>
        <MenuItem sx={{ color: 'error.main' }} onClick={() => { const c = menu.cls; setMenu({ el: null, cls: null }); remove(c) }}>{t('common.delete')}</MenuItem>
      </Menu>
      <ClassDialog open={dialog.open} cls={dialog.cls} onClose={() => setDialog({ open: false, cls: null })} />
      <SessionsDialog cls={sessions} onClose={() => setSessions(null)} />
    </Stack>
  )
}
