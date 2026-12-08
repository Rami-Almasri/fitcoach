import { Box, Button, Stack, Typography, alpha } from '@mui/material'
import RouteRoundedIcon from '@mui/icons-material/RouteRounded'
import { Link as RouterLink } from 'react-router-dom'
import { useCan } from '../../../app/AuthProvider'
import CategoryRoundedIcon from '@mui/icons-material/CategoryRounded'
import { useTranslation } from 'react-i18next'
import { categoriesApi } from '../lib/api'
import { CategoryIcon } from '../components/meta'
import LookupAdminPage from './LookupAdminPage'
import { Swatch } from './shared'

/** Admin → exercise categories: colour + icon chips. */
export default function CategoriesPage() {
  const { t } = useTranslation()
  const canPatterns = useCan('categories.manage')
  return (
    <LookupAdminPage
      kind="categories"
      api={categoriesApi}
      emptyIcon={<CategoryRoundedIcon />}
      headerExtra={
        canPatterns && (
          <Button variant="outlined" color="inherit" startIcon={<RouteRoundedIcon />} component={RouterLink} to="/admin/movement-patterns">
            {t('exercises.lookups.patterns.title')}
          </Button>
        )
      }
      columns={[
        {
          field: 'name',
          headerName: t('exercises.lookups.fields.name'),
          sortable: true,
          primary: true,
          render: (r) => {
            const c = r.color || '#8A94A6'
            return (
              <Stack direction="row" spacing={1.5} alignItems="center">
                <Box sx={{ width: 38, height: 38, borderRadius: 2.5, display: 'grid', placeItems: 'center', color: c, bgcolor: alpha(c, 0.14), border: `1px solid ${alpha(c, 0.3)}`, flexShrink: 0 }}>
                  <CategoryIcon icon={r.icon} fontSize="small" />
                </Box>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 650 }}>
                    {r.name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', maxWidth: 360 }}>
                    {r.description || r.slug}
                  </Typography>
                </Box>
              </Stack>
            )
          },
        },
        {
          field: 'color',
          headerName: t('exercises.lookups.fields.color'),
          hideOnMobile: true,
          render: (r) => (
            <Stack direction="row" spacing={1} alignItems="center">
              <Swatch color={r.color} />
              <Typography variant="caption" sx={{ fontFamily: 'monospace' }} dir="ltr">
                {r.color || '—'}
              </Typography>
            </Stack>
          ),
        },
      ]}
    />
  )
}
