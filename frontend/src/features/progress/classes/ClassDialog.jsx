import { useEffect } from 'react'
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack } from '@mui/material'
import { useForm } from 'react-hook-form'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { FormAsyncSelect, FormColorPicker, FormNumberField, FormSwitch, FormTextField, FormTranslatableField, useServerErrors } from '../../../components/form'
import { useToast } from '../../../app/ToastProvider'
import { adminClassesApi, coachesLookup } from '../api'
import '../i18n'

const EMPTY = { name: { en: '', ar: '' }, description: { en: '', ar: '' }, coach: null, capacity: 12, duration_minutes: 45, location: '', color: '#2EC5FF', is_active: true }
const clean = (tr) => Object.fromEntries(Object.entries(tr || {}).filter(([, v]) => v && String(v).trim()))

export default function ClassDialog({ open, cls, onClose }) {
  const { t } = useTranslation()
  const toast = useToast()
  const qc = useQueryClient()
  const { control, handleSubmit, reset, setError } = useForm({ defaultValues: EMPTY })
  const onServerError = useServerErrors(setError)
  useEffect(() => {
    if (!open) return
    reset(cls
      ? {
          name: cls.translations?.name || { en: cls.name, ar: '' },
          description: cls.translations?.description || { en: cls.description || '', ar: '' },
          coach: cls.coach ? { value: cls.coach.id, label: cls.coach.name } : null,
          capacity: cls.capacity, duration_minutes: cls.duration_minutes, location: cls.location || '', color: cls.color || '#2EC5FF', is_active: cls.is_active,
        }
      : EMPTY)
  }, [open, cls, reset])
  const m = useMutation({
    mutationFn: (v) => {
      const description = clean(v.description)
      const payload = {
        name: clean(v.name), description: Object.keys(description).length ? description : null, coach_id: v.coach?.value ?? null,
        capacity: Number(v.capacity), duration_minutes: Number(v.duration_minutes), location: v.location || null, color: v.color, is_active: Boolean(v.is_active),
      }
      return cls ? adminClassesApi.update(cls.id, payload) : adminClassesApi.create(payload)
    },
    onSuccess: () => { toast.success(t('progress.classes.saved')); qc.invalidateQueries({ queryKey: ['progress', 'classes'] }); onClose() },
    onError: onServerError,
  })
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit((v) => m.mutate(v))} noValidate>
        <DialogTitle>{t(cls ? 'progress.classes.edit' : 'progress.classes.new')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <FormTranslatableField name="name" control={control} label={t('progress.habits.name')} />
            <FormTranslatableField name="description" control={control} label={t('progress.checkins.formDescription')} requiredLocales={[]} multiline rows={2} />
            <FormAsyncSelect name="coach" control={control} label={t('progress.classes.coach')} fetcher={coachesLookup} queryKey={['progress', 'coaches-lookup']} />
            <Stack direction="row" spacing={2}>
              <FormNumberField name="capacity" control={control} label={t('progress.classes.capacity')} min={1} max={1000} required />
              <FormNumberField name="duration_minutes" control={control} label={t('progress.classes.duration')} unit={t('progress.calendar.min')} min={5} max={600} required />
            </Stack>
            <FormTextField name="location" control={control} label={t('progress.calendar.location')} />
            <FormColorPicker name="color" control={control} label={t('progress.habits.color')} />
            <FormSwitch name="is_active" control={control} label={t('progress.checkins.active')} />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" variant="contained" disabled={m.isPending}>{t('common.save')}</Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
