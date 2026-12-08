import { useEffect } from 'react'
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack } from '@mui/material'
import { useForm } from 'react-hook-form'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { FormDatePicker, FormImageUpload, FormNumberField, FormSelect, FormTextField, useServerErrors } from '../../../components/form'
import { useToast } from '../../../app/ToastProvider'
import { POSES, VISIBILITIES } from './poses'
import '../i18n'

const today = () => new Date().toISOString().slice(0, 10)

export default function UploadPhotoDialog({ open, onClose, api, defaultVisibility = 'coach' }) {
  const { t } = useTranslation()
  const toast = useToast()
  const qc = useQueryClient()
  const { control, handleSubmit, reset, setError, watch } = useForm({ defaultValues: { photo: null, pose: 'front', custom_label: '', taken_on: today(), weight_kg: '', notes: '', visibility: defaultVisibility } })
  const onServerError = useServerErrors(setError, { fieldMap: { photo: 'photo' } })
  useEffect(() => { if (open) reset({ photo: null, pose: 'front', custom_label: '', taken_on: today(), weight_kg: '', notes: '', visibility: defaultVisibility }) }, [open, defaultVisibility, reset])

  const mutation = useMutation({
    mutationFn: (v) => {
      const form = new FormData()
      form.append('photo', v.photo)
      form.append('pose', v.pose)
      if (v.pose === 'custom' && v.custom_label) form.append('custom_label', v.custom_label)
      form.append('taken_on', v.taken_on)
      if (v.weight_kg !== '' && v.weight_kg != null) form.append('weight_kg', v.weight_kg)
      if (v.notes) form.append('notes', v.notes)
      form.append('visibility', v.visibility)
      return api.create(form)
    },
    onSuccess: () => { toast.success(t('progress.photos.uploaded')); qc.invalidateQueries({ queryKey: ['progress', 'photos'] }); onClose() },
    onError: onServerError,
  })

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit((v) => (v.photo instanceof File ? mutation.mutate(v) : setError('photo', { type: 'required', message: t('progress.photos.photoRequired') })))} noValidate>
        <DialogTitle>{t('progress.photos.upload')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Alert severity="info" variant="outlined">{t('progress.photos.privacy')}</Alert>
            <FormImageUpload name="photo" control={control} label={t('progress.photos.photo')} accept="image/*" aspect={3 / 4} />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <FormSelect name="pose" control={control} label={t('progress.photos.poseLabel')} options={POSES.map((p) => ({ value: p, label: t(`progress.photos.pose.${p}`) }))} />
              <FormDatePicker name="taken_on" control={control} label={t('progress.photos.takenOn')} maxDate={today()} />
            </Stack>
            {watch('pose') === 'custom' && <FormTextField name="custom_label" control={control} label={t('progress.photos.customLabel')} required />}
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <FormNumberField name="weight_kg" control={control} label={t('progress.photos.weight')} unit="kg" min={20} max={400} />
              <FormSelect name="visibility" control={control} label={t('progress.photos.visibility')} options={VISIBILITIES.map((v) => ({ value: v, label: t(`progress.photos.vis.${v}`) }))} />
            </Stack>
            <FormTextField name="notes" control={control} label={t('progress.photos.notes')} multiline minRows={2} />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" variant="contained" disabled={mutation.isPending}>{t('progress.photos.uploadCta')}</Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
