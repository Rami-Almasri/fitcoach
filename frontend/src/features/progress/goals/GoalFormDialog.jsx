import { useEffect } from 'react'
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack } from '@mui/material'
import { useForm } from 'react-hook-form'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { FormDatePicker, FormNumberField, FormSwitch, FormTextField, useServerErrors } from '../../../components/form'
import { useToast } from '../../../app/ToastProvider'
import { goalsApi } from '../api'
import '../i18n'

const EMPTY = { title: '', target_weight_kg: '', target_body_fat: '', target_value: '', target_unit: '', target_date: '', notes: '', is_primary: false }
const num = (v) => (v === '' || v == null ? null : Number(v))

export default function GoalFormDialog({ open, onClose, goal }) {
  const { t } = useTranslation()
  const toast = useToast()
  const qc = useQueryClient()
  const { control, handleSubmit, reset, setError } = useForm({ defaultValues: EMPTY })
  const onServerError = useServerErrors(setError)
  useEffect(() => {
    if (!open) return
    reset(goal ? { title: goal.title, target_weight_kg: goal.target_weight_kg ?? '', target_body_fat: goal.target_body_fat ?? '', target_value: goal.target_value ?? '', target_unit: goal.target_unit || '', target_date: goal.target_date || '', notes: goal.notes || '', is_primary: Boolean(goal.is_primary) } : EMPTY)
  }, [open, goal, reset])

  const mutation = useMutation({
    mutationFn: (v) => {
      const payload = { title: v.title, target_weight_kg: num(v.target_weight_kg), target_body_fat: num(v.target_body_fat), target_value: num(v.target_value), target_unit: v.target_unit || null, target_date: v.target_date || null, notes: v.notes || null, is_primary: Boolean(v.is_primary) }
      return goal ? goalsApi.update(goal.id, payload) : goalsApi.create(payload)
    },
    onSuccess: () => { toast.success(t('progress.goals.saved')); qc.invalidateQueries({ queryKey: ['progress', 'goals'] }); onClose() },
    onError: onServerError,
  })

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit((v) => mutation.mutate(v))} noValidate>
        <DialogTitle>{t(goal ? 'progress.goals.edit' : 'progress.goals.new')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <FormTextField name="title" control={control} label={t('progress.goals.titleLabel')} required rules={{ required: t('form.required', { defaultValue: 'Required' }) }} />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <FormNumberField name="target_weight_kg" control={control} label={t('progress.goals.targetWeight')} unit="kg" min={20} max={400} />
              <FormNumberField name="target_body_fat" control={control} label={t('progress.goals.targetBodyFat')} unit="%" min={2} max={70} />
            </Stack>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <FormNumberField name="target_value" control={control} label={t('progress.goals.targetValue')} min={0} />
              <FormTextField name="target_unit" control={control} label={t('progress.goals.targetUnit')} inputProps={{ maxLength: 16 }} />
            </Stack>
            <FormDatePicker name="target_date" control={control} label={t('progress.goals.targetDate')} />
            <FormTextField name="notes" control={control} label={t('progress.goals.notes')} multiline minRows={2} />
            <FormSwitch name="is_primary" control={control} label={t('progress.goals.primary')} />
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
