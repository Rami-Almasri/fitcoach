import { useState } from 'react'
import { Avatar, Box, Button, Stack, Typography } from '@mui/material'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded'
import RestoreRoundedIcon from '@mui/icons-material/RestoreRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import EditNoteRoundedIcon from '@mui/icons-material/EditNoteRounded'
import LocalOfferRoundedIcon from '@mui/icons-material/LocalOfferRounded'
import { DataTable, PageHeader, StatusChip } from '../../components'
import useFormat from '../../hooks/useFormat'
import { useToast } from '../../app/ToastProvider'
import { useAuth } from '../../app/AuthProvider'
import { STATUS_MAP, blogCategoriesApi, postsApi } from './api'
import CmsTabs from './components/CmsTabs'
import TaxonomyDialog from './components/TaxonomyDialog'

/** `/admin/blog` — blog posts table. */
export default function BlogListPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const toast = useToast()
  const qc = useQueryClient()
  const { user } = useAuth()
  const { formatDate, formatNumber } = useFormat()
  const [taxOpen, setTaxOpen] = useState(false)
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin', 'cms', 'posts'] })
  const run = (p, msg) => p.then(() => { toast.success(msg); refresh() }).catch((e) => toast.error(e))
  const liveUrl = (row) => `/blog/${row.slug}${user?.gym?.slug ? `?gym=${user.gym.slug}` : ''}`

  return (
    <>
      <PageHeader
        title={t('cms.blog.title')}
        subtitle={t('cms.blog.subtitle')}
        actions={
          <Stack direction="row" spacing={1}>
            <Button color="inherit" startIcon={<LocalOfferRoundedIcon />} onClick={() => setTaxOpen(true)}>
              {t('cms.blog.manageTaxonomies')}
            </Button>
            <Button variant="contained" startIcon={<AddRoundedIcon />} component={RouterLink} to="new">
              {t('cms.blog.new')}
            </Button>
          </Stack>
        }
      >
        <CmsTabs />
      </PageHeader>
      <DataTable
        queryKey={['admin', 'cms', 'posts']}
        fetcher={postsApi.list}
        defaultSort="-created_at"
        columns={[
          {
            field: 'title',
            headerName: t('cms.common.title'),
            primary: true,
            render: (r) => (
              <Stack direction="row" spacing={1.5} alignItems="center">
                <Avatar variant="rounded" src={r.cover_url || undefined} alt="" sx={{ width: 56, height: 40, borderRadius: 1.5 }}>
                  <EditNoteRoundedIcon fontSize="small" />
                </Avatar>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                    {r.title}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {[r.category?.name, r.author?.name].filter(Boolean).join(' · ')}
                  </Typography>
                </Box>
              </Stack>
            ),
          },
          { field: 'status', headerName: t('cms.common.status'), render: (r) => (r.deleted_at ? <StatusChip status="archived" label={t('cms.common.trashed')} /> : <StatusChip status={r.effective_status || r.status} map={STATUS_MAP} />) },
          { field: 'published_at', headerName: t('cms.common.publishedAt'), sortable: true, hideOnMobile: true, render: (r) => (r.published_at ? formatDate(r.published_at) : '—') },
          { field: 'views_count', headerName: t('cms.blog.views'), sortable: true, hideOnMobile: true, render: (r) => formatNumber(r.views_count || 0) },
        ]}
        filters={[
          { key: 'status', type: 'select', label: t('cms.common.status'), options: ['draft', 'scheduled', 'published', 'archived'].map((v) => ({ value: v, label: t(`cms.statuses.${v}`) })) },
          { key: 'category_id', type: 'asyncSelect', label: t('cms.common.category'), fetcher: (s) => blogCategoriesApi.list({ search: s, per_page: 20 }), mapOption: (c) => ({ value: c.id, label: c.name }) },
          { key: 'trashed', type: 'boolean', label: t('cms.common.withTrashed'), toParams: (v) => (String(v) === '1' ? { trashed: 1 } : {}) },
        ]}
        rowActions={(row) => [
          { key: 'edit', label: t('common.edit'), icon: <EditRoundedIcon fontSize="small" />, onClick: () => navigate(String(row.id)), hidden: Boolean(row.deleted_at) },
          { key: 'view', label: t('cms.common.viewLive'), icon: <OpenInNewRoundedIcon fontSize="small" />, onClick: () => window.open(liveUrl(row), '_blank', 'noopener'), hidden: (row.effective_status || row.status) !== 'published' || Boolean(row.deleted_at) },
          { key: 'restore', label: t('common.restore'), icon: <RestoreRoundedIcon fontSize="small" />, onClick: () => run(postsApi.restore(row.id), t('cms.common.restored')), hidden: !row.deleted_at },
          { key: 'delete', label: t('common.delete'), color: 'error', divider: true, icon: <DeleteOutlineRoundedIcon fontSize="small" />, hidden: Boolean(row.deleted_at), confirm: { destructive: true, title: t('cms.blog.deleteConfirm'), description: row.title }, onClick: () => run(postsApi.remove(row.id), t('cms.common.deleted')) },
        ]}
        onRowClick={(row) => !row.deleted_at && navigate(String(row.id))}
        emptyState={{ icon: <EditNoteRoundedIcon />, title: t('cms.blog.empty'), description: t('cms.blog.emptyText'), action: { label: t('cms.blog.new'), onClick: () => navigate('new') } }}
      />
      <TaxonomyDialog open={taxOpen} onClose={() => setTaxOpen(false)} />
    </>
  )
}
