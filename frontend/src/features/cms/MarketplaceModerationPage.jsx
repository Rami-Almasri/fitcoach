import { useState } from 'react'
import { Avatar, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Rating, Stack, Tab, Tabs, TextField, Typography } from '@mui/material'
import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded'
import CancelRoundedIcon from '@mui/icons-material/CancelRounded'
import FitnessCenterRoundedIcon from '@mui/icons-material/FitnessCenterRounded'
import RateReviewRoundedIcon from '@mui/icons-material/RateReviewRounded'
import { DataTable, PageHeader, StatusChip } from '../../components'
import useFormat from '../../hooks/useFormat'
import { useToast } from '../../app/ToastProvider'
import { STATUS_MAP, moderationApi } from './api'
import CmsTabs from './components/CmsTabs'

function RejectDialog({ target, onClose, onConfirm }) {
  const { t } = useTranslation()
  const [reason, setReason] = useState('')
  return (
    <Dialog open={Boolean(target)} onClose={onClose} maxWidth="xs" fullWidth TransitionProps={{ onExited: () => setReason('') }}>
      <DialogTitle>{t('cms.marketplace.reject')}</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {target?.label}
        </Typography>
        <TextField autoFocus fullWidth multiline minRows={3} label={t('cms.marketplace.reason')} helperText={t('cms.marketplace.reasonHelp')} value={reason} onChange={(e) => setReason(e.target.value)} inputProps={{ maxLength: 500 }} required />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t('common.cancel')}</Button>
        <Button color="error" variant="contained" disabled={!reason.trim()} onClick={() => onConfirm(reason.trim())}>
          {t('cms.marketplace.reject')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

/** `/admin/marketplace-moderation` — approve / reject marketplace programs and reviews. */
export default function MarketplaceModerationPage() {
  const { t } = useTranslation()
  const toast = useToast()
  const qc = useQueryClient()
  const { formatCurrency, formatRelative } = useFormat()
  const [tab, setTab] = useState(0)
  const [rejecting, setRejecting] = useState(null)

  const moderate = (kind, id, action, reason) =>
    (kind === 'listing' ? moderationApi.moderateListing : moderationApi.moderateReview)(id, action, reason)
      .then(() => {
        toast.success(action === 'approve' ? t('cms.marketplace.approved') : t('cms.marketplace.rejected'))
        qc.invalidateQueries({ queryKey: ['admin', 'marketplace'] })
      })
      .catch((e) => toast.error(e))

  const actions = (kind, row, label, pending) => [
    { key: 'approve', label: t('cms.marketplace.approve'), icon: <CheckCircleRoundedIcon fontSize="small" color="success" />, hidden: !pending, onClick: () => moderate(kind, row.id, 'approve') },
    { key: 'reject', label: t('cms.marketplace.reject'), color: 'error', icon: <CancelRoundedIcon fontSize="small" />, hidden: !pending, onClick: () => setRejecting({ kind, id: row.id, label }) },
  ]

  return (
    <>
      <PageHeader title={t('cms.marketplace.title')} subtitle={t('cms.marketplace.subtitle')}>
        <CmsTabs />
      </PageHeader>
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
        <Tab icon={<FitnessCenterRoundedIcon fontSize="small" />} iconPosition="start" label={t('cms.marketplace.listings')} />
        <Tab icon={<RateReviewRoundedIcon fontSize="small" />} iconPosition="start" label={t('cms.marketplace.reviews')} />
      </Tabs>
      {tab === 0 ? (
        <DataTable
          urlKey="listings"
          queryKey={['admin', 'marketplace', 'listings']}
          fetcher={moderationApi.listings.list}
          defaultSort="-updated_at"
          columns={[
            {
              field: 'title',
              headerName: t('cms.marketplace.listing'),
              primary: true,
              render: (r) => (
                <Stack direction="row" spacing={1.5} alignItems="center">
                  <Avatar variant="rounded" src={r.cover_url || undefined} alt="" sx={{ width: 56, height: 40, borderRadius: 1.5 }}>
                    <FitnessCenterRoundedIcon fontSize="small" />
                  </Avatar>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                      {r.title}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {r.coach?.name}
                    </Typography>
                  </Box>
                </Stack>
              ),
            },
            { field: 'price', headerName: t('cms.marketplace.price'), sortable: true, render: (r) => (Number(r.price) > 0 ? formatCurrency(r.price, r.currency) : '—') },
            { field: 'status', headerName: t('cms.common.status'), render: (r) => <StatusChip status={r.status} map={STATUS_MAP} /> },
            { field: 'sales_count', headerName: t('cms.marketplace.sales'), sortable: true, hideOnMobile: true },
            { field: 'rating_avg', headerName: t('cms.marketplace.rating'), sortable: true, hideOnMobile: true, render: (r) => (r.rating_count ? `${r.rating_avg} (${r.rating_count})` : '—') },
            { field: 'updated_at', headerName: t('common.updatedAt'), sortable: true, hideOnMobile: true, render: (r) => formatRelative(r.updated_at) },
          ]}
          filters={[{ key: 'status', type: 'select', label: t('cms.common.status'), options: ['pending_review', 'published', 'rejected', 'draft', 'archived'].map((v) => ({ value: v, label: t(`cms.statuses.${v}`) })) }]}
          rowActions={(row) => actions('listing', row, row.title, row.status === 'pending_review')}
          emptyState={{ icon: <FitnessCenterRoundedIcon />, title: t('cms.marketplace.emptyListings') }}
        />
      ) : (
        <DataTable
          urlKey="reviews"
          queryKey={['admin', 'marketplace', 'reviews']}
          fetcher={moderationApi.reviews.list}
          defaultSort="-created_at"
          columns={[
            {
              field: 'body',
              headerName: t('cms.marketplace.reviews'),
              primary: true,
              render: (r) => (
                <Box sx={{ maxWidth: 460 }}>
                  <Rating value={r.rating} readOnly size="small" />
                  {r.title && (
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {r.title}
                    </Typography>
                  )}
                  <Typography variant="caption" color="text.secondary" component="p" sx={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {r.body}
                  </Typography>
                </Box>
              ),
            },
            { field: 'listing', headerName: t('cms.marketplace.listing'), hideOnMobile: true, render: (r) => r.listing?.title || '—' },
            { field: 'user', headerName: t('cms.marketplace.reviewer'), hideOnMobile: true, render: (r) => r.user?.name || '—' },
            { field: 'status', headerName: t('cms.common.status'), render: (r) => <StatusChip status={r.status} map={STATUS_MAP} /> },
            { field: 'created_at', headerName: t('common.createdAt'), sortable: true, hideOnMobile: true, render: (r) => formatRelative(r.created_at) },
          ]}
          filters={[
            { key: 'status', type: 'select', label: t('cms.common.status'), options: ['pending', 'approved', 'rejected'].map((v) => ({ value: v, label: t(`cms.statuses.${v}`) })) },
            { key: 'rating', type: 'select', label: t('cms.marketplace.rating'), options: [5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: '★'.repeat(n) })) },
          ]}
          rowActions={(row) => actions('review', row, row.title || row.body, row.status === 'pending')}
          emptyState={{ icon: <RateReviewRoundedIcon />, title: t('cms.marketplace.emptyReviews') }}
        />
      )}
      <RejectDialog
        target={rejecting}
        onClose={() => setRejecting(null)}
        onConfirm={(reason) => {
          moderate(rejecting.kind, rejecting.id, 'reject', reason)
          setRejecting(null)
        }}
      />
    </>
  )
}
