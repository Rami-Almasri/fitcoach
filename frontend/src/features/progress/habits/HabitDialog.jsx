import { useEffect } from 'react'
import { Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Stack, Typography, alpha } from '@mui/material'
import { Controller, useForm } from 'react-hook-form'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { FormColorPicker, FormNumberField, FormSelect, FormSwitch, FormTextField, FormTranslatableField, useServerErrors } from '../../../components/form'
import { useToast } from '../../../app/ToastProvider'
import { coachHabitsApi } from '../api'
import { HABIT_ICONS, HabitIcon } from './habitIcons'
import '../i18n'

const FREQ = ['daily', 'weekly', 'specific_days']
const METRICS = ['water', 'steps', 'sleep']
const EMPTY = { name: { en: '', ar: '' }, icon: 'check', color: '#22C55E', frequency: 'daily', days: [], target_value: '', unit: '', metric_key: '', is_active: true }

export default function HabitDialog({ open, habit, onClose }) {
  const { t } = useTranslation()
  const toast = useToast()
  const qc = useQueryClient()
  const { control, handleSubmit, reset, setError, watch } = useForm({ defaultValues: EMPTY })
  const onServerError = useServerErrors(setError)
  useEffect(() => {
    if (!open) return
    reset(habit ? { name: habit.translations?.name || { en: habit.name, ar: '' }, icon: habit.icon || 'check', color: habit.color || '#22C55E', frequency: habit.frequency, days: habit.days || [], target_value: habit.target_value ?? '', unit: habit.unit || '', metric_key: habit.metric_key || '', is_active: habit.is_active } : EMPTY)
  }, [open, habit, reset])
  const mutation = useMutation({
    mutationFn: (v) => {
      const name = Object.fromEntries(Object.entries(v.name).filter(([, x]) => x && String(x).trim()))
      const payload = { name, icon: v.icon, color: v.color, frequency: v.frequency, days: v.frequency === 'specific_days' ? v.days : null, target_value: v.target_value === '' ? null : Number(v.target_value), unit: v.unit || null, metric_key: v.metric_key || null, is_active: Boolean(v.is_active) }
      return habit ? coachHabitsApi.update(habit.id, payload) : coachHabitsApi.create(payload)
    },
    onSuccess: () => { toast.success(t('progress.habits.saved')); qc.invalidateQueries({ queryKey: ['progress', 'habits'] }); onClose() },
    onError: onServerError,
  })
  const frequency = watch('frequency')
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit((v) => mutation.mutate(v))} noValidate>
        <DialogTitle>{t(habit ? 'progress.habits.edit' : 'progress.habits.new')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            <FormTranslatableField name="name" control={control} label={t('progress.habits.name')} />
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>{t('progress.habits.icon')}</Typography>
              <Controller name="icon" control={control} render={({ field }) => (
                <Stack direction="row" spacing={0.75} useFlexGap flexWrap="wrap" role="radiogroup" aria-label={t('progress.habits.icon')}>
                  {Object.keys(HABIT_ICONS).map((k) => (
                    <IconButton key={k} role="radio" aria-checked={field.value === k} aria-label={k} onClick={() => field.onChange(k)} sx={{ border: 1, borderColor: field.value === k ? 'primary.main' : 'divider', bgcolor: field.value === k ? (th) => alpha(th.palette.primary.main, 0.12) : 'transparent' }}>
                      <HabitIcon name={k} />
                    </IconButton>
                  ))}
                </Stack>
              )} />
            </Box>
            <FormColorPicker name="color" control={control} label={t('progress.habits.color')} />
            <FormSelect name="frequency" control={control} label={t('progress.habits.frequency')} options={FREQ.map((f) => ({ value: f, label: t(`progress.habits.freq.${f}`) }))} />
            {frequency === 'specific_days' && (
              <Controller name="days" control={control} render={({ field }) => (
                <Stack direction="row" spacing={0.75} useFlexGap flexWrap="wrap" role="group" aria-label={t('progress.habits.days')}>
                  {[0, 1, 2, 3, 4, 5, 6].map((d) => {
                    const on = (field.value || []).includes(d)
                    return <Chip key={d} label={t(`progress.checkins.weekday.${d}`)} color={on ? 'primary' : 'default'} variant={on ? 'filled' : 'outlined'} onClick={() => field.onChange(on ? field.value.filter((x) => x !== d) : [...(field.value || []), d].sort())} />
                  })}
                </Stack>
              )} />
            )}
            <Stack direction="row" spacing={2}>
              <FormNumberField name="target_value" control={control} label={t('progress.habits.target')} min={0} />
              <FormTextField name="unit" control={control} label={t('progress.habits.unit')} inputProps={{ maxLength: 24 }} />
            </Stack>
            <FormSelect name="metric_key" control={control} label={t('progress.habits.metricKey')} allowEmpty emptyLabel={t('progress.checkins.noMetric')} helperText={t('progress.habits.metricHint')} options={METRICS.map((m) => ({ value: m, label: t(`progress.habits.metric.${m}`) }))} />
            <FormSwitch name="is_active" control={control} label={t('progress.checkins.active')} />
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
