import { useState } from 'react'
import { Box, Button, CircularProgress, Divider, InputAdornment, ListItemIcon, ListItemText, Menu, MenuItem, TextField, Typography, alpha, useTheme } from '@mui/material'
import PublicRoundedIcon from '@mui/icons-material/PublicRounded'
import ApartmentRoundedIcon from '@mui/icons-material/ApartmentRounded'
import UnfoldMoreRoundedIcon from '@mui/icons-material/UnfoldMoreRounded'
import SearchRoundedIcon from '@mui/icons-material/SearchRounded'
import CheckRoundedIcon from '@mui/icons-material/CheckRounded'
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { gymContextStore } from '../../../api/client'
import { useAuth } from '../../../app/AuthProvider'
import { useToast } from '../../../app/ToastProvider'
import useDebounce from '../../../hooks/useDebounce'
import { gymsApi } from '../api'

/**
 * Super-admin gym context switcher. Writes `fc_gym_id` (sent as X-Gym-Id by the API client),
 * refreshes the session and invalidates every cached query. Renders nothing for other users.
 */
export default function GymSwitcher({ size = 'medium' }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const { user, refreshUser } = useAuth()
  const qc = useQueryClient()
  const toast = useToast()
  const [anchor, setAnchor] = useState(null)
  const [search, setSearch] = useState('')
  const term = useDebounce(search, 300)
  const [currentId, setCurrentId] = useState(() => gymContextStore.get())
  const isSuper = Boolean(user?.is_super_admin)

  const current = useQuery({
    queryKey: ['admin', 'gym-switcher', 'current', currentId],
    queryFn: () => gymsApi.get(currentId),
    enabled: isSuper && Boolean(currentId),
    staleTime: 5 * 60 * 1000,
    retry: false,
  })
  const list = useQuery({
    queryKey: ['admin', 'gym-switcher', 'list', term],
    queryFn: () => gymsApi.list({ search: term, per_page: 20, sort: 'name' }),
    enabled: isSuper && Boolean(anchor),
    placeholderData: keepPreviousData,
  })

  if (!isSuper) return null

  const choose = async (id) => {
    setAnchor(null)
    const next = id ? String(id) : null
    if (next === currentId) return
    gymContextStore.set(next)
    setCurrentId(next)
    try {
      await refreshUser()
    } catch {
      /* session refresh is best-effort */
    }
    qc.invalidateQueries()
    toast.success(next ? t('admin.switcher.switched') : t('admin.switcher.platformOn'))
  }

  const label = currentId ? current.data?.name || `#${currentId}` : t('admin.switcher.platform')
  return (
    <>
      <Button
        variant="outlined"
        color="inherit"
        size={size}
        onClick={(e) => setAnchor(e.currentTarget)}
        startIcon={currentId ? <ApartmentRoundedIcon /> : <PublicRoundedIcon />}
        endIcon={<UnfoldMoreRoundedIcon />}
        aria-haspopup="menu"
        aria-label={t('admin.switcher.label')}
        sx={{
          borderColor: currentId ? alpha(theme.fc.brand.secondary, 0.5) : theme.fc.borderStrong,
          bgcolor: currentId ? alpha(theme.fc.brand.secondary, 0.1) : 'transparent',
          maxWidth: 260,
          '& .MuiButton-startIcon': { color: currentId ? 'secondary.main' : 'primary.main' },
        }}
      >
        <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {label}
        </Box>
      </Button>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)} slotProps={{ paper: { sx: { width: 300, maxHeight: 440 } } }}>
        <Box sx={{ px: 1.5, pt: 1, pb: 1 }} onKeyDown={(e) => e.stopPropagation()}>
          <Typography variant="eyebrow" color="text.secondary">
            {t('admin.switcher.label')}
          </Typography>
          <TextField
            autoFocus
            fullWidth
            size="small"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('common.search')}
            sx={{ mt: 1 }}
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchRoundedIcon fontSize="small" /></InputAdornment>, endAdornment: list.isFetching ? <CircularProgress size={14} /> : null } }}
          />
        </Box>
        <MenuItem onClick={() => choose(null)} selected={!currentId}>
          <ListItemIcon><PublicRoundedIcon fontSize="small" /></ListItemIcon>
          <ListItemText primary={t('admin.switcher.platform')} secondary={t('admin.switcher.platformHint')} />
          {!currentId && <CheckRoundedIcon fontSize="small" color="primary" />}
        </MenuItem>
        <Divider />
        {(list.data?.data || []).map((g) => (
          <MenuItem key={g.id} onClick={() => choose(g.id)} selected={String(g.id) === currentId}>
            <ListItemIcon>
              {g.logo_url ? <Box component="img" src={g.logo_url} alt="" sx={{ width: 20, height: 20, borderRadius: 1, objectFit: 'cover' }} /> : <ApartmentRoundedIcon fontSize="small" />}
            </ListItemIcon>
            <ListItemText primary={g.name} secondary={[g.city, g.country].filter(Boolean).join(', ') || g.slug} slotProps={{ primary: { noWrap: true } }} />
            {String(g.id) === currentId && <CheckRoundedIcon fontSize="small" color="primary" />}
          </MenuItem>
        ))}
        {list.isSuccess && !list.data?.data?.length && (
          <Typography variant="body2" color="text.secondary" sx={{ px: 2, py: 1.5 }}>
            {t('common.noOptions')}
          </Typography>
        )}
      </Menu>
    </>
  )
}
