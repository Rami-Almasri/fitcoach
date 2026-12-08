import { useState } from 'react'
import { Checkbox, InputAdornment, List, ListItemAvatar, ListItemButton, ListItemText, Skeleton, Stack, TextField, Typography } from '@mui/material'
import SearchRoundedIcon from '@mui/icons-material/SearchRounded'
import PersonSearchRoundedIcon from '@mui/icons-material/PersonSearchRounded'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import UserAvatar from '../../components/display/UserAvatar'
import EmptyState from '../../components/feedback/EmptyState'
import ErrorState from '../../components/feedback/ErrorState'
import useDebounce from '../../hooks/useDebounce'
import { messagingApi } from './api'

/** Searchable contact list (GET /messaging/contacts). `multiple` shows checkboxes. */
export default function ContactPicker({ multiple = false, selected = [], onToggle, onPick, staffOnly = false, excludeIds = [] }) {
  const { t } = useTranslation()
  const [search, setSearch] = useState('')
  const term = useDebounce(search, 300)
  const q = useQuery({
    queryKey: ['messaging', 'contacts', term],
    queryFn: () => messagingApi.contacts({ search: term || undefined, per_page: 30 }),
    placeholderData: keepPreviousData,
  })
  const rows = (q.data?.data || []).filter((c) => !excludeIds.includes(c.id) && (!staffOnly || c.kind !== 'player'))
  return (
    <Stack spacing={1.5}>
      <TextField
        autoFocus size="small" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('messaging.searchContacts')}
        slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchRoundedIcon fontSize="small" /></InputAdornment> }, htmlInput: { 'aria-label': t('messaging.searchContacts') } }}
      />
      {q.isLoading ? (
        <Stack spacing={1}>{[0, 1, 2, 3].map((i) => <Skeleton key={i} variant="rounded" height={52} />)}</Stack>
      ) : q.isError ? (
        <ErrorState compact error={q.error} onRetry={q.refetch} />
      ) : rows.length === 0 ? (
        <EmptyState compact icon={<PersonSearchRoundedIcon />} title={t('messaging.noContacts')} description={t('messaging.noContactsText')} />
      ) : (
        <List dense disablePadding sx={{ maxHeight: 340, overflowY: 'auto' }}>
          {rows.map((c) => {
            const checked = selected.some((s) => s.id === c.id)
            return (
              <ListItemButton key={c.id} onClick={() => (multiple ? onToggle(c) : onPick(c))} sx={{ borderRadius: 2 }}>
                {multiple && <Checkbox edge="start" checked={checked} tabIndex={-1} disableRipple inputProps={{ 'aria-label': c.name }} />}
                <ListItemAvatar><UserAvatar name={c.name} src={c.avatar_url} size={36} /></ListItemAvatar>
                <ListItemText primary={c.name} slotProps={{ primary: { sx: { fontWeight: 600 } } }} />
                <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'capitalize' }}>{c.kind}</Typography>
              </ListItemButton>
            )
          })}
        </List>
      )}
    </Stack>
  )
}
