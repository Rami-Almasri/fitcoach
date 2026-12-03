import { Avatar, Badge, Box, Stack, Typography } from '@mui/material'

const PALETTE = ['#7C5CFF', '#22D3EE', '#F59E0B', '#EC4899', '#10B981', '#3B82F6', '#F97316', '#A3E635']

function initialsOf(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] || '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || '?'
}

function colorOf(seed = '') {
  let h = 0
  for (let i = 0; i < seed.length; i += 1) h = (h * 31 + seed.charCodeAt(i)) >>> 0
  return PALETTE[h % PALETTE.length]
}

/**
 * Avatar with image, deterministic colored initials fallback, optional online dot and name/subtitle.
 *
 * @param {object} props
 * @param {string} [props.name]
 * @param {string} [props.src]
 * @param {number} [props.size=36]
 * @param {boolean} [props.online]       Shows a status dot.
 * @param {boolean} [props.showName]     Render name + subtitle next to the avatar.
 * @param {React.ReactNode} [props.subtitle]
 * @param {object} [props.user]          Shortcut: `{ name, avatar_url, email }`.
 */
export default function UserAvatar({ name, src, size = 36, online, showName = false, subtitle, user, sx }) {
  const n = name || user?.name || ''
  const s = src || user?.avatar_url || undefined
  const color = colorOf(n || user?.email || '')
  const avatar = (
    <Avatar
      src={s}
      alt={n}
      sx={{ width: size, height: size, fontSize: size * 0.38, bgcolor: color, color: '#0A0C0F', border: '1px solid', borderColor: 'divider', ...(!showName && sx) }}
    >
      {initialsOf(n)}
    </Avatar>
  )
  const withDot =
    online === undefined ? (
      avatar
    ) : (
      <Badge
        overlap="circular"
        variant="dot"
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        sx={{ '& .MuiBadge-badge': { bgcolor: online ? 'success.main' : 'text.disabled', width: 10, height: 10, borderRadius: '50%', border: '2px solid', borderColor: 'background.paper' } }}
      >
        {avatar}
      </Badge>
    )
  if (!showName) return withDot
  return (
    <Stack direction="row" spacing={1.25} alignItems="center" sx={{ minWidth: 0, ...sx }}>
      {withDot}
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
          {n}
        </Typography>
        {(subtitle || user?.email) && (
          <Typography variant="caption" color="text.secondary" noWrap component="div">
            {subtitle ?? user?.email}
          </Typography>
        )}
      </Box>
    </Stack>
  )
}
