import { useMemo, useState } from 'react'
import { Alert, Box, Button, Chip, Dialog, DialogContent, IconButton, Menu, MenuItem, Stack, Typography, alpha, useTheme } from '@mui/material'
import AddAPhotoRoundedIcon from '@mui/icons-material/AddAPhotoRounded'
import PhotoLibraryRoundedIcon from '@mui/icons-material/PhotoLibraryRounded'
import LockRoundedIcon from '@mui/icons-material/LockRounded'
import PeopleAltRoundedIcon from '@mui/icons-material/PeopleAltRounded'
import BusinessRoundedIcon from '@mui/icons-material/BusinessRounded'
import DeleteRoundedIcon from '@mui/icons-material/DeleteRounded'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import SectionCard from '../../../components/display/SectionCard'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorState from '../../../components/feedback/ErrorState'
import { CardsSkeleton } from '../../../components/feedback/LoadingState'
import { useConfirm } from '../../../app/ConfirmProvider'
import { useToast } from '../../../app/ToastProvider'
import useFormat from '../../../hooks/useFormat'
import { photosApi } from '../api'
import ComparePanel from './ComparePanel'
import UploadPhotoDialog from './UploadPhotoDialog'
import { POSES, VISIBILITIES, poseLabel } from './poses'
import '../i18n'

const VIS_ICON = { private: LockRoundedIcon, coach: PeopleAltRoundedIcon, gym: BusinessRoundedIcon }

function VisibilityChip({ photo, editable, onChange }) {
  const { t } = useTranslation()
  const [anchor, setAnchor] = useState(null)
  const Icon = VIS_ICON[photo.visibility] || LockRoundedIcon
  const chip = (
    <Chip size="small" icon={<Icon />} label={t(`progress.photos.vis.${photo.visibility}`)} onClick={editable ? (e) => { e.stopPropagation(); setAnchor(e.currentTarget) } : undefined}
      sx={{ bgcolor: (th) => alpha(th.palette.common.black, 0.6), color: 'common.white', '& .MuiChip-icon': { color: 'inherit' }, backdropFilter: 'blur(6px)' }} />
  )
  if (!editable) return chip
  return (
    <>
      {chip}
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
        {VISIBILITIES.map((v) => (
          <MenuItem key={v} selected={v === photo.visibility} onClick={() => { setAnchor(null); if (v !== photo.visibility) onChange(v) }}>{t(`progress.photos.vis.${v}`)}</MenuItem>
        ))}
      </Menu>
    </>
  )
}

/**
 * Photo grid by date + pose filter, upload, visibility, delete, comparison.
 * `base` is `/player` or `/coach/players/{id}`. `owner` enables upload/visibility/delete (player only).
 */
export default function PhotosPanel({ base, owner = false }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const { formatDate, formatWeight } = useFormat()
  const toast = useToast()
  const confirm = useConfirm()
  const qc = useQueryClient()
  const api = useMemo(() => photosApi(base), [base])
  const [pose, setPose] = useState('')
  const [upload, setUpload] = useState(false)
  const [view, setView] = useState(null)

  const q = useQuery({ queryKey: ['progress', 'photos', base], queryFn: () => api.list({ per_page: 100, sort: '-taken_on' }) })
  const all = q.data?.data || []
  const shown = pose ? all.filter((p) => p.pose === pose) : all
  const groups = useMemo(() => {
    const m = new Map()
    shown.forEach((p) => m.set(p.taken_on, [...(m.get(p.taken_on) || []), p]))
    return [...m.entries()]
  }, [shown])

  const refresh = () => qc.invalidateQueries({ queryKey: ['progress', 'photos'] })
  const setVisibility = async (p, visibility) => {
    try { await api.update(p.id, { visibility }); toast.success(t('progress.photos.visibilityUpdated')); refresh() } catch (e) { toast.error(e) }
  }
  const remove = async (p) => {
    if (!(await confirm({ title: t('progress.photos.deleteTitle'), description: t('progress.photos.deleteText'), destructive: true }))) return
    try { await api.remove(p.id); toast.success(t('progress.photos.deleted')); setView(null); refresh() } catch (e) { toast.error(e) }
  }

  const uploadBtn = owner && <Button variant="contained" startIcon={<AddAPhotoRoundedIcon />} onClick={() => setUpload(true)}>{t('progress.photos.upload')}</Button>

  return (
    <Stack spacing={2.5}>
      <Alert severity="info" variant="outlined" icon={<LockRoundedIcon />}>{owner ? t('progress.photos.privacy') : t('progress.photos.coachPrivacy')}</Alert>
      <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between" flexWrap="wrap" useFlexGap>
        <Stack direction="row" spacing={0.75} useFlexGap flexWrap="wrap" role="group" aria-label={t('progress.photos.poseLabel')}>
          <Chip label={t('progress.photos.allPoses')} onClick={() => setPose('')} color={!pose ? 'primary' : 'default'} variant={!pose ? 'filled' : 'outlined'} />
          {POSES.map((p) => <Chip key={p} label={t(`progress.photos.pose.${p}`)} onClick={() => setPose(pose === p ? '' : p)} color={pose === p ? 'primary' : 'default'} variant={pose === p ? 'filled' : 'outlined'} />)}
        </Stack>
        {uploadBtn}
      </Stack>

      {q.isLoading ? <CardsSkeleton count={4} /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : all.length === 0 ? (
        <SectionCard variant="sunken">
          <EmptyState icon={<PhotoLibraryRoundedIcon />} title={t('progress.photos.emptyTitle')} description={owner ? t('progress.photos.emptyText') : t('progress.photos.coachEmptyText')} action={owner ? { label: t('progress.photos.upload'), onClick: () => setUpload(true) } : undefined} />
        </SectionCard>
      ) : (
        <>
          <ComparePanel api={api} photos={all} />
          {groups.length === 0 && <Typography color="text.secondary">{t('progress.photos.noneForPose')}</Typography>}
          {groups.map(([date, items]) => (
            <Box key={date}>
              <Typography variant="eyebrow" color="text.secondary" sx={{ mb: 1, display: 'block' }}>{formatDate(date, { dateStyle: 'long' })}</Typography>
              <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(3, 1fr)', md: 'repeat(4, 1fr)', lg: 'repeat(5, 1fr)' } }}>
                {items.map((p) => (
                  <Box key={p.id} sx={{ position: 'relative', borderRadius: 3, overflow: 'hidden', border: `1px solid ${theme.fc.border}`, aspectRatio: '3 / 4', bgcolor: 'action.hover' }}>
                    <Box component="button" type="button" onClick={() => setView(p)} aria-label={`${poseLabel(t, p)} ${formatDate(p.taken_on)}`}
                      sx={{ all: 'unset', cursor: 'zoom-in', display: 'block', width: '100%', height: '100%', '&:focus-visible': { boxShadow: theme.fc.focusRing } }}>
                      <Box component="img" loading="lazy" src={p.thumbnail_url || p.url} alt="" sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                    </Box>
                    <Box sx={{ position: 'absolute', top: 8, insetInlineStart: 8 }}><VisibilityChip photo={p} editable={owner} onChange={(v) => setVisibility(p, v)} /></Box>
                    <Box sx={{ position: 'absolute', bottom: 0, insetInline: 0, p: 1, color: 'common.white', background: 'linear-gradient(transparent, rgba(0,0,0,.7))', pointerEvents: 'none' }}>
                      <Typography variant="caption" sx={{ fontWeight: 700 }}>{poseLabel(t, p)}{p.weight_kg ? ` · ${formatWeight(p.weight_kg, 'kg')}` : ''}</Typography>
                    </Box>
                  </Box>
                ))}
              </Box>
            </Box>
          ))}
        </>
      )}

      <Dialog open={Boolean(view)} onClose={() => setView(null)} maxWidth="sm" fullWidth>
        {view && (
          <DialogContent sx={{ p: 0, position: 'relative' }}>
            <IconButton aria-label={t('common.close')} onClick={() => setView(null)} sx={{ position: 'absolute', top: 8, insetInlineEnd: 8, bgcolor: alpha('#000', 0.5), color: 'common.white', '&:hover': { bgcolor: alpha('#000', 0.7) } }}><CloseRoundedIcon /></IconButton>
            <Box component="img" src={view.url} alt={poseLabel(t, view)} sx={{ width: '100%', display: 'block', maxHeight: '75vh', objectFit: 'contain', bgcolor: 'common.black' }} />
            <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ p: 2 }} spacing={1}>
              <Box>
                <Typography variant="subtitle2">{poseLabel(t, view)} · {formatDate(view.taken_on, { dateStyle: 'medium' })}</Typography>
                {view.weight_kg && <Typography variant="caption" color="text.secondary">{formatWeight(view.weight_kg, 'kg')}</Typography>}
                {view.notes && <Typography variant="body2" color="text.secondary">{view.notes}</Typography>}
              </Box>
              {owner && <Button color="error" startIcon={<DeleteRoundedIcon />} onClick={() => remove(view)}>{t('common.delete')}</Button>}
            </Stack>
          </DialogContent>
        )}
      </Dialog>
      {owner && <UploadPhotoDialog open={upload} onClose={() => setUpload(false)} api={api} />}
    </Stack>
  )
}
