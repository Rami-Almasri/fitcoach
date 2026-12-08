import { useEffect } from 'react'
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack } from '@mui/material'
import { useForm } from 'react-hook-form'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { FormDatePicker, FormNumberField, FormSelect, FormTextField, useServerErrors } from '../../../components/form'
import { useToast } from '../../../app/ToastProvider'
import useMeasurementTypes from './useMeasurementTypes'
import '../i18n'

const today = () => new Date().toISOString().slice(0, 10)

/** Create / edit a measurement. `api` = measurementsApi(base); `editing` = existing row or null. */
export default function LogMeasurementDialog({ open, onClose, api, editing, defaultTypeId }) {
  const { t } = useTranslation()
  const toast = useToast()
  const qc = useQueryClient()
  const types = useMeasurementTypes()
  const { control, handleSubmit, reset, setError, watch } = useForm({ defaultValues: { measurement_type_id: '', value: '', measured_at: today(), note: '' } })
  const onServerError = useServerErrors(setError)

  useEffect(() => {
    if (!open) return
    reset(editing
      ? { measurement_type_id: editing.measurement_type_id, value: editing.display_value ?? editing.value, measured_at: editing.measured_at, note: editing.note || '' }
      : { measurement_type_id: defaultTypeId || '', value: '', measured_at: today(), note: '' })
  }, [open, editing, defaultTypeId, reset])

  const typeId = watch('measurement_type_id')
  const type = (types.data || []).find((x) => x.id === Number(typeId))
  const unit = type?.display_unit || editing?.display_unit

  const mutation = useMutation({
    mutationFn: (v) => {
      const payload = { measurement_type_id: Number(v.measurement_type_id), value: Number(v.value), measured_at: v.measured_at, note: v.note || null, unit: unit || null }
      return editing ? api.update(editing.id, payload) : api.create(payload)
    },
    onSuccess: () => {
      toast.success(t(editing ? 'progress.measurements.updated' : 'progress.measurements.logged'))
      qc.invalidateQueries({ queryKey: ['progress', 'measurements'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      onClose()
    },
    onError: onServerError,
  })

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <form onSubmit={handleSubmit((v) => mutation.mutate(v))} noValidate>
        <DialogTitle>{t(editing ? 'progress.measurements.edit' : 'progress.measurements.log')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <FormSelect name="measurement_type_id" control={control} label={t('progress.measurements.type')} required disabled={Boolean(editing)}
              options={(types.data || []).map((x) => ({ value: x.id, label: x.name }))} />
            <FormNumberField name="value" control={control} label={t('progress.measurements.value')} unit={unit} min={0} required />
            <FormDatePicker name="measured_at" control={control} label={t('progress.measurements.date')} maxDate={today()} />
            <FormTextField name="note" control={control} label={t('progress.measurements.note')} multiline minRows={2} />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" variant="contained" disabled={mutation.isPending}>{t('common.save')}</Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
