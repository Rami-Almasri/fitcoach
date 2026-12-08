import { useMemo } from 'react'
import { Autocomplete, Box, Card, Grid2 as Grid, IconButton, MenuItem, Slider, Stack, TextField, Typography } from '@mui/material'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import { useTranslation } from 'react-i18next'
import { BodyMap } from '../../bodymap'
import { MuscleDot } from '../../components/meta'

const ROLES = ['primary', 'secondary', 'stabilizer']
const DEFAULT_ACTIVATION = { primary: 80, secondary: 50, stabilizer: 30 }

function flatten(tree = [], out = []) {
  tree.forEach((m) => {
    out.push(m)
    if (m.children?.length) flatten(m.children, out)
  })
  return out
}

/**
 * Muscle picker: interactive body map (tap a region to add/remove its muscles) plus a list where each muscle
 * gets a role and an activation slider. Value: `[{ id, role, activation }]`.
 */
export default function MusclePicker({ value = [], onChange, muscleTree, error }) {
  const { t } = useTranslation()
  const all = useMemo(() => flatten(muscleTree), [muscleTree])
  const byId = useMemo(() => Object.fromEntries(all.map((m) => [m.id, m])), [all])
  const chosen = new Set(value.map((m) => m.id))
  const highlight = useMemo(
    () => ({ primary: value.filter((m) => m.role === 'primary').map((m) => m.id), secondary: value.filter((m) => m.role !== 'primary').map((m) => m.id) }),
    [value],
  )

  const add = (ids) => {
    const hasPrimary = value.some((m) => m.role === 'primary')
    const next = [...value]
    ids.forEach((id, i) => {
      if (chosen.has(id)) return
      const role = !hasPrimary && i === 0 ? 'primary' : 'secondary'
      next.push({ id, role, activation: DEFAULT_ACTIVATION[role] })
    })
    onChange(next)
  }
  const toggleRegion = (region) => {
    const ids = (region.muscles || []).map((m) => m.id)
    if (!ids.length) return
    if (ids.every((id) => chosen.has(id))) onChange(value.filter((m) => !ids.includes(m.id)))
    else add(ids)
  }
  const patch = (id, changes) => onChange(value.map((m) => (m.id === id ? { ...m, ...changes } : m)))

  return (
    <Grid container spacing={2.5}>
      <Grid size={{ xs: 12, sm: 5 }}>
        <Card sx={{ p: 2, bgcolor: 'background.default' }}>
          <Box sx={{ maxWidth: 240, mx: 'auto' }}>
            <BodyMap highlight={highlight} selected={[]} onSelect={(_, region) => toggleRegion(region)} autoView={false} />
          </Box>
        </Card>
      </Grid>
      <Grid size={{ xs: 12, sm: 7 }}>
        <Stack spacing={1.25}>
          {!value.length && (
            <Typography variant="body2" color={error ? 'error' : 'text.secondary'} sx={{ py: 2 }}>
              {error || t('exercises.admin.noMuscles')}
            </Typography>
          )}
          {value.map((m) => {
            const info = byId[m.id]
            return (
              <Card key={m.id} sx={{ p: 1.5 }}>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <MuscleDot color={info?.color} />
                  <Typography variant="body2" sx={{ fontWeight: 650, flex: 1 }} noWrap>
                    {info?.name || `#${m.id}`}
                  </Typography>
                  <TextField select size="small" value={m.role} onChange={(e) => patch(m.id, { role: e.target.value })} sx={{ width: 128, flexShrink: 0 }} aria-label={t('exercises.admin.fields.role')}>
                    {ROLES.map((r) => (
                      <MenuItem key={r} value={r}>
                        {t(`exercises.role.${r}`)}
                      </MenuItem>
                    ))}
                  </TextField>
                  <IconButton size="small" onClick={() => onChange(value.filter((x) => x.id !== m.id))} aria-label={t('common.remove')}>
                    <CloseRoundedIcon fontSize="small" />
                  </IconButton>
                </Stack>
                <Stack direction="row" alignItems="center" spacing={2} sx={{ px: 1, mt: 0.5 }}>
                  <Typography variant="caption" color="text.secondary" sx={{ minWidth: 70 }}>
                    {t('exercises.admin.fields.activation')}
                  </Typography>
                  <Slider size="small" min={0} max={100} step={5} value={m.activation ?? 0} onChange={(_, v) => patch(m.id, { activation: v })} aria-label={t('exercises.admin.fields.activation')} sx={{ flex: 1 }} />
                  <Typography variant="body2" className="fc-num" sx={{ fontWeight: 700, minWidth: 40, textAlign: 'end' }}>
                    {m.activation ?? 0}%
                  </Typography>
                </Stack>
              </Card>
            )
          })}
          <Autocomplete
            options={all.filter((m) => !chosen.has(m.id))}
            getOptionLabel={(o) => o.name}
            value={null}
            onChange={(_, o) => o && add([o.id])}
            renderOption={(props, o) => {
              const { key, ...rest } = props
              return (
                <li key={key} {...rest}>
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ paddingInlineStart: o.parent_id ? 2 : 0 }}>
                    <MuscleDot color={o.color} size={7} />
                    <span>{o.name}</span>
                  </Stack>
                </li>
              )
            }}
            renderInput={(params) => <TextField {...params} size="small" label={t('exercises.admin.fields.addMuscle')} />}
            blurOnSelect
            clearOnBlur
          />
        </Stack>
      </Grid>
    </Grid>
  )
}
