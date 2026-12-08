import { useState } from 'react'
import { Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Divider, IconButton, List, ListItem, ListItemText, Skeleton, Stack, TextField, Typography } from '@mui/material'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../../app/ToastProvider'
import AsyncAutocomplete from '../../../components/inputs/AsyncAutocomplete'
import useFormat from '../../../hooks/useFormat'
import { api, unwrapList } from '../../../api/client'
import { mealPlansApi } from '../api'

const fetchPlayers = (search) => api.get('/coach/players', { params: { search, per_page: 20 } }).then(unwrapList)

/** Assign a meal plan to one or more players (closes their previous active plan) and manage current assignments. */
export default function AssignDialog({ plan, onClose, onDone }) {
  const { t } = useTranslation()
  const toast = useToast()
  const qc = useQueryClient()
  const { formatDate } = useFormat()
  const [players, setPlayers] = useState([])
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const current = useQuery({ queryKey: ['coach', 'meal-plan-assignments', plan.id], queryFn: () => mealPlansApi.assignments(plan.id) })
  const assign = useMutation({
    mutationFn: () => mealPlansApi.assign(plan.id, { player_ids: players.map((p) => p.value), start_date: start || undefined, end_date: end || undefined }),
    onSuccess: () => { toast.success(t('nutrition.coach.assigned_ok', { count: players.length })); onDone() },
    onError: (e) => toast.error(e),
  })
  const unassign = useMutation({
    mutationFn: (id) => mealPlansApi.unassign(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['coach', 'meal-plan-assignments', plan.id] }); qc.invalidateQueries({ queryKey: ['coach', 'meal-plans'] }) },
    onError: (e) => toast.error(e),
  })
  const active = (current.data?.data || []).filter((a) => a.active)

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm" aria-labelledby="assign-title">
      <DialogTitle id="assign-title" sx={{ display: 'flex', alignItems: 'center' }}>
        <Box sx={{ flex: 1 }}>{t('nutrition.coach.assignTitle', { name: plan.name })}</Box>
        <IconButton onClick={onClose} aria-label={t('common.close')}><CloseRoundedIcon /></IconButton>
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 0.5 }}>
          <AsyncAutocomplete
            multiple label={t('nutrition.coach.players')} value={players} onChange={setPlayers} queryKey={['coach', 'players-pick']} fetcher={fetchPlayers}
            mapOption={(p) => ({ value: p.id, label: p.name || [p.first_name, p.last_name].filter(Boolean).join(' ') || p.user?.name || `#${p.id}` })}
          />
          <Stack direction="row" spacing={1.5}>
            <TextField type="date" size="small" label={t('nutrition.coach.startDate')} value={start} onChange={(e) => setStart(e.target.value)} sx={{ flex: 1 }} slotProps={{ inputLabel: { shrink: true } }} />
            <TextField type="date" size="small" label={t('nutrition.coach.endDate')} value={end} onChange={(e) => setEnd(e.target.value)} sx={{ flex: 1 }} slotProps={{ inputLabel: { shrink: true } }} />
          </Stack>
          <Typography variant="caption" color="text.secondary">{t('nutrition.coach.assignHint')}</Typography>
          <Divider />
          <Typography variant="subtitle2">{t('nutrition.coach.currentlyAssigned')}</Typography>
          {current.isLoading ? <Skeleton variant="rounded" height={48} /> : active.length === 0 ? (
            <Typography variant="body2" color="text.secondary">{t('nutrition.coach.noAssignments')}</Typography>
          ) : (
            <List dense disablePadding>
              {active.map((a) => (
                <ListItem key={a.id} disableGutters secondaryAction={<Button size="small" color="error" disabled={unassign.isPending} onClick={() => unassign.mutate(a.id)}>{t('nutrition.coach.unassign')}</Button>}>
                  <ListItemText primary={a.player_name} secondary={`${formatDate(a.start_date)}${a.end_date ? ` → ${formatDate(a.end_date)}` : ''}`} />
                </ListItem>
              ))}
            </List>
          )}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button color="inherit" onClick={onClose}>{t('common.cancel')}</Button>
        <Button variant="contained" disabled={!players.length || assign.isPending} onClick={() => assign.mutate()}>{t('nutrition.coach.assign')}</Button>
      </DialogActions>
    </Dialog>
  )
}
