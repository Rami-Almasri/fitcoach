import { useEffect } from 'react'
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Typography, useMediaQuery, useTheme } from '@mui/material'
import { useForm } from 'react-hook-form'
import { useMutation } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { FormDatePicker, FormImageUpload, FormNumberField, FormSelect, FormTranslatableField, useServerErrors } from '../../../components/form'
import { useToast } from '../../../app/ToastProvider'
import { CHALLENGE_METRICS, CHALLENGE_STATUSES, VISIBILITIES, cleanTranslatable, translationsOf } from '../lib/meta'

const defaults = (row) => ({
  name: translationsOf(row, 'name'),
  description: translationsOf(row, 'description'),
  cover_image: row?.cover_image_url || null,
  metric: row?.metric || 'workouts_completed',
  target_value: row?.target_value ?? 10,
  starts_at: row?.starts_at || null,
  ends_at: row?.ends_at || null,
  points_reward: row?.points_reward ?? 100,
  visibility: row?.visibility || 'public',
  max_participants: row?.max_participants ?? null,
  status: row?.status || 'active',
})

function Section({ title, children }) {
  return (
    <Box>
      <Typography variant="eyebrow" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>{title}</Typography>
      <Stack spacing={2}>{children}</Stack>
    </Box>
  )
}

/**
 * Create / edit a challenge (multipart when a new cover file is chosen).
 * @param {{ open: boolean, row?: object|null, api: object, onClose: () => void, onSaved: (c) => void }} props
 */
export default function ChallengeFormDialog({ open, row, api, onClose, onSaved }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'))
  const toast = useToast()
  const editing = Boolean(row?.id)
  const { control, handleSubmit, reset, setError, watch } = useForm({ defaultValues: defaults(row) })
  useEffect(() => {
    if (open) reset(defaults(row))
  }, [open, row, reset])
  const onServerError = useServerErrors(setError)
  const metric = watch('metric')

  const save = useMutation({
    mutationFn: (v) => {
      const payload = {
        name: cleanTranslatable(v.name),
        description: cleanTranslatable(v.description),
        metric: v.metric,
        target_value: v.target_value,
        starts_at: v.starts_at,
        ends_at: v.ends_at,
        points_reward: v.points_reward ?? 0,
        visibility: v.visibility,
        max_participants: v.max_participants || null,
        status: v.status,
      }
      if (v.cover_image instanceof File) payload.cover_image = v.cover_image
      return editing ? api.update(row.id, payload) : api.create(payload)
    },
    onSuccess: (c) => {
      toast.success(t('gamification.staff.saved'))
      onSaved?.(c)
    },
    onError: onServerError,
  })

  const opts = (list, prefix) => list.map((v) => ({ value: v, label: t(`${prefix}.${v}`) }))

  return (
    <Dialog open={open} onClose={save.isPending ? undefined : onClose} fullWidth maxWidth="md" fullScreen={fullScreen} aria-labelledby="challenge-form-title">
      <form onSubmit={handleSubmit((v) => save.mutate(v))} noValidate>
        <DialogTitle id="challenge-form-title">{editing ? t('gamification.staff.edit') : t('gamification.staff.new')}</DialogTitle>
        <DialogContent dividers>
          <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
            <Section title={t('gamification.staff.sections.basics')}>
              <FormTranslatableField name="name" control={control} label={t('gamification.staff.fields.name')} />
              <FormTranslatableField name="description" control={control} label={t('gamification.staff.fields.description')} multiline rows={3} requiredLocales={[]} />
              <FormImageUpload name="cover_image" control={control} label={t('gamification.staff.fields.cover')} aspect="16 / 6" />
            </Section>
            <Stack spacing={3}>
              <Section title={t('gamification.staff.sections.goal')}>
                <FormSelect name="metric" control={control} required label={t('gamification.staff.fields.metric')} options={opts(CHALLENGE_METRICS, 'gamification.metrics')} />
                {metric === 'custom' && <Alert severity="info" variant="outlined">{t('gamification.staff.customHint')}</Alert>}
                <Stack direction="row" spacing={2}>
                  <FormNumberField name="target_value" control={control} required min={0.01} label={t('gamification.staff.fields.target')} unit={t(`gamification.metricUnits.${metric}`, { defaultValue: '' }) || undefined} />
                  <FormNumberField name="points_reward" control={control} min={0} step={1} label={t('gamification.staff.fields.pointsReward')} helperText={t('gamification.staff.pointsHelp')} />
                </Stack>
              </Section>
              <Section title={t('gamification.staff.sections.schedule')}>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <FormDatePicker name="starts_at" control={control} withTime required label={t('gamification.staff.fields.startsAt')} />
                  <FormDatePicker name="ends_at" control={control} withTime required label={t('gamification.staff.fields.endsAt')} />
                </Stack>
              </Section>
              <Section title={t('gamification.staff.sections.access')}>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <FormSelect name="visibility" control={control} label={t('gamification.staff.fields.visibility')} options={opts(VISIBILITIES, 'gamification.visibility')} />
                  <FormSelect name="status" control={control} label={t('gamification.staff.fields.status')} options={opts(CHALLENGE_STATUSES, 'gamification.challengeStatus')} />
                </Stack>
                <FormNumberField name="max_participants" control={control} min={1} step={1} label={t('gamification.staff.fields.maxParticipants')} helperText={t('gamification.staff.maxHelp')} />
              </Section>
            </Stack>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button color="inherit" variant="outlined" onClick={onClose} disabled={save.isPending}>{t('common.cancel')}</Button>
          <Button type="submit" variant="contained" disabled={save.isPending}>{save.isPending ? t('common.saving') : t('common.save')}</Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
