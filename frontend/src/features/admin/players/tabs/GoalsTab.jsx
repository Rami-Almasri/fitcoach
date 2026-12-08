import { useState } from 'react'
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid2 as Grid, IconButton, Stack, Tooltip } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import FlagRoundedIcon from '@mui/icons-material/FlagRounded'
import { useForm } from 'react-hook-form'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useCan } from '../../../../app/AuthProvider'
import { useConfirm } from '../../../../app/ConfirmProvider'
import { useToast } from '../../../../app/ToastProvider'
import SectionCard from '../../../../components/display/SectionCard'
import EmptyState from '../../../../components/feedback/EmptyState'
import ErrorState from '../../../../components/feedback/ErrorState'
import { TableSkeleton } from '../../../../components/feedback/LoadingState'
import { FormDatePicker, FormNumberField, FormSelect, FormSwitch, FormTextField, useServerErrors } from '../../../../components/form'
import { GOAL_STATUSES, statusOptions } from '../../shared/constants'
import { usePlayerLookups, useUnits } from '../usePlayerPortal'
import { GoalProgress } from './OverviewTab'

function GoalDialog({ open, goal, onClose, onSubmit, saving, serverError }) {
  const { t } = useTranslation()
  const units = useUnits()
  const lookups = usePlayerLookups()
  const { control, handleSubmit, setError, reset } = useForm()
  const onErr = useServerErrors(setError, { fieldMap: { target_weight_kg: 'target_weight' } })
  const init = () =>
    reset({
      title: goal?.title || '', training_goal_id: goal?.training_goal_id ?? '', is_primary: goal?.is_primary ?? false,
      target_weight: units.weightIn(goal?.target_weight_kg), target_body_fat: goal?.target_body_fat ?? null,
      target_value: goal?.target_value ?? null, target_unit: goal?.target_unit || '', target_date: goal?.target_date || null,
      status: goal?.status || 'active', notes: goal?.notes || '',
    })
  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="sm" TransitionProps={{ onEnter: init }}>
      <form onSubmit={handleSubmit((v) => onSubmit(v, onErr))} noValidate>
        <DialogTitle>{goal ? t('admin.goals.edit') : t('admin.goals.new')}</DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={2}>
            <Grid size={12}><FormTextField control={control} name="title" label={t('admin.goals.title')} required autoFocus /></Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              {lookups.data && <FormSelect control={control} name="training_goal_id" label={t('admin.goals.type')} allowEmpty options={(lookups.data.training_goals || []).map((g) => ({ value: g.id, label: g.name }))} />}
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}><FormSelect control={control} name="status" label={t('common.status')} options={statusOptions(t, GOAL_STATUSES)} /></Grid>
            <Grid size={{ xs: 12, sm: 6 }}><FormNumberField control={control} name="target_weight" label={t('admin.goals.targetWeight')} unit={units.weight} min={0} /></Grid>
            <Grid size={{ xs: 12, sm: 6 }}><FormNumberField control={control} name="target_body_fat" label={t('admin.goals.targetBodyFat')} unit="%" min={1} max={70} /></Grid>
            <Grid size={{ xs: 8, sm: 6 }}><FormNumberField control={control} name="target_value" label={t('admin.goals.targetValue')} min={0} /></Grid>
            <Grid size={{ xs: 4, sm: 6 }}><FormTextField control={control} name="target_unit" label={t('admin.goals.targetUnit')} inputProps={{ maxLength: 16 }} /></Grid>
            <Grid size={{ xs: 12, sm: 6 }}><FormDatePicker control={control} name="target_date" label={t('admin.goals.targetDate')} /></Grid>
            <Grid size={{ xs: 12, sm: 6 }}><FormSwitch control={control} name="is_primary" label={t('admin.goals.primary')} description={t('admin.goals.primaryHint')} /></Grid>
            <Grid size={12}><FormTextField control={control} name="notes" label={t('admin.players.notes')} multiline minRows={2} /></Grid>
          </Grid>
          {serverError}
        </DialogContent>
        <DialogActions>
          <Button color="inherit" onClick={onClose} disabled={saving}>{t('common.cancel')}</Button>
          <Button type="submit" variant="contained" disabled={saving}>{saving ? t('common.saving') : t('common.save')}</Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

export default function GoalsTab({ player, portal, api, refetch }) {
  const { t } = useTranslation()
  const toast = useToast()
  const confirm = useConfirm()
  const qc = useQueryClient()
  const units = useUnits()
  const canEdit = useCan('players.update')
  const [editing, setEditing] = useState(undefined)
  const key = [portal, 'players', player.id, 'goals']
  const q = useQuery({ queryKey: key, queryFn: () => api.goals.list(player.id) })
  const done = (msg) => {
    toast.success(msg)
    qc.invalidateQueries({ queryKey: key })
    refetch?.()
  }
  const save = useMutation({
    mutationFn: ({ v }) => {
      const { target_weight, ...rest } = v
      const payload = { ...rest, training_goal_id: v.training_goal_id || null, target_weight_kg: units.weightOut(target_weight), target_unit: v.target_unit || null }
      return editing ? api.goals.update(player.id, editing.id, payload) : api.goals.create(player.id, payload)
    },
    onSuccess: () => {
      done(t('admin.common.saved'))
      setEditing(undefined)
    },
    onError: (e, { onErr }) => onErr(e),
  })
  const remove = async (g) => {
    if (!(await confirm({ title: t('admin.goals.deleteTitle'), description: g.title, destructive: true, consequence: t('admin.goals.deleteConsequence') }))) return
    try {
      await api.goals.remove(player.id, g.id)
      done(t('admin.common.deleted'))
    } catch (e) {
      toast.error(e)
    }
  }
  const goals = q.data?.data || []
  return (
    <SectionCard
      icon={<FlagRoundedIcon fontSize="small" />}
      title={t('admin.players.tabs.goals')}
      subtitle={t('admin.goals.subtitle')}
      action={canEdit && <Button size="small" variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setEditing(null)}>{t('admin.goals.new')}</Button>}
    >
      {q.isLoading && <TableSkeleton rows={3} columns={3} />}
      {q.isError && <ErrorState compact error={q.error} onRetry={() => q.refetch()} />}
      {q.isSuccess && !goals.length && (
        <EmptyState compact icon={<FlagRoundedIcon />} title={t('admin.goals.emptyTitle')} description={t('admin.goals.emptyText')} action={canEdit ? { label: t('admin.goals.new'), onClick: () => setEditing(null) } : undefined} />
      )}
      <Stack spacing={1.25}>
        {goals.map((g) => (
          <Box key={g.id} sx={{ position: 'relative', '&:hover .goal-actions': { opacity: 1 } }}>
            <GoalProgress goal={g} currentWeight={player.weight_kg} />
            {canEdit && (
              <Stack direction="row" className="goal-actions" sx={{ position: 'absolute', top: 8, insetInlineEnd: 100, opacity: { xs: 1, md: 0 }, transition: 'opacity .15s' }}>
                <Tooltip title={t('common.edit')}><IconButton size="small" onClick={() => setEditing(g)} aria-label={t('common.edit')}><EditRoundedIcon fontSize="small" /></IconButton></Tooltip>
                <Tooltip title={t('common.delete')}><IconButton size="small" color="error" onClick={() => remove(g)} aria-label={t('common.delete')}><DeleteOutlineRoundedIcon fontSize="small" /></IconButton></Tooltip>
              </Stack>
            )}
          </Box>
        ))}
      </Stack>
      <GoalDialog open={editing !== undefined} goal={editing} saving={save.isPending} onClose={() => setEditing(undefined)} onSubmit={(v, onErr) => save.mutate({ v, onErr })} />
    </SectionCard>
  )
}
