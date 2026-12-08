import { useState } from 'react'
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, MenuItem, Stack, Tab, Tabs, TextField, Typography, useMediaQuery, useTheme } from '@mui/material'
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../../app/ToastProvider'
import { flipInRtl } from '../../../components/rtl'
import { foodsApi, playerNutritionApi } from '../api'
import FoodSearch from '../shared/FoodSearch'
import QuantityForm from '../shared/QuantityForm'
import { SLOTS } from '../lib'

const num = (v) => (v === '' || v === null || v === undefined ? undefined : Number(v))

function CustomForm({ slot, setSlot, state, setState, errors }) {
  const { t } = useTranslation()
  const set = (k) => (e) => setState((s) => ({ ...s, [k]: e.target.value }))
  const field = (k, label, extra = {}) => (
    <TextField label={label} value={state[k]} onChange={set(k)} size="small" error={Boolean(errors?.[k])} helperText={errors?.[k]?.[0]} {...extra} />
  )
  const numProps = { type: 'number', slotProps: { htmlInput: { min: 0, step: 'any', inputMode: 'decimal' } } }
  return (
    <Stack spacing={2} sx={{ pt: 1 }}>
      {field('custom_name', t('nutrition.custom.name'), { required: true, autoFocus: true })}
      <SlotSelect slot={slot} setSlot={setSlot} />
      <Stack direction="row" spacing={1.5}>{field('calories', t('nutrition.kcal'), { required: true, sx: { flex: 1 }, ...numProps })}</Stack>
      <Stack direction="row" spacing={1.5}>
        {field('protein_g', `${t('nutrition.macro.protein')} (g)`, { sx: { flex: 1 }, ...numProps })}
        {field('carbs_g', `${t('nutrition.macro.carbs')} (g)`, { sx: { flex: 1 }, ...numProps })}
        {field('fat_g', `${t('nutrition.macro.fat')} (g)`, { sx: { flex: 1 }, ...numProps })}
      </Stack>
    </Stack>
  )
}

function SlotSelect({ slot, setSlot }) {
  const { t } = useTranslation()
  return (
    <TextField select size="small" label={t('nutrition.slot.label')} value={slot} onChange={(e) => setSlot(e.target.value)}>
      {SLOTS.map((s) => <MenuItem key={s} value={s}>{t(`nutrition.slot.${s}`)}</MenuItem>)}
    </TextField>
  )
}

/**
 * Add food (search or custom entry) or edit a log item.
 * `item` => edit mode; `slot` preselects the meal slot; `date` is the log date.
 */
export default function AddFoodDialog({ open, onClose, date, slot: initialSlot = 'breakfast', item, onSaved }) {
  const { t } = useTranslation()
  const toast = useToast()
  const theme = useTheme()
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'))
  const editing = Boolean(item)
  const [tab, setTab] = useState(editing && !item.food_item_id ? 'custom' : 'search')
  const [slot, setSlot] = useState(item?.meal_slot || initialSlot)
  const [food, setFood] = useState(null)
  const [qty, setQty] = useState(null)
  const [custom, setCustom] = useState({ custom_name: item?.custom_name || item?.name || '', calories: item?.calories ?? '', protein_g: item?.protein_g ?? '', carbs_g: item?.carbs_g ?? '', fat_g: item?.fat_g ?? '' })
  const [fieldErrors, setFieldErrors] = useState({})

  // Editing a food-based log item: load its food.
  const foodQ = useQuery({ queryKey: ['nutrition', 'food', item?.food_item_id], queryFn: () => foodsApi.get(item.food_item_id), enabled: editing && Boolean(item?.food_item_id) })
  const activeFood = food || (editing ? foodQ.data : null)

  const save = useMutation({
    mutationFn: () => {
      let payload
      if (tab === 'custom') {
        payload = { custom_name: custom.custom_name.trim(), calories: num(custom.calories), protein_g: num(custom.protein_g), carbs_g: num(custom.carbs_g), fat_g: num(custom.fat_g), meal_slot: slot }
        if (editing) payload.food_item_id = null
      } else {
        payload = { food_item_id: activeFood.id, quantity: qty.quantity, serving_unit_id: qty.serving_unit_id, meal_slot: slot }
      }
      return editing ? playerNutritionApi.updateLog(item.id, payload) : playerNutritionApi.addLog({ ...payload, log_date: date })
    },
    onSuccess: () => { toast.success(editing ? t('nutrition.today.updated') : t('nutrition.today.added')); onSaved() },
    onError: (e) => { setFieldErrors(e?.errors || {}); toast.error(e) },
  })

  const customValid = custom.custom_name.trim() && custom.calories !== '' && Number(custom.calories) >= 0
  const canSave = tab === 'custom' ? customValid : Boolean(activeFood && qty?.valid)
  const step2 = tab === 'search' && activeFood

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" fullScreen={fullScreen} aria-labelledby="addfood-title">
      <DialogTitle id="addfood-title" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        {step2 && !editing && <IconButton edge="start" onClick={() => setFood(null)} aria-label={t('common.back', { defaultValue: 'Back' })}><ArrowBackRoundedIcon sx={flipInRtl} /></IconButton>}
        <Box sx={{ flex: 1, minWidth: 0 }}>{editing ? t('nutrition.today.editItem') : t('nutrition.today.addFood')}</Box>
        <IconButton onClick={onClose} aria-label={t('common.close')}><CloseRoundedIcon /></IconButton>
      </DialogTitle>
      <DialogContent sx={{ minHeight: { sm: 420 } }}>
        {!editing && !step2 && (
          <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="fullWidth" sx={{ mb: 1.5 }}>
            <Tab value="search" label={t('nutrition.today.searchFoods')} />
            <Tab value="custom" label={t('nutrition.today.customFood')} />
          </Tabs>
        )}
        {tab === 'search' && !activeFood && <FoodSearch onPick={setFood} maxHeight={fullScreen ? 'calc(100dvh - 260px)' : 340} />}
        {step2 && (
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>{activeFood.name}</Typography>
              {activeFood.brand && <Typography variant="body2" color="text.secondary">{activeFood.brand}</Typography>}
            </Box>
            <QuantityForm key={activeFood.id} food={activeFood} initial={editing && !food ? item : undefined} onChange={setQty}>
              <SlotSelect slot={slot} setSlot={setSlot} />
            </QuantityForm>
          </Stack>
        )}
        {tab === 'search' && editing && foodQ.isLoading && <Typography color="text.secondary">{t('common.loading')}</Typography>}
        {tab === 'custom' && <CustomForm slot={slot} setSlot={setSlot} state={custom} setState={setCustom} errors={fieldErrors} />}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button color="inherit" onClick={onClose}>{t('common.cancel')}</Button>
        <Button variant="contained" disabled={!canSave || save.isPending} onClick={() => save.mutate()}>{editing ? t('common.save') : t('nutrition.today.addToLog')}</Button>
      </DialogActions>
    </Dialog>
  )
}
