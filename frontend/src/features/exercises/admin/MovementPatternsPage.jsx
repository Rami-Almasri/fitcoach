import { Box, Stack, Typography } from '@mui/material'
import RouteRoundedIcon from '@mui/icons-material/RouteRounded'
import { useTranslation } from 'react-i18next'
import { movementPatternsApi } from '../lib/api'
import LookupAdminPage from './LookupAdminPage'

/** Admin → movement patterns. */
export default function MovementPatternsPage() {
  const { t } = useTranslation()
  return (
    <LookupAdminPage
      kind="patterns"
      api={movementPatternsApi}
      emptyIcon={<RouteRoundedIcon />}
      columns={[
        {
          field: 'name',
          headerName: t('exercises.lookups.fields.name'),
          sortable: true,
          primary: true,
          render: (r) => (
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Box sx={{ width: 38, height: 38, borderRadius: 2.5, display: 'grid', placeItems: 'center', bgcolor: 'action.selected', color: 'text.secondary', flexShrink: 0 }}>
                <RouteRoundedIcon fontSize="small" />
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="body2" sx={{ fontWeight: 650 }}>
                  {r.name}
                </Typography>
                <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', maxWidth: 420 }}>
                  {r.description || r.slug}
                </Typography>
              </Box>
            </Stack>
          ),
        },
      ]}
    />
  )
}
