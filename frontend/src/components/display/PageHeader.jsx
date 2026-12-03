import { Box, Breadcrumbs, Link, Stack, Typography } from '@mui/material'
import { Link as RouterLink, useMatches } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import usePageTitle from '../../hooks/usePageTitle'

/**
 * Builds breadcrumbs from route `handle.crumb` (an i18n key or `(match) => string`).
 * @returns {{label: string, to?: string}[]}
 */
export function useRouteCrumbs() {
  const matches = useMatches()
  const { t } = useTranslation()
  const crumbs = matches
    .filter((m) => m.handle?.crumb)
    .map((m) => ({ label: typeof m.handle.crumb === 'function' ? m.handle.crumb(m, t) : t(m.handle.crumb), to: m.pathname }))
  return crumbs.map((c, i) => (i === crumbs.length - 1 ? { label: c.label } : c))
}

/**
 * Page title block. Sets the document title too.
 *
 * @param {object} props
 * @param {React.ReactNode} props.title
 * @param {React.ReactNode} [props.subtitle]
 * @param {string} [props.eyebrow]           Small uppercase label above the title.
 * @param {{label: string, to?: string}[]|false} [props.breadcrumbs]  Defaults to route crumbs; `false` hides.
 * @param {React.ReactNode} [props.actions]  Buttons rendered at the end (wrap on mobile).
 * @param {string} [props.documentTitle]     Override for document.title (defaults to `title` when it is a string).
 * @param {React.ReactNode} [props.children] Extra content under the title (tabs, chips…).
 */
export default function PageHeader({ title, subtitle, eyebrow, breadcrumbs, actions, documentTitle, children, sx }) {
  const routeCrumbs = useRouteCrumbs()
  usePageTitle(documentTitle || (typeof title === 'string' ? title : undefined))
  const crumbs = breadcrumbs === false ? [] : breadcrumbs || routeCrumbs

  return (
    <Box component="header" sx={{ mb: { xs: 2.5, md: 3.5 }, ...sx }}>
      {crumbs.length > 1 && (
        <Breadcrumbs aria-label="breadcrumb" sx={{ mb: 1.25, color: 'text.secondary' }}>
          {crumbs.map((c, i) =>
            c.to ? (
              <Link key={i} component={RouterLink} to={c.to} color="inherit" sx={{ fontWeight: 500 }}>
                {c.label}
              </Link>
            ) : (
              <Typography key={i} variant="body2" color="text.primary" sx={{ fontWeight: 500 }}>
                {c.label}
              </Typography>
            ),
          )}
        </Breadcrumbs>
      )}
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ xs: 'flex-start', sm: 'flex-end' }} justifyContent="space-between">
        <Box sx={{ minWidth: 0 }}>
          {eyebrow && (
            <Typography variant="eyebrow" sx={{ color: 'primary.main', display: 'block', mb: 0.75 }}>
              {eyebrow}
            </Typography>
          )}
          <Typography variant="h2" component="h1" sx={{ fontSize: { xs: '1.5rem', md: '1.875rem' } }}>
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="body1" color="text.secondary" sx={{ mt: 0.75, maxWidth: 720 }}>
              {subtitle}
            </Typography>
          )}
        </Box>
        {actions && (
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ flexShrink: 0 }}>
            {actions}
          </Stack>
        )}
      </Stack>
      {children && <Box sx={{ mt: 2 }}>{children}</Box>}
    </Box>
  )
}
