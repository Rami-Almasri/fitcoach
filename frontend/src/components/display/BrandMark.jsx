import { Box, Stack, Typography, alpha, useTheme } from '@mui/material'
import { useBranding } from '../../app/theme/ThemeProvider'

/**
 * Brand logo: tenant logo image when available, otherwise a generated monogram mark.
 * @param {{ size?: number, withName?: boolean, nameVariant?: string }} props
 */
export default function BrandMark({ size = 36, withName = false, sx }) {
  const theme = useTheme()
  const { logoUrl, appName } = useBranding()
  const initial = (appName || 'F').trim().charAt(0).toUpperCase()
  const mark = logoUrl ? (
    <Box component="img" src={logoUrl} alt={appName} sx={{ height: size, maxWidth: size * 3.5, objectFit: 'contain', display: 'block' }} />
  ) : (
    <Box
      aria-hidden={withName}
      aria-label={withName ? undefined : appName}
      sx={{
        width: size,
        height: size,
        borderRadius: size * 0.3 + 'px',
        display: 'grid',
        placeItems: 'center',
        background: theme.fc.gradients.primary,
        color: theme.fc.brand.primaryContrast,
        boxShadow: `0 8px 24px -8px ${alpha(theme.fc.brand.primary, 0.7)}, inset 0 1px 0 ${alpha('#fff', 0.35)}`,
        fontFamily: theme.fc.displayFont,
        fontWeight: 800,
        fontSize: size * 0.56,
        lineHeight: 1,
        flexShrink: 0,
      }}
    >
      {initial}
    </Box>
  )
  if (!withName || logoUrl) return <Box sx={{ display: 'inline-flex', ...sx }}>{mark}</Box>
  return (
    <Stack direction="row" alignItems="center" spacing={1.25} sx={{ minWidth: 0, ...sx }}>
      {mark}
      <Typography sx={{ fontFamily: theme.fc.displayFont, fontWeight: 800, fontSize: size * 0.62, textTransform: 'uppercase', letterSpacing: '0.01em', lineHeight: 1 }} noWrap>
        {appName}
      </Typography>
    </Stack>
  )
}
