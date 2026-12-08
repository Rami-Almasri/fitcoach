import { useState } from 'react'
import { Box, Button, IconButton, ListItemIcon, Menu, MenuItem, Stack, Typography } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import MoreVertRoundedIcon from '@mui/icons-material/MoreVertRounded'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import FreeBreakfastRoundedIcon from '@mui/icons-material/FreeBreakfastRounded'
import LunchDiningRoundedIcon from '@mui/icons-material/LunchDiningRounded'
import DinnerDiningRoundedIcon from '@mui/icons-material/DinnerDiningRounded'
import CookieRoundedIcon from '@mui/icons-material/CookieRounded'
import { useTranslation } from 'react-i18next'
import SectionCard from '../../../components/display/SectionCard'
import useFormat from '../../../hooks/useFormat'
import MacroChips from '../shared/MacroChips'

const ICONS = { breakfast: FreeBreakfastRoundedIcon, lunch: LunchDiningRoundedIcon, dinner: DinnerDiningRoundedIcon, snack: CookieRoundedIcon }

function ItemRow({ item, onEdit, onDelete, readOnly }) {
  const { t } = useTranslation()
  const { formatNumber } = useFormat()
  const [anchor, setAnchor] = useState(null)
  const name = item.name || item.custom_name
  return (
    <Stack direction="row" alignItems="center" spacing={1} sx={{ py: 1.1, '&:not(:last-of-type)': { borderBottom: '1px solid', borderColor: 'divider' } }}>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography noWrap sx={{ fontWeight: 600 }}>{name}</Typography>
        <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
          {item.quantity ? <Typography variant="caption" color="text.secondary" className="fc-num">{formatNumber(item.quantity)} {item.serving_unit?.name || ''}</Typography> : null}
          <MacroChips item={item} />
        </Stack>
      </Box>
      <Box sx={{ textAlign: 'end' }}>
        <Typography className="fc-num" sx={{ fontWeight: 700 }}>{formatNumber(Math.round(item.calories))}</Typography>
        <Typography variant="caption" color="text.secondary">{t('nutrition.kcal')}</Typography>
      </Box>
      {!readOnly && (
        <>
          <IconButton size="small" onClick={(e) => setAnchor(e.currentTarget)} aria-label={t('nutrition.actions')}><MoreVertRoundedIcon fontSize="small" /></IconButton>
          <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
            <MenuItem onClick={() => { setAnchor(null); onEdit(item) }}><ListItemIcon><EditRoundedIcon fontSize="small" /></ListItemIcon>{t('common.edit')}</MenuItem>
            <MenuItem sx={{ color: 'error.main' }} onClick={() => { setAnchor(null); onDelete(item) }}><ListItemIcon sx={{ color: 'inherit' }}><DeleteOutlineRoundedIcon fontSize="small" /></ListItemIcon>{t('common.delete')}</MenuItem>
          </Menu>
        </>
      )}
    </Stack>
  )
}

/** One meal slot card: items, per-meal totals, add button. Pass `readOnly` for the coach day viewer. */
export default function MealSection({ meal, onAdd, onEdit, onDelete, readOnly = false }) {
  const { t } = useTranslation()
  const { formatNumber } = useFormat()
  const Icon = ICONS[meal.slot] || CookieRoundedIcon
  const items = meal.items || []
  return (
    <SectionCard
      title={t(`nutrition.slot.${meal.slot}`)}
      subtitle={items.length ? `${formatNumber(Math.round(meal.totals?.calories || 0))} ${t('nutrition.kcal')}` : undefined}
      icon={<Icon fontSize="small" />}
      action={!readOnly && <Button size="small" startIcon={<AddRoundedIcon />} onClick={() => onAdd(meal.slot)}>{t('nutrition.today.add')}</Button>}
    >
      {items.length === 0 ? (
        readOnly ? (
          <Typography variant="body2" color="text.secondary">{t('nutrition.today.nothingLogged')}</Typography>
        ) : (
          <Button fullWidth onClick={() => onAdd(meal.slot)} sx={{ border: '1px dashed', borderColor: 'divider', borderRadius: 3, py: 1.5, color: 'text.secondary' }} startIcon={<AddRoundedIcon />}>{t('nutrition.today.addFood')}</Button>
        )
      ) : (
        <>
          {items.map((it) => <ItemRow key={it.id} item={it} onEdit={onEdit} onDelete={onDelete} readOnly={readOnly} />)}
          <Stack direction="row" justifyContent="space-between" sx={{ mt: 1, pt: 1, borderTop: '1px solid', borderColor: 'divider' }}>
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>{t('nutrition.total')}</Typography>
            <MacroChips item={meal.totals || {}} />
          </Stack>
        </>
      )}
    </SectionCard>
  )
}
