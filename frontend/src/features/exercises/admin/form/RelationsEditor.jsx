import { useState } from 'react'
import { Box, Button, Card, IconButton, MenuItem, Stack, TextField, Typography } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import { useTranslation } from 'react-i18next'
import { AsyncAutocomplete } from '../../../../components'
import { adminExercisesApi } from '../../lib/api'
import ExerciseThumb from '../../components/ExerciseThumb'
import SortableList from '../../components/SortableList'
import { DifficultyMeter } from '../../components/meta'

const TYPES = ['regression', 'progression', 'alternative']
const REASONS = ['equipment_unavailable', 'difficulty', 'injury', 'beginner', 'variation']

/**
 * Alternatives / progressions / regressions editor with async exercise search and drag reorder per type.
 * Value: `[{ related_exercise_id, name, thumbnail_url, difficulty, tracking_type, type, reason, notes }]` in display order.
 */
export default function RelationsEditor({ value = [], onChange, selfId }) {
  const { t } = useTranslation()
  const [picked, setPicked] = useState(null)
  const [type, setType] = useState('alternative')
  const [reason, setReason] = useState('')

  const add = () => {
    if (!picked) return
    const raw = picked.raw || {}
    if (value.some((r) => r.related_exercise_id === picked.value && r.type === type)) return
    onChange([...value, { related_exercise_id: picked.value, name: picked.label, thumbnail_url: raw.thumbnail_url, difficulty: raw.difficulty, tracking_type: raw.tracking_type, primary_muscles: raw.primary_muscles, type, reason: reason || null, notes: {} }])
    setPicked(null)
  }
  const patch = (row, changes) => onChange(value.map((r) => (r === row ? { ...r, ...changes } : r)))

  return (
    <Stack spacing={2.5}>
      <Card sx={{ p: 1.5, bgcolor: 'background.default' }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={1} alignItems={{ md: 'center' }}>
          <AsyncAutocomplete
            size="small"
            label={t('exercises.admin.relations.search')}
            queryKey={['admin', 'exercises', 'relation-search']}
            fetcher={(search, { signal }) => adminExercisesApi.list({ search, per_page: 20 }, { signal })}
            mapOption={(row) => ({ value: row.id, label: row.name, raw: row })}
            value={picked}
            onChange={setPicked}
            sx={{ flex: 2, minWidth: 0 }}
          />
          <TextField select size="small" label={t('exercises.admin.relations.type')} value={type} onChange={(e) => setType(e.target.value)} sx={{ minWidth: 150 }}>
            {TYPES.map((x) => (
              <MenuItem key={x} value={x}>
                {t(`exercises.relationType.${x}`)}
              </MenuItem>
            ))}
          </TextField>
          <TextField select size="small" label={t('exercises.admin.relations.reason')} value={reason} onChange={(e) => setReason(e.target.value)} sx={{ minWidth: 160 }}>
            <MenuItem value="">
              <em>{t('common.none')}</em>
            </MenuItem>
            {REASONS.map((x) => (
              <MenuItem key={x} value={x}>
                {t(`exercises.reason.${x}`)}
              </MenuItem>
            ))}
          </TextField>
          <Button variant="soft" startIcon={<AddRoundedIcon />} onClick={add} disabled={!picked || picked.value === selfId} sx={{ flexShrink: 0 }}>
            {t('common.add')}
          </Button>
        </Stack>
      </Card>

      {!value.length && (
        <Typography variant="body2" color="text.secondary">
          {t('exercises.admin.relations.empty')}
        </Typography>
      )}

      {TYPES.map((tp) => {
        const rows = value.filter((r) => r.type === tp)
        if (!rows.length) return null
        return (
          <Box key={tp}>
            <Typography variant="overline" color="text.secondary">
              {t(`exercises.relationType.${tp}`)} · {rows.length}
            </Typography>
            <SortableList
              items={rows.map((r) => ({ ...r, id: `${tp}-${r.related_exercise_id}`, _row: r }))}
              onReorder={(sorted) => onChange([...value.filter((r) => r.type !== tp), ...sorted.map((s) => s._row)])}
              renderItem={(item, handle) => (
                <Card sx={{ p: 1, display: 'flex', alignItems: 'center', gap: 1, flexWrap: { xs: 'wrap', sm: 'nowrap' } }}>
                  {handle}
                  <ExerciseThumb exercise={item} aspect="1 / 1" iconSize={14} radius={8} sx={{ width: 40, flexShrink: 0 }} />
                  <Box sx={{ flex: 1, minWidth: 120 }}>
                    <Typography variant="body2" sx={{ fontWeight: 650 }} noWrap>
                      {item.name}
                    </Typography>
                    <DifficultyMeter value={item.difficulty} />
                  </Box>
                  <TextField select size="small" value={item.reason || ''} onChange={(e) => patch(item._row, { reason: e.target.value || null })} sx={{ width: 170 }} aria-label={t('exercises.admin.relations.reason')}>
                    <MenuItem value="">
                      <em>{t('common.none')}</em>
                    </MenuItem>
                    {REASONS.map((x) => (
                      <MenuItem key={x} value={x}>
                        {t(`exercises.reason.${x}`)}
                      </MenuItem>
                    ))}
                  </TextField>
                  <TextField size="small" placeholder={t('exercises.admin.relations.notes')} value={item.notes?.en || ''} onChange={(e) => patch(item._row, { notes: { ...(item.notes || {}), en: e.target.value } })} sx={{ width: { xs: '100%', sm: 200 } }} />
                  <IconButton size="small" onClick={() => onChange(value.filter((r) => r !== item._row))} aria-label={t('common.remove')}>
                    <CloseRoundedIcon fontSize="small" />
                  </IconButton>
                </Card>
              )}
            />
          </Box>
        )
      })}
    </Stack>
  )
}
