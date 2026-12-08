import { useState } from 'react'
import { Box, Button, Checkbox, Chip, Drawer, IconButton, InputAdornment, LinearProgress, MenuItem, Stack, TextField, Typography, alpha, useTheme } from '@mui/material'
import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import SearchRoundedIcon from '@mui/icons-material/SearchRounded'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import FitnessCenterRoundedIcon from '@mui/icons-material/FitnessCenterRounded'
import useDebounce from '../../../hooks/useDebounce'
import EmptyState from '../../../components/feedback/EmptyState'
import { exerciseFilters, exercisesApi } from '../api'
import '../i18n'

/** Searchable, filterable exercise picker with multi-select. Never loads the whole library. */
export default function ExercisePickerDrawer({ open, onClose, onAdd }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const [search, setSearch] = useState('')
  const [muscle, setMuscle] = useState('')
  const [equipment, setEquipment] = useState('')
  const [picked, setPicked] = useState([])
  const debounced = useDebounce(search, 300)

  const facets = useQuery({ queryKey: ['exercise-filters'], queryFn: exerciseFilters, enabled: open, staleTime: 5 * 60_000 })
  const q = useQuery({
    queryKey: ['exercise-picker', debounced, muscle, equipment],
    queryFn: () => exercisesApi.list({ search: debounced, per_page: 30, filter: { muscle_id: muscle || undefined, equipment_id: equipment || undefined } }),
    enabled: open,
    placeholderData: keepPreviousData,
  })
  const rows = q.data?.data || []
  const muscles = (facets.data?.muscles || []).flatMap((m) => [{ ...m, depth: 0 }, ...(m.children || []).map((c) => ({ ...c, depth: 1 }))])
  const equipmentList = facets.data?.equipment || []

  const toggle = (ex) => setPicked((p) => (p.some((x) => x.id === ex.id) ? p.filter((x) => x.id !== ex.id) : [...p, ex]))
  const add = () => {
    onAdd(picked)
    setPicked([])
    onClose()
  }

  return (
    <Drawer anchor="right" open={open} onClose={onClose} PaperProps={{ sx: { width: { xs: '100%', sm: 480 } } }}>
      <Stack sx={{ height: '100%' }}>
        <Stack direction="row" alignItems="center" sx={{ p: 2, pb: 1 }}>
          <Typography variant="h6" fontWeight={800} sx={{ flex: 1 }}>{t('training.builder.addExercises')}</Typography>
          <IconButton onClick={onClose} aria-label={t('common.close', { defaultValue: 'Close' })}><CloseRoundedIcon /></IconButton>
        </Stack>
        <Stack spacing={1.25} sx={{ px: 2, pb: 1.5 }}>
          <TextField
            autoFocus
            size="small"
            placeholder={t('training.builder.searchExercises')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            InputProps={{ startAdornment: <InputAdornment position="start"><SearchRoundedIcon /></InputAdornment> }}
          />
          <Stack direction="row" spacing={1}>
            <TextField select size="small" fullWidth label={t('training.builder.muscle')} value={muscle} onChange={(e) => setMuscle(e.target.value)}>
              <MenuItem value="">{t('common.all', { defaultValue: 'All' })}</MenuItem>
              {muscles.map((m) => <MenuItem key={m.id} value={m.id} sx={{ paddingInlineStart: 2 + m.depth * 2, fontWeight: m.depth ? 400 : 700 }}>{m.name}</MenuItem>)}
            </TextField>
            <TextField select size="small" fullWidth label={t('training.builder.equipment')} value={equipment} onChange={(e) => setEquipment(e.target.value)}>
              <MenuItem value="">{t('common.all', { defaultValue: 'All' })}</MenuItem>
              {equipmentList.map((m) => <MenuItem key={m.id} value={m.id}>{m.name}</MenuItem>)}
            </TextField>
          </Stack>
        </Stack>
        {q.isFetching && <LinearProgress sx={{ height: 2 }} />}
        <Box sx={{ flex: 1, overflowY: 'auto', px: 1 }}>
          {!q.isLoading && rows.length === 0 ? (
            <EmptyState compact title={t('training.builder.noExercises')} />
          ) : (
            rows.map((ex) => {
              const on = picked.some((x) => x.id === ex.id)
              return (
                <Stack
                  key={ex.id}
                  direction="row"
                  spacing={1.5}
                  alignItems="center"
                  onClick={() => toggle(ex)}
                  sx={{ p: 1, m: 0.5, borderRadius: 2.5, cursor: 'pointer', border: `1px solid ${on ? theme.palette.primary.main : 'transparent'}`, bgcolor: on ? alpha(theme.palette.primary.main, 0.08) : 'transparent', '&:hover': { bgcolor: on ? alpha(theme.palette.primary.main, 0.12) : 'action.hover' } }}
                >
                  <Checkbox checked={on} size="small" tabIndex={-1} inputProps={{ 'aria-label': ex.name }} />
                  <Box sx={{ width: 44, height: 44, borderRadius: 2, flexShrink: 0, display: 'grid', placeItems: 'center', bgcolor: alpha(theme.palette.primary.main, 0.1), color: 'primary.main', backgroundImage: ex.thumbnail_url ? `url(${ex.thumbnail_url})` : 'none', backgroundSize: 'cover' }}>
                    {!ex.thumbnail_url && <FitnessCenterRoundedIcon fontSize="small" />}
                  </Box>
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Typography fontWeight={700} noWrap>{ex.name}</Typography>
                    <Typography variant="caption" color="text.secondary" noWrap display="block">
                      {[...(ex.primary_muscles || []).map((m) => m.name), ...(ex.equipment || []).map((e) => e.name)].slice(0, 4).join(' · ')}
                    </Typography>
                  </Box>
                  <Chip size="small" variant="outlined" label={t(`training.tracking.${ex.tracking_type}`, { defaultValue: ex.tracking_type })} />
                </Stack>
              )
            })
          )}
        </Box>
        <Box sx={{ p: 2, borderTop: `1px solid ${theme.palette.divider}` }}>
          <Button fullWidth size="large" variant="contained" disabled={!picked.length} onClick={add} sx={{ borderRadius: 999, fontWeight: 800 }}>
            {t('training.builder.addCount', { count: picked.length })}
          </Button>
        </Box>
      </Stack>
    </Drawer>
  )
}
