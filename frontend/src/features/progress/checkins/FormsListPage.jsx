import { useState } from 'react'
import { Box, Button, Chip, Grid2 as Grid, IconButton, Menu, MenuItem, Stack, Typography } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import MoreVertRoundedIcon from '@mui/icons-material/MoreVertRounded'
import FactCheckRoundedIcon from '@mui/icons-material/FactCheckRounded'
import GroupAddRoundedIcon from '@mui/icons-material/GroupAddRounded'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import PageHeader from '../../../components/display/PageHeader'
import SectionCard from '../../../components/display/SectionCard'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorState from '../../../components/feedback/ErrorState'
import { CardsSkeleton } from '../../../components/feedback/LoadingState'
import { useConfirm } from '../../../app/ConfirmProvider'
import { useToast } from '../../../app/ToastProvider'
import { checkInFormsApi } from '../api'
import AssignDialog from './AssignDialog'
import '../i18n'

export default function FormsListPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const toast = useToast()
  const confirm = useConfirm()
  const qc = useQueryClient()
  const [assigning, setAssigning] = useState(null)
  const [menu, setMenu] = useState({ el: null, form: null })
  const q = useQuery({ queryKey: ['progress', 'forms'], queryFn: () => checkInFormsApi.list({ per_page: 50 }) })
  const forms = q.data?.data || []
  const refresh = () => qc.invalidateQueries({ queryKey: ['progress', 'forms'] })

  const duplicate = async (f) => {
    try { const c = await checkInFormsApi.duplicate(f.id); toast.success(t('progress.checkins.duplicated')); refresh(); navigate(`${c.id}/edit`) } catch (e) { toast.error(e) }
  }
  const remove = async (f) => {
    if (!(await confirm({ title: t('progress.checkins.deleteFormTitle'), description: f.name, destructive: true }))) return
    try { await checkInFormsApi.remove(f.id); toast.success(t('progress.checkins.formDeleted')); refresh() } catch (e) { toast.error(e) }
  }
  const newBtn = <Button variant="contained" startIcon={<AddRoundedIcon />} component={RouterLink} to="new">{t('progress.checkins.newForm')}</Button>

  return (
    <Stack spacing={3}>
      <PageHeader title={t('progress.checkins.formsTitle')} subtitle={t('progress.checkins.formsSubtitle')} actions={newBtn} />
      {q.isLoading ? <CardsSkeleton count={3} /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : forms.length === 0 ? (
        <SectionCard variant="sunken"><EmptyState icon={<FactCheckRoundedIcon />} title={t('progress.checkins.formsEmptyTitle')} description={t('progress.checkins.formsEmptyText')} action={{ label: t('progress.checkins.newForm'), to: 'new', component: RouterLink }} /></SectionCard>
      ) : (
        <Grid container spacing={2}>
          {forms.map((f) => (
            <Grid key={f.id} size={{ xs: 12, md: 6, xl: 4 }}>
              <SectionCard interactive onClick={() => navigate(`${f.id}/edit`)} sx={{ height: '100%' }}>
                <Stack spacing={1.5}>
                  <Stack direction="row" alignItems="flex-start" spacing={1}>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="h5">{f.name}</Typography>
                      {f.description && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }} noWrap>{f.description}</Typography>}
                    </Box>
                    <IconButton size="small" aria-label={t('common.more')} onClick={(e) => { e.stopPropagation(); setMenu({ el: e.currentTarget, form: f }) }}><MoreVertRoundedIcon /></IconButton>
                  </Stack>
                  <Stack direction="row" spacing={0.75} useFlexGap flexWrap="wrap">
                    <Chip size="small" label={t(`progress.checkins.freq.${f.frequency}`)} color="primary" variant="outlined" />
                    <Chip size="small" label={t('progress.checkins.questionsCount', { count: f.questions_count ?? 0 })} />
                    <Chip size="small" label={t('progress.checkins.playersCount', { count: f.assignments_count ?? 0 })} />
                    {!f.is_active && <Chip size="small" label={t('progress.inactive')} />}
                  </Stack>
                  <Button size="small" startIcon={<GroupAddRoundedIcon />} sx={{ alignSelf: 'flex-start' }} onClick={(e) => { e.stopPropagation(); setAssigning(f) }}>{t('progress.checkins.assign')}</Button>
                </Stack>
              </SectionCard>
            </Grid>
          ))}
        </Grid>
      )}
      <Menu anchorEl={menu.el} open={Boolean(menu.el)} onClose={() => setMenu({ el: null, form: null })}>
        <MenuItem onClick={() => { const f = menu.form; setMenu({ el: null, form: null }); navigate(`${f.id}/edit`) }}>{t('common.edit')}</MenuItem>
        <MenuItem onClick={() => { const f = menu.form; setMenu({ el: null, form: null }); duplicate(f) }}>{t('progress.checkins.duplicate')}</MenuItem>
        <MenuItem sx={{ color: 'error.main' }} onClick={() => { const f = menu.form; setMenu({ el: null, form: null }); remove(f) }}>{t('common.delete')}</MenuItem>
      </Menu>
      <AssignDialog form={assigning} onClose={() => setAssigning(null)} />
    </Stack>
  )
}
