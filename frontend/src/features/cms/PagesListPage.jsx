import { Button, Chip, Stack, Typography } from '@mui/material'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded'
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded'
import RestoreRoundedIcon from '@mui/icons-material/RestoreRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import ArticleRoundedIcon from '@mui/icons-material/ArticleRounded'
import { DataTable, PageHeader, StatusChip } from '../../components'
import useFormat from '../../hooks/useFormat'
import { useToast } from '../../app/ToastProvider'
import { useAuth } from '../../app/AuthProvider'
import { STATUS_MAP, pagesApi } from './api'
import CmsTabs from './components/CmsTabs'

export const publicPathFor = (page) => (page.type === 'home' || page.slug === 'home' ? '/' : `/${page.slug}`)

/** Public URL of a page for the current gym (adds `?gym=` so it works on any device), plus extra query params. */
export function publicUrlFor(page, gymSlug, extra = {}) {
  const qs = new URLSearchParams({ ...(gymSlug ? { gym: gymSlug } : {}), ...extra }).toString()
  return `${publicPathFor(page)}${qs ? `?${qs}` : ''}`
}

/** `/admin/pages` — website pages table. */
export default function PagesListPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const toast = useToast()
  const qc = useQueryClient()
  const { formatRelative } = useFormat()
  const { user } = useAuth()
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin', 'cms', 'pages'] })
  const run = (p, msg) => p.then(() => { toast.success(msg); refresh() }).catch((e) => toast.error(e))

  const typeOptions = ['page', 'home', 'legal', 'landing'].map((v) => ({ value: v, label: t(`cms.pages.types.${v}`) }))
  return (
    <>
      <PageHeader
        title={t('cms.pages.title')}
        subtitle={t('cms.pages.subtitle')}
        actions={
          <Button variant="contained" startIcon={<AddRoundedIcon />} component={RouterLink} to="new">
            {t('cms.pages.new')}
          </Button>
        }
      >
        <CmsTabs />
      </PageHeader>
      <DataTable
        queryKey={['admin', 'cms', 'pages']}
        fetcher={pagesApi.list}
        defaultSort="-updated_at"
        columns={[
          {
            field: 'title',
            headerName: t('cms.common.title'),
            primary: true,
            render: (r) => (
              <Stack spacing={0.25}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {r.title || t('cms.common.untitled')}
                </Typography>
                <Typography variant="caption" color="text.secondary" dir="ltr" sx={{ textAlign: 'start' }}>
                  {publicPathFor(r)}
                </Typography>
              </Stack>
            ),
          },
          { field: 'type', headerName: t('cms.common.type'), render: (r) => <Chip size="small" variant="outlined" label={t(`cms.pages.types.${r.type}`, { defaultValue: r.type })} /> },
          { field: 'status', headerName: t('cms.common.status'), render: (r) => (r.deleted_at ? <StatusChip status="archived" label={t('cms.common.trashed')} /> : <StatusChip status={r.status} map={STATUS_MAP} />) },
          { field: 'sections_count', headerName: t('cms.pages.sections'), hideOnMobile: true, render: (r) => r.sections_count ?? '—' },
          { field: 'show_in_nav', headerName: t('cms.pages.nav'), hideOnMobile: true, render: (r) => (r.show_in_nav ? t(`cms.pages.locations.${r.nav_location}`, { defaultValue: r.nav_location }) : '—') },
          { field: 'updated_at', headerName: t('common.updatedAt'), sortable: true, hideOnMobile: true, render: (r) => formatRelative(r.updated_at) },
        ]}
        filters={[
          { key: 'status', type: 'select', label: t('cms.common.status'), options: ['draft', 'published', 'archived'].map((v) => ({ value: v, label: t(`cms.statuses.${v}`) })) },
          { key: 'type', type: 'select', label: t('cms.common.type'), options: typeOptions },
          { key: 'trashed', type: 'boolean', label: t('cms.common.withTrashed'), toParams: (v) => (String(v) === '1' ? { trashed: 1 } : {}) },
        ]}
        rowActions={(row) => [
          { key: 'edit', label: t('common.edit'), icon: <EditRoundedIcon fontSize="small" />, onClick: () => navigate(String(row.id)), hidden: Boolean(row.deleted_at) },
          { key: 'view', label: t('cms.common.viewLive'), icon: <OpenInNewRoundedIcon fontSize="small" />, onClick: () => window.open(publicUrlFor(row, user?.gym?.slug), '_blank', 'noopener'), hidden: !row.is_live },
          { key: 'dup', label: t('cms.pages.duplicate'), icon: <ContentCopyRoundedIcon fontSize="small" />, onClick: () => run(pagesApi.duplicate(row.id), t('cms.pages.duplicated')), hidden: Boolean(row.deleted_at) },
          { key: 'restore', label: t('common.restore'), icon: <RestoreRoundedIcon fontSize="small" />, onClick: () => run(pagesApi.restore(row.id), t('cms.common.restored')), hidden: !row.deleted_at },
          { key: 'delete', label: t('common.delete'), color: 'error', divider: true, icon: <DeleteOutlineRoundedIcon fontSize="small" />, hidden: Boolean(row.deleted_at), confirm: { destructive: true, title: t('cms.pages.deleteConfirm'), description: row.title }, onClick: () => run(pagesApi.remove(row.id), t('cms.common.deleted')) },
        ]}
        onRowClick={(row) => !row.deleted_at && navigate(String(row.id))}
        emptyState={{ icon: <ArticleRoundedIcon />, title: t('cms.pages.empty'), description: t('cms.pages.emptyText'), action: { label: t('cms.pages.new'), onClick: () => navigate('new') } }}
      />
    </>
  )
}
