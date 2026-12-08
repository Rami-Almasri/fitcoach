import { Box } from '@mui/material'
import { Navigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../../app/AuthProvider'
import { AdminPageHeader } from '../shared/ui'
import RolesBoard from './RolesBoard'
import { roleTemplatesApi } from '../api'

/** Platform role templates (super admin) — copied into every new gym. */
export default function RoleTemplatesPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  if (!user?.is_super_admin) return <Navigate to="/admin/roles" replace />
  return (
    <Box>
      <AdminPageHeader switcher={false} eyebrow={t('admin.common.platform')} title={t('admin.roles.templates')} subtitle={t('admin.roles.templatesSubtitle')} />
      <RolesBoard api={roleTemplatesApi} base="/admin/role-templates" queryKey={['admin', 'role-templates']} />
    </Box>
  )
}
