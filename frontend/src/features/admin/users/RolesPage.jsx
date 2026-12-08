import { Box, Button } from '@mui/material'
import LayersRoundedIcon from '@mui/icons-material/LayersRounded'
import { Link as RouterLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../../app/AuthProvider'
import { AdminPageHeader } from '../shared/ui'
import RolesBoard from './RolesBoard'
import { rolesApi } from '../api'

export default function RolesPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  return (
    <Box>
      <AdminPageHeader
        title={t('nav.roles')}
        subtitle={t('admin.roles.subtitle')}
        actions={user?.is_super_admin && <Button variant="outlined" color="inherit" startIcon={<LayersRoundedIcon />} component={RouterLink} to="/admin/role-templates">{t('admin.roles.templates')}</Button>}
      />
      <RolesBoard api={rolesApi} base="/admin/roles" queryKey={['admin', 'roles']} />
    </Box>
  )
}
