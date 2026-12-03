import { Box, Card, Stack, Typography, alpha, useTheme } from '@mui/material'

/**
 * Card container with optional header. The workhorse for page sections.
 *
 * @param {object} props
 * @param {React.ReactNode} [props.title]
 * @param {React.ReactNode} [props.subtitle]
 * @param {React.ReactNode} [props.icon]       Shown in a tinted tile before the title.
 * @param {React.ReactNode} [props.action]     Header end slot (button, menu, link).
 * @param {'default'|'hero'|'glass'|'accent'|'sunken'|'plain'} [props.variant]
 *   default: bordered surface · hero: brand gradient glow · glass: translucent blur ·
 *   accent: primary-tinted border/glow · sunken: inset background · plain: no border/background.
 * @param {boolean} [props.interactive]        Hover lift (use for clickable cards; pass onClick).
 * @param {number|object} [props.padding]      Content padding (theme spacing), default `{ xs: 2, md: 2.5 }`.
 * @param {boolean} [props.flush]              Remove content padding (tables, lists edge-to-edge).
 */
export default function SectionCard({ title, subtitle, icon, action, variant = 'default', interactive = false, padding, flush = false, children, sx, onClick, component, ...rest }) {
  const theme = useTheme()
  const brand = theme.fc.brand
  const variants = {
    default: {},
    hero: { background: theme.fc.gradients.hero, borderColor: alpha(brand.secondary, 0.25) },
    glass: { backgroundColor: alpha(theme.fc.surface.paper, 0.6), backdropFilter: 'blur(16px) saturate(140%)' },
    accent: { borderColor: alpha(brand.primary, 0.35), boxShadow: theme.fc.glow(brand.primary, 0.18) },
    sunken: { backgroundColor: theme.fc.surface.sunken },
    plain: { backgroundColor: 'transparent', border: 'none' },
  }
  const pad = padding ?? { xs: 2, md: 2.5 }
  const hasHeader = title || action || subtitle

  return (
    <Card
      component={component}
      onClick={onClick}
      sx={{
        position: 'relative',
        overflow: 'hidden',
        ...variants[variant],
        ...(interactive && {
          cursor: 'pointer',
          '&:hover': { transform: 'translateY(-2px)', borderColor: theme.fc.borderStrong, boxShadow: theme.palette.mode === 'dark' ? '0 12px 32px -16px rgba(0,0,0,.8)' : '0 12px 32px -16px rgba(15,20,25,.2)' },
          '&:focus-visible': { boxShadow: theme.fc.focusRing, outline: 'none' },
        }),
        ...sx,
      }}
      {...(interactive && onClick ? { tabIndex: 0, role: 'button', onKeyDown: (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onClick(e)) } : {})}
      {...rest}
    >
      {hasHeader && (
        <Stack direction="row" alignItems="center" spacing={1.5} sx={{ px: pad, pt: pad, pb: flush ? pad : 0 }}>
          {icon && (
            <Box sx={{ width: 34, height: 34, borderRadius: 2.5, display: 'grid', placeItems: 'center', flexShrink: 0, color: 'primary.main', bgcolor: alpha(theme.palette.primary.main, 0.12) }}>
              {icon}
            </Box>
          )}
          <Box sx={{ flex: 1, minWidth: 0 }}>
            {title && (
              <Typography variant="h5" component="h2" noWrap>
                {title}
              </Typography>
            )}
            {subtitle && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                {subtitle}
              </Typography>
            )}
          </Box>
          {action && <Box sx={{ flexShrink: 0 }}>{action}</Box>}
        </Stack>
      )}
      <Box sx={{ p: flush ? 0 : pad, pt: hasHeader && !flush ? 2 : undefined }}>{children}</Box>
    </Card>
  )
}
