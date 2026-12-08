import { useState } from 'react'
import { Box, Button, ButtonBase, Chip, InputAdornment, Pagination, Stack, Tab, Tabs, TextField, Typography, alpha, useTheme } from '@mui/material'
import { Grid2 as Grid } from '@mui/material'
import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { Link as RouterLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import SearchRoundedIcon from '@mui/icons-material/SearchRounded'
import RouteRoundedIcon from '@mui/icons-material/RouteRounded'
import GroupRoundedIcon from '@mui/icons-material/GroupRounded'
import PageHeader from '../../../components/display/PageHeader'
import StatusChip from '../../../components/display/StatusChip'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorState from '../../../components/feedback/ErrorState'
import { CardsSkeleton } from '../../../components/feedback/LoadingState'
import { useCan } from '../../../app/AuthProvider'
import useDebounce from '../../../hooks/useDebounce'
import { adminProgramsApi, coachProgramsApi } from '../api'
import '../i18n'

export const PROGRAM_STATUS = {
  draft: { color: 'default', labelKey: 'training.builder.draft' },
  published: { color: 'success', labelKey: 'training.program.published' },
  archived: { color: 'warning', labelKey: 'training.builder.archived' },
}

/** Program library as visual cards. */
export default function ProgramListPage({ admin = false }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const canCreate = useCan('programs.create')
  const resource = admin ? adminProgramsApi : coachProgramsApi
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const debounced = useDebounce(search, 300)
  const q = useQuery({
    queryKey: ['programs', admin, status, debounced, page],
    queryFn: () => resource.list({ page, per_page: 12, search: debounced, filter: { status: status || undefined } }),
    placeholderData: keepPreviousData,
  })
  const palette = [theme.palette.primary.main, theme.palette.secondary.main, '#FF6B4A', '#2EC5FF', '#2ED47A']

  return (
    <Stack spacing={2.5}>
      <PageHeader
        title={t('nav.programs', { defaultValue: 'Programs' })}
        subtitle={t('training.program.subtitle')}
        actions={canCreate && <Button variant="contained" startIcon={<AddRoundedIcon />} component={RouterLink} to="new" sx={{ borderRadius: 999 }}>{t('training.program.new')}</Button>}
      >
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }} sx={{ mt: 1 }}>
          <Tabs value={status} onChange={(_, v) => { setStatus(v); setPage(1) }}>
            <Tab value="" label={t('training.list.all')} />
            <Tab value="published" label={t('training.program.published')} />
            <Tab value="draft" label={t('training.builder.draft')} />
            <Tab value="archived" label={t('training.list.archived')} />
          </Tabs>
          <TextField size="small" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} placeholder={t('training.program.search')} InputProps={{ startAdornment: <InputAdornment position="start"><SearchRoundedIcon /></InputAdornment> }} sx={{ marginInlineStart: { sm: 'auto' }, minWidth: 240 }} />
        </Stack>
      </PageHeader>
      {q.isLoading ? (
        <CardsSkeleton count={6} height={210} />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={q.refetch} />
      ) : !(q.data?.data || []).length ? (
        <EmptyState icon={<RouteRoundedIcon />} title={t('training.program.emptyTitle')} description={t('training.program.emptyText')} action={canCreate ? { label: t('training.program.new'), to: 'new', component: RouterLink } : undefined} />
      ) : (
        <>
          <Grid container spacing={2}>
            {q.data.data.map((p, i) => {
              const c = palette[p.id % palette.length]
              return (
                <Grid key={p.id} size={{ xs: 12, sm: 6, lg: 4 }}>
                  <ButtonBase component={RouterLink} to={String(p.id)} sx={{ display: 'block', width: '100%', textAlign: 'start', borderRadius: 4, overflow: 'hidden', border: `1px solid ${theme.palette.divider}`, bgcolor: 'background.paper', transition: 'transform .15s, box-shadow .15s', '&:hover': { transform: 'translateY(-3px)', boxShadow: theme.shadows[6] } }}>
                    <Box sx={{ height: 104, position: 'relative', background: p.cover_url ? `url(${p.cover_url}) center/cover` : `linear-gradient(135deg, ${alpha(c, 0.9)}, ${alpha(c, 0.35)})` }}>
                      <Typography variant="display3" sx={{ position: 'absolute', insetInlineStart: 16, bottom: 10, color: '#fff', textShadow: '0 2px 12px rgba(0,0,0,.35)' }}>
                        {p.duration_weeks ? t('training.program.weeksShort', { count: p.duration_weeks }) : ''}
                      </Typography>
                      <Box sx={{ position: 'absolute', top: 10, insetInlineEnd: 10 }}><StatusChip status={p.status} map={PROGRAM_STATUS} /></Box>
                    </Box>
                    <Box sx={{ p: 2 }}>
                      <Typography fontWeight={800} noWrap>{p.name}</Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, minHeight: 40, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{p.description || '—'}</Typography>
                      <Stack direction="row" spacing={0.75} sx={{ mt: 1.5, flexWrap: 'wrap', rowGap: 0.75 }}>
                        <Chip size="small" label={t(`training.difficulty.${p.difficulty}`, { defaultValue: p.difficulty })} />
                        {p.goal?.name && <Chip size="small" variant="outlined" label={p.goal.name} />}
                        {p.active_assignments_count > 0 && <Chip size="small" icon={<GroupRoundedIcon />} label={p.active_assignments_count} color="primary" variant="outlined" />}
                      </Stack>
                    </Box>
                  </ButtonBase>
                </Grid>
              )
            })}
          </Grid>
          {q.data.meta?.last_page > 1 && <Stack alignItems="center"><Pagination count={q.data.meta.last_page} page={page} onChange={(_, v) => setPage(v)} /></Stack>}
        </>
      )}
    </Stack>
  )
}
