import { useState } from 'react'
import {
  Box, Button, Card, Chip, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Skeleton, Stack, Tab, Tabs, TextField, Tooltip, Typography, alpha, useTheme,
} from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import StarRoundedIcon from '@mui/icons-material/StarRounded'
import StarOutlineRoundedIcon from '@mui/icons-material/StarOutlineRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import PlayCircleRoundedIcon from '@mui/icons-material/PlayCircleRounded'
import CollectionsRoundedIcon from '@mui/icons-material/CollectionsRounded'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { EmptyState, ErrorState } from '../../../../components'
import { FormFileUpload, FormSelect, FormSwitch, FormTextField, FormTranslatableField, useServerErrors } from '../../../../components/form'
import { useConfirm } from '../../../../app/ConfirmProvider'
import { useToast } from '../../../../app/ToastProvider'
import { adminExercisesApi } from '../../lib/api'
import SortableList from '../../components/SortableList'
import { embedUrlFor } from './videoEmbed'

const TYPES = ['video', 'image', 'animation']

function AddMediaDialog({ exerciseId, open, onClose, onAdded }) {
  const { t } = useTranslation()
  const [source, setSource] = useState('upload')
  const { control, handleSubmit, setError, watch, reset } = useForm({ defaultValues: { type: 'video', file: null, external_url: '', caption: { en: '', ar: '' }, is_primary: false } })
  const onServerError = useServerErrors(setError)
  const mutation = useMutation({
    mutationFn: (v) => {
      const payload = { type: v.type, caption: v.caption, is_primary: v.is_primary }
      if (source === 'upload') payload.file = v.file
      else payload.external_url = v.external_url
      return adminExercisesApi.media.create(exerciseId, payload)
    },
    onSuccess: () => {
      reset()
      onAdded()
    },
    onError: onServerError,
  })
  const url = watch('external_url')
  const type = watch('type')
  const embed = source === 'url' ? embedUrlFor(url) : null
  const accept = type === 'image' ? 'image/png,image/jpeg,image/webp' : type === 'animation' ? 'image/gif,image/webp,video/mp4,video/webm' : 'video/mp4,video/webm,video/quicktime'

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit((v) => mutation.mutate(v))} noValidate>
        <DialogTitle>{t('exercises.admin.media.add')}</DialogTitle>
        <DialogContent>
          <Tabs value={source} onChange={(_, v) => setSource(v)} sx={{ mb: 2 }}>
            <Tab value="upload" label={t('exercises.admin.media.upload')} />
            <Tab value="url" label={t('exercises.admin.media.external')} />
          </Tabs>
          <Stack spacing={2}>
            <FormSelect name="type" control={control} label={t('exercises.admin.media.type')} options={TYPES.map((x) => ({ value: x, label: t(`exercises.admin.media.types.${x}`) }))} />
            {source === 'upload' ? (
              <FormFileUpload name="file" control={control} label={t('exercises.admin.media.file')} accept={accept} maxSize={50 * 1024 * 1024} required />
            ) : (
              <>
                <FormTextField name="external_url" control={control} label={t('exercises.admin.media.url')} placeholder="https://youtu.be/…" required helperText={t('exercises.admin.fields.videoUrlHelp')} slotProps={{ htmlInput: { dir: 'ltr' } }} />
                {embed && <Box component="iframe" src={embed} title="preview" sx={{ border: 0, width: '100%', aspectRatio: '16 / 9', borderRadius: 2 }} allowFullScreen />}
              </>
            )}
            <FormTranslatableField name="caption" control={control} label={t('exercises.admin.media.caption')} requiredLocales={[]} />
            <FormSwitch name="is_primary" control={control} label={t('exercises.admin.media.primary')} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button color="inherit" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" variant="contained" disabled={mutation.isPending}>
            {mutation.isPending ? t('common.saving') : t('common.add')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

function MediaPreview({ item }) {
  const theme = useTheme()
  const img = item.thumbnail_url || (item.type !== 'video' && !item.embed_url ? item.url : null)
  return (
    <Box sx={{ width: 96, aspectRatio: '16 / 10', borderRadius: 2, overflow: 'hidden', flexShrink: 0, bgcolor: theme.fc.surface.sunken, display: 'grid', placeItems: 'center', color: 'text.secondary' }}>
      {img ? <Box component="img" src={img} alt="" sx={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <PlayCircleRoundedIcon />}
    </Box>
  )
}

/** Media gallery manager for an existing exercise: upload / link, caption, primary flag, drag reorder, delete. */
export default function MediaManager({ exerciseId }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const toast = useToast()
  const confirm = useConfirm()
  const qc = useQueryClient()
  const key = ['admin', 'exercises', 'media', String(exerciseId)]
  const [open, setOpen] = useState(false)
  const query = useQuery({ queryKey: key, queryFn: () => adminExercisesApi.media.list(exerciseId) })
  const items = query.data || []
  const refresh = () => {
    qc.invalidateQueries({ queryKey: key })
    qc.invalidateQueries({ queryKey: ['admin', 'exercises', 'detail'] })
  }

  const reorder = useMutation({
    mutationFn: (rows) => adminExercisesApi.media.reorder(exerciseId, rows.map((r) => r.id)),
    onMutate: (rows) => qc.setQueryData(key, rows),
    onSuccess: () => toast.success(t('exercises.admin.media.reordered')),
    onError: (e) => (toast.error(e), refresh()),
  })
  const update = useMutation({
    mutationFn: ({ id, data }) => adminExercisesApi.media.update(exerciseId, id, data),
    onSuccess: () => (toast.success(t('exercises.admin.media.updated')), refresh()),
    onError: (e) => toast.error(e),
  })
  const remove = useMutation({
    mutationFn: (id) => adminExercisesApi.media.remove(exerciseId, id),
    onSuccess: () => (toast.success(t('exercises.admin.media.removed')), refresh()),
    onError: (e) => toast.error(e),
  })

  return (
    <Box>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1.5 }}>
        <Typography variant="subtitle2">{t('exercises.admin.media.title')}</Typography>
        <Button size="small" variant="soft" startIcon={<AddRoundedIcon />} onClick={() => setOpen(true)}>
          {t('exercises.admin.media.add')}
        </Button>
      </Stack>
      {query.isLoading ? (
        <Stack spacing={1}>
          {[0, 1].map((i) => (
            <Skeleton key={i} variant="rounded" height={76} />
          ))}
        </Stack>
      ) : query.isError ? (
        <ErrorState compact error={query.error} onRetry={query.refetch} />
      ) : !items.length ? (
        <Card variant="outlined" sx={{ bgcolor: 'transparent', borderStyle: 'dashed' }}>
          <EmptyState compact icon={<CollectionsRoundedIcon />} title={t('exercises.admin.media.empty')} description={t('exercises.admin.media.emptyText')} action={{ label: t('exercises.admin.media.add'), onClick: () => setOpen(true) }} />
        </Card>
      ) : (
        <SortableList
          items={items}
          onReorder={(rows) => reorder.mutate(rows)}
          renderItem={(item, handle) => (
            <Card sx={{ p: 1, display: 'flex', alignItems: 'center', gap: 1.25, ...(item.is_primary && { borderColor: alpha(theme.fc.brand.primary, 0.5) }) }}>
              {handle}
              <MediaPreview item={item} />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Stack direction="row" spacing={0.75} alignItems="center">
                  <Chip size="small" label={t(`exercises.admin.media.types.${item.type}`)} />
                  {item.provider && <Chip size="small" variant="outlined" label={item.provider} />}
                </Stack>
                <TextField
                  size="small"
                  variant="standard"
                  defaultValue={item.translations?.caption?.en ?? item.caption ?? ''}
                  placeholder={t('exercises.admin.media.caption')}
                  onBlur={(e) => {
                    const v = e.target.value
                    if (v !== (item.translations?.caption?.en ?? item.caption ?? '')) update.mutate({ id: item.id, data: { caption: { ...(item.translations?.caption || {}), en: v } } })
                  }}
                  sx={{ mt: 0.5 }}
                  slotProps={{ htmlInput: { 'aria-label': t('exercises.admin.media.caption') } }}
                />
              </Box>
              <Tooltip title={item.is_primary ? t('exercises.admin.media.primary') : t('exercises.admin.media.makePrimary')}>
                <span>
                  <IconButton onClick={() => !item.is_primary && update.mutate({ id: item.id, data: { is_primary: true } })} sx={{ color: item.is_primary ? 'warning.main' : 'text.disabled' }} aria-label={t('exercises.admin.media.makePrimary')}>
                    {item.is_primary ? <StarRoundedIcon /> : <StarOutlineRoundedIcon />}
                  </IconButton>
                </span>
              </Tooltip>
              <IconButton
                color="error"
                aria-label={t('common.delete')}
                onClick={async () => {
                  if (await confirm({ title: t('common.delete'), destructive: true })) remove.mutate(item.id)
                }}
              >
                <DeleteOutlineRoundedIcon />
              </IconButton>
            </Card>
          )}
        />
      )}
      <AddMediaDialog
        exerciseId={exerciseId}
        open={open}
        onClose={() => setOpen(false)}
        onAdded={() => {
          setOpen(false)
          toast.success(t('exercises.admin.media.added'))
          refresh()
        }}
      />
    </Box>
  )
}
