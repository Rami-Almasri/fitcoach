import { useState } from 'react'
import { Box, InputAdornment, List, ListItemButton, ListItemText, Skeleton, Stack, TextField, Typography } from '@mui/material'
import SearchRoundedIcon from '@mui/icons-material/SearchRounded'
import RestaurantRoundedIcon from '@mui/icons-material/RestaurantRounded'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorState from '../../../components/feedback/ErrorState'
import useDebounce from '../../../hooks/useDebounce'
import useFormat from '../../../hooks/useFormat'
import { foodsApi } from '../api'

export function useServingUnits() {
  return useQuery({ queryKey: ['nutrition', 'serving-units'], queryFn: () => foodsApi.units(), staleTime: 10 * 60 * 1000 })
}
export function useFoodCategories() {
  return useQuery({ queryKey: ['nutrition', 'food-categories'], queryFn: () => foodsApi.categories(), staleTime: 10 * 60 * 1000 })
}

/** Debounced food search (GET /foods?search=). Never loads the whole catalogue. */
export default function FoodSearch({ onPick, autoFocus = true, maxHeight = 360 }) {
  const { t } = useTranslation()
  const { formatNumber } = useFormat()
  const [text, setText] = useState('')
  const term = useDebounce(text.trim(), 300)
  const q = useQuery({
    queryKey: ['nutrition', 'foods', term],
    queryFn: ({ signal }) => foodsApi.search({ search: term || undefined, per_page: 20 }, { signal }),
    placeholderData: keepPreviousData,
  })
  const rows = q.data?.data || []
  return (
    <Stack spacing={1.5}>
      <TextField
        autoFocus={autoFocus} fullWidth size="small" value={text} onChange={(e) => setText(e.target.value)} placeholder={t('nutrition.food.searchPlaceholder')}
        slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchRoundedIcon fontSize="small" /></InputAdornment>, sx: { borderRadius: 3 } }, htmlInput: { 'aria-label': t('nutrition.food.searchPlaceholder') } }}
      />
      {q.isLoading ? (
        <Stack spacing={1}>{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} variant="rounded" height={54} />)}</Stack>
      ) : q.isError ? (
        <ErrorState compact error={q.error} onRetry={q.refetch} />
      ) : rows.length === 0 ? (
        <EmptyState compact icon={<RestaurantRoundedIcon />} title={t('nutrition.food.noResults')} description={t('nutrition.food.noResultsText')} />
      ) : (
        <List disablePadding sx={{ maxHeight, overflowY: 'auto', opacity: q.isPlaceholderData ? 0.6 : 1, transition: 'opacity .15s' }}>
          {rows.map((f) => (
            <ListItemButton key={f.id} onClick={() => onPick(f)} sx={{ borderRadius: 2.5, py: 1 }}>
              <ListItemText
                primary={f.name}
                secondary={`${f.brand ? `${f.brand} · ` : ''}${formatNumber(f.serving_size)} ${f.serving_unit?.code || ''}`}
                slotProps={{ primary: { sx: { fontWeight: 600 }, noWrap: true }, secondary: { noWrap: true } }}
              />
              <Box sx={{ textAlign: 'end', paddingInlineStart: 1, flexShrink: 0 }}>
                <Typography className="fc-num" sx={{ fontWeight: 700 }}>{formatNumber(f.calories)}</Typography>
                <Typography variant="caption" color="text.secondary">{t('nutrition.kcal')}</Typography>
              </Box>
            </ListItemButton>
          ))}
        </List>
      )}
    </Stack>
  )
}
