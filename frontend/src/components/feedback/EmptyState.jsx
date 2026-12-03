import { Box, Button, Stack, Typography, alpha, useTheme } from '@mui/material'
import InboxRoundedIcon from '@mui/icons-material/InboxRounded'

/**
 * Friendly empty state with an inline-SVG illustration, title, description and CTA.
 *
 * @param {object} props
 * @param {React.ReactNode} [props.icon]        Icon in the illustration center (default inbox).
 * @param {React.ReactNode} props.title
 * @param {React.ReactNode} [props.description]
 * @param {{ label: string, onClick?: () => void, to?: string, icon?: React.ReactNode, component?: any }} [props.action]  Primary CTA.
 * @param {React.ReactNode} [props.secondaryAction]
 * @param {boolean} [props.compact]             Smaller paddings (inside cards/tables).
 */
export default function EmptyState({ icon, title, description, action, secondaryAction, compact = false, sx }) {
  const theme = useTheme()
  const c = theme.fc.brand.primary
  const s = theme.fc.brand.secondary
  const size = compact ? 88 : 120
  return (
    <Stack alignItems="center" justifyContent="center" textAlign="center" sx={{ py: compact ? 4 : 8, px: 2, ...sx }}>
      <Box sx={{ position: 'relative', width: size, height: size, mb: 2.5 }} aria-hidden>
        <svg width={size} height={size} viewBox="0 0 120 120" fill="none">
          <circle cx="60" cy="60" r="58" stroke={alpha(theme.palette.text.primary, 0.08)} strokeDasharray="3 6" />
          <circle cx="60" cy="60" r="42" fill={alpha(s, 0.08)} stroke={alpha(s, 0.25)} />
          <path d="M18 78 C 40 64, 56 92, 102 58" stroke={alpha(c, 0.55)} strokeWidth="2" strokeLinecap="round" />
          <circle cx="102" cy="58" r="4" fill={c} />
          <circle cx="22" cy="34" r="3" fill={alpha(s, 0.7)} />
        </svg>
        <Box sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', color: 'text.primary', '& svg': { fontSize: compact ? 28 : 36 } }}>
          {icon || <InboxRoundedIcon />}
        </Box>
      </Box>
      <Typography variant="h5" component="p">
        {title}
      </Typography>
      {description && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75, maxWidth: 420 }}>
          {description}
        </Typography>
      )}
      {(action || secondaryAction) && (
        <Stack direction="row" spacing={1} sx={{ mt: 2.5 }} flexWrap="wrap" justifyContent="center" useFlexGap>
          {action && (
            <Button variant="contained" onClick={action.onClick} startIcon={action.icon} {...(action.to ? { component: action.component, to: action.to } : {})}>
              {action.label}
            </Button>
          )}
          {secondaryAction}
        </Stack>
      )}
    </Stack>
  )
}
