import { Avatar, Box, Chip, IconButton, LinearProgress, Stack, Tooltip, Typography, alpha, useTheme } from '@mui/material'
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded'
import { useTranslation } from 'react-i18next'
import useFormat from '../../../hooks/useFormat'

const MEDAL = { 1: '#F5C542', 2: '#B8C0CC', 3: '#CD7F32' }
const initials = (name = '') => String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase()

/**
 * Ranked participant list with progress bars against the challenge target.
 * @param {{ challenge: object, highlightId?: number, actions?: (p) => {key,label,icon,onClick,color?}[], showStatus?: boolean }} props
 */
export default function ParticipantsBoard({ challenge, highlightId, actions, showStatus = false }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const { formatNumber, formatDate } = useFormat()
  const target = Number(challenge.target_value) || 0
  const rows = challenge.top_participants || []
  return (
    <Stack component="ol" spacing={0.75} sx={{ listStyle: 'none', m: 0, p: 0 }}>
      {rows.map((p) => {
        const pct = target ? Math.min(100, (Number(p.progress) / target) * 100) : 0
        const me = highlightId && p.player_id === highlightId
        const medal = p.joined_at ? MEDAL[p.rank] : null
        const done = Boolean(p.completed_at)
        return (
          <Stack
            component="li"
            key={p.player_id}
            direction="row"
            spacing={1.5}
            alignItems="center"
            aria-current={me ? 'true' : undefined}
            sx={{ p: 1.25, borderRadius: 3, border: `1px solid ${me ? alpha(theme.fc.brand.primary, 0.45) : theme.fc.border}`, bgcolor: me ? alpha(theme.fc.brand.primary, 0.08) : 'transparent' }}
          >
            <Box className="fc-num" sx={{ width: 30, height: 30, flexShrink: 0, borderRadius: '50%', display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: '0.85rem', bgcolor: medal ? medal : 'action.selected', color: medal ? '#1a1a1a' : 'text.secondary' }}>
              {p.joined_at ? p.rank ?? '–' : '–'}
            </Box>
            <Avatar alt="" sx={{ width: 34, height: 34, fontSize: '0.8rem', fontWeight: 700, display: { xs: 'none', sm: 'flex' } }}>{initials(p.display_name)}</Avatar>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between">
                <Typography variant="body2" sx={{ fontWeight: me ? 800 : 600 }} noWrap>
                  {p.display_name || '—'}
                  {me && <Chip size="small" color="primary" label={t('gamification.you')} sx={{ ml: 0.75, height: 18, fontSize: '0.65rem' }} />}
                </Typography>
                <Stack direction="row" spacing={0.5} alignItems="center" sx={{ flexShrink: 0 }}>
                  {done && <Tooltip title={formatDate(p.completed_at)}><CheckCircleRoundedIcon color="success" sx={{ fontSize: 18 }} /></Tooltip>}
                  <Typography variant="caption" className="fc-num" sx={{ fontWeight: 700 }}>
                    {formatNumber(p.progress)} / {formatNumber(target)}
                  </Typography>
                </Stack>
              </Stack>
              <LinearProgress variant="determinate" value={pct} color={done ? 'success' : 'primary'} aria-label={p.display_name || ''} sx={{ mt: 0.75, height: 6, borderRadius: 3 }} />
              {showStatus && (
                <Typography variant="caption" color="text.secondary">
                  {done ? t('gamification.staff.completedStatus') : p.joined_at ? `${t('gamification.staff.joinedStatus')} · ${formatDate(p.joined_at)}` : t('gamification.staff.invitedStatus')}
                </Typography>
              )}
            </Box>
            {actions && (
              <Stack direction="row" spacing={0.25} sx={{ flexShrink: 0 }}>
                {actions(p).filter((a) => a && !a.hidden).map((a) => (
                  <Tooltip key={a.key} title={a.label}>
                    <IconButton size="small" color={a.color || 'default'} onClick={() => a.onClick(p)} aria-label={a.label}>{a.icon}</IconButton>
                  </Tooltip>
                ))}
              </Stack>
            )}
          </Stack>
        )
      })}
    </Stack>
  )
}
