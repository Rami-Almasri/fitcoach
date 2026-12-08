import { Box, Stack, Typography, alpha, useTheme } from '@mui/material'

/**
 * Branded full-page (or embedded) error layout with a giant athletic code number.
 * @param {{ code: string, title: React.ReactNode, description?: React.ReactNode, actions?: React.ReactNode, icon?: React.ReactNode, embedded?: boolean }} props
 */
export default function ErrorScreen({ code, title, description, actions, icon, embedded = false }) {
  const theme = useTheme()
  return (
    <Box
      component="main"
      sx={{
        minHeight: embedded ? 480 : '100vh',
        display: 'grid',
        placeItems: 'center',
        px: 2,
        py: 6,
        position: 'relative',
        overflow: 'hidden',
        bgcolor: embedded ? 'transparent' : 'background.default',
      }}
    >
      <Box aria-hidden sx={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: `radial-gradient(40% 40% at 50% 35%, ${alpha(theme.fc.brand.secondary, 0.18)} 0%, transparent 70%)` }} />
      <Stack alignItems="center" textAlign="center" sx={{ position: 'relative', maxWidth: 520 }}>
        <Typography
          aria-hidden
          sx={{
            fontFamily: theme.fc.displayFont,
            fontWeight: 800,
            fontSize: { xs: '7rem', md: '10rem' },
            lineHeight: 0.85,
            letterSpacing: '-0.02em',
            background: `linear-gradient(180deg, ${theme.palette.text.primary} 0%, ${alpha(theme.palette.text.primary, 0.08)} 100%)`,
            WebkitBackgroundClip: 'text',
            backgroundClip: 'text',
            color: 'transparent',
            userSelect: 'none',
          }}
        >
          {code}
        </Typography>
        {icon && <Box sx={{ mt: -3, mb: 1, color: theme.fc.brand.primary, '& svg': { fontSize: 40 } }}>{icon}</Box>}
        <Box sx={{ width: 48, height: 4, borderRadius: 2, background: theme.fc.gradients.primary, my: 2.5 }} />
        <Typography variant="h3" component="h1">
          {title}
        </Typography>
        {description && (
          <Typography variant="body1" color="text.secondary" sx={{ mt: 1.25 }}>
            {description}
          </Typography>
        )}
        {actions && (
          <Stack direction="row" spacing={1.25} sx={{ mt: 3.5 }} flexWrap="wrap" justifyContent="center" useFlexGap>
            {actions}
          </Stack>
        )}
      </Stack>
    </Box>
  )
}
