import { memo, useState } from 'react'
import {
  Box, Button, Checkbox, Chip, Collapse, IconButton, InputBase, Menu, MenuItem, Stack, TextField, Tooltip, Typography, alpha, useTheme,
} from '@mui/material'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useTranslation } from 'react-i18next'
import DragIndicatorRoundedIcon from '@mui/icons-material/DragIndicatorRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import TuneRoundedIcon from '@mui/icons-material/TuneRounded'
import FitnessCenterRoundedIcon from '@mui/icons-material/FitnessCenterRounded'
import { PRESCRIPTION_COLUMNS, SET_TYPES, emptySet, uid } from './builderState'
import { SET_TYPE_COLORS } from '../units'

function Cell({ value, onChange, placeholder, error, width = 72, label, inputMode = 'decimal' }) {
  const theme = useTheme()
  return (
    <Tooltip title={error || ''} open={error ? undefined : false}>
      <InputBase
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value.replace(',', '.'))}
        placeholder={placeholder}
        inputProps={{ 'aria-label': label, inputMode, dir: 'ltr', style: { textAlign: 'center' } }}
        sx={{
          width,
          height: 36,
          px: 0.75,
          borderRadius: 2,
          fontWeight: 600,
          fontVariantNumeric: 'tabular-nums',
          bgcolor: alpha(theme.palette.text.primary, 0.05),
          border: `1px solid ${error ? theme.palette.error.main : 'transparent'}`,
          '&.Mui-focused': { borderColor: theme.palette.primary.main },
        }}
      />
    </Tooltip>
  )
}

/** One exercise in the builder: header, adaptive sets table and advanced options. */
function ExerciseCard({ item, label, unit, distanceUnit, selected, onSelect, onChange, onRemove, onDuplicate, errors = {} }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const [advanced, setAdvanced] = useState(Boolean(item.coach_instructions || item.tempo || item.notes))
  const [typeMenu, setTypeMenu] = useState(null)
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.uid })
  const cols = PRESCRIPTION_COLUMNS[item.exercise?.tracking_type] || PRESCRIPTION_COLUMNS.weight_reps
  const ex = item.exercise || {}

  const setSet = (i, patch) => onChange({ sets: item.sets.map((s, j) => (j === i ? { ...s, ...patch } : s)) })
  const addSet = () => {
    const last = item.sets[item.sets.length - 1]
    onChange({ sets: [...item.sets, last ? { ...last, uid: uid(), set_type: last.set_type === 'warmup' ? 'working' : last.set_type } : emptySet()] })
  }
  const colLabel = { reps: t('training.session.reps'), weight: `${t('training.session.weight')} (${unit})`, rpe: 'RPE', rir: 'RIR', duration: `${t('training.session.duration')} (s)`, distance: `${t('training.session.distance')} (${distanceUnit})` }
  const colPlaceholder = { reps: '8 / 6-10', weight: '—', rpe: '—', rir: '—', duration: '60', distance: '1' }

  return (
    <Box
      ref={setNodeRef}
      sx={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.6 : 1,
        zIndex: isDragging ? 5 : 'auto',
        position: 'relative',
        borderRadius: 3,
        border: `1px solid ${errors[item.uid] ? theme.palette.error.main : selected ? theme.palette.primary.main : theme.palette.divider}`,
        bgcolor: 'background.paper',
        boxShadow: isDragging ? theme.shadows[8] : 'none',
      }}
    >
      <Stack direction="row" spacing={1} alignItems="center" sx={{ p: 1.25, pb: 1 }}>
        <IconButton size="small" {...attributes} {...listeners} sx={{ cursor: 'grab', touchAction: 'none' }} aria-label={t('training.builder.drag')}>
          <DragIndicatorRoundedIcon fontSize="small" />
        </IconButton>
        <Checkbox size="small" checked={selected} onChange={(e) => onSelect(e.target.checked)} inputProps={{ 'aria-label': t('training.builder.select') }} sx={{ p: 0.5 }} />
        <Chip size="small" color={item.group_key ? 'secondary' : 'primary'} label={label} sx={{ fontWeight: 800, minWidth: 36 }} />
        <Box sx={{ width: 36, height: 36, borderRadius: 1.5, flexShrink: 0, display: 'grid', placeItems: 'center', bgcolor: alpha(theme.palette.primary.main, 0.1), color: 'primary.main', backgroundImage: ex.thumbnail_url ? `url(${ex.thumbnail_url})` : 'none', backgroundSize: 'cover' }}>
          {!ex.thumbnail_url && <FitnessCenterRoundedIcon sx={{ fontSize: 18 }} />}
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography fontWeight={800} noWrap>{ex.name}</Typography>
          <Typography variant="caption" color="text.secondary" noWrap display="block">
            {(ex.primary_muscles || []).map((m) => m.name).join(' · ') || t(`training.tracking.${ex.tracking_type}`, { defaultValue: ex.tracking_type })}
          </Typography>
        </Box>
        <Tooltip title={t('training.builder.options')}><IconButton size="small" onClick={() => setAdvanced((a) => !a)} color={advanced ? 'primary' : 'default'}><TuneRoundedIcon fontSize="small" /></IconButton></Tooltip>
        <Tooltip title={t('training.builder.duplicate')}><IconButton size="small" onClick={onDuplicate}><ContentCopyRoundedIcon fontSize="small" /></IconButton></Tooltip>
        <Tooltip title={t('training.builder.remove')}><IconButton size="small" onClick={onRemove} color="error"><DeleteOutlineRoundedIcon fontSize="small" /></IconButton></Tooltip>
      </Stack>

      <Box sx={{ px: 1.25, pb: 1.25, overflowX: 'auto' }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: `40px 92px repeat(${cols.length}, auto) 72px 32px`, gap: 0.75, alignItems: 'center', minWidth: 'max-content' }}>
          <Typography variant="caption" color="text.secondary" fontWeight={700} textAlign="center">#</Typography>
          <Typography variant="caption" color="text.secondary" fontWeight={700}>{t('training.builder.type')}</Typography>
          {cols.map((c) => <Typography key={c} variant="caption" color="text.secondary" fontWeight={700} textAlign="center">{colLabel[c]}</Typography>)}
          <Typography variant="caption" color="text.secondary" fontWeight={700} textAlign="center">{t('training.builder.rest')}</Typography>
          <span />
          {item.sets.map((s, i) => (
            <SetCells
              key={s.uid}
              index={i}
              set={s}
              cols={cols}
              colLabel={colLabel}
              colPlaceholder={colPlaceholder}
              error={errors[s.uid]}
              onType={(el) => setTypeMenu({ el, i })}
              onChange={(patch) => setSet(i, patch)}
              onRemove={item.sets.length > 1 ? () => onChange({ sets: item.sets.filter((_, j) => j !== i) }) : null}
            />
          ))}
        </Box>
        <Button size="small" startIcon={<AddRoundedIcon />} onClick={addSet} sx={{ mt: 0.75 }}>{t('training.session.addSet')}</Button>
      </Box>

      <Menu anchorEl={typeMenu?.el} open={Boolean(typeMenu)} onClose={() => setTypeMenu(null)}>
        {SET_TYPES.map((st) => (
          <MenuItem key={st} onClick={() => { setSet(typeMenu.i, { set_type: st }); setTypeMenu(null) }}>
            <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: SET_TYPE_COLORS[st] || 'text.primary', marginInlineEnd: 1.25 }} />
            {t(`training.setType.${st}`)}
          </MenuItem>
        ))}
      </Menu>

      <Collapse in={advanced} unmountOnExit>
        <Stack spacing={1.25} sx={{ px: 1.5, pb: 1.5 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25}>
            <TextField size="small" label={t('training.builder.defaultRest')} value={item.rest_seconds} onChange={(e) => onChange({ rest_seconds: e.target.value })} inputProps={{ inputMode: 'numeric' }} sx={{ width: { sm: 160 } }} />
            <TextField size="small" label={t('training.builder.tempo')} placeholder="3-1-1-0" value={item.tempo} onChange={(e) => onChange({ tempo: e.target.value })} sx={{ width: { sm: 140 } }} />
            <TextField select size="small" label={t('training.builder.substitution')} value={item.allow_substitution === null ? 'inherit' : item.allow_substitution ? 'yes' : 'no'} onChange={(e) => onChange({ allow_substitution: e.target.value === 'inherit' ? null : e.target.value === 'yes' })} sx={{ minWidth: 180 }}>
              <MenuItem value="inherit">{t('training.builder.subInherit')}</MenuItem>
              <MenuItem value="yes">{t('training.builder.subYes')}</MenuItem>
              <MenuItem value="no">{t('training.builder.subNo')}</MenuItem>
            </TextField>
          </Stack>
          <TextField size="small" multiline minRows={2} label={t('training.builder.coachInstructions')} value={item.coach_instructions} onChange={(e) => onChange({ coach_instructions: e.target.value })} />
        </Stack>
      </Collapse>
    </Box>
  )
}

function SetCells({ index, set, cols, colLabel, colPlaceholder, error, onType, onChange, onRemove }) {
  const { t } = useTranslation()
  const color = SET_TYPE_COLORS[set.set_type]
  const field = { reps: 'reps', weight: 'weight', rpe: 'rpe', rir: 'rir', duration: 'duration', distance: 'distance' }
  return (
    <>
      <Typography fontWeight={800} textAlign="center" sx={{ color: color || 'text.primary' }}>{index + 1}</Typography>
      <Button size="small" variant="outlined" onClick={(e) => onType(e.currentTarget)} sx={{ minWidth: 0, px: 1, fontSize: 12, borderColor: color || undefined, color: color || undefined, justifyContent: 'flex-start' }}>
        {t(`training.setType.${set.set_type}`)}
      </Button>
      {cols.map((c) => (
        <Cell
          key={c}
          label={`${colLabel[c]} ${index + 1}`}
          value={set[field[c]]}
          placeholder={colPlaceholder[c]}
          inputMode={c === 'reps' ? 'text' : 'decimal'}
          width={c === 'reps' ? 84 : c === 'rpe' || c === 'rir' ? 56 : 76}
          error={error}
          onChange={(v) => onChange({ [field[c]]: v })}
        />
      ))}
      <Cell label={`${t('training.builder.rest')} ${index + 1}`} value={set.rest_seconds} placeholder="90" onChange={(v) => onChange({ rest_seconds: v })} width={64} />
      {onRemove ? (
        <IconButton size="small" onClick={onRemove} aria-label={t('training.builder.removeSet')}><CloseRoundedIcon fontSize="small" /></IconButton>
      ) : <span />}
    </>
  )
}

export default memo(ExerciseCard)
