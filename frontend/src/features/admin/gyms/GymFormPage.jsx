import { Box } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../../app/AuthProvider'
import ErrorState from '../../../components/feedback/ErrorState'
import { DetailSkeleton } from '../../../components/feedback/LoadingState'
import { AdminPageHeader } from '../shared/ui'
import GymEditor from './GymEditor'
import { gymsApi } from '../api'

export default function GymFormPage() {
  const { id } = useParams()
  const { t } = useTranslation()
  const { user } = useAuth()
  const navigate = useNavigate()
  const editing = Boolean(id)
  const q = useQuery({ queryKey: ['admin', 'gyms', 'detail', id], queryFn: () => gymsApi.get(id), enabled: editing && Boolean(user?.is_super_admin) })

  if (!user?.is_super_admin) return <Navigate to="/admin/my-gym" replace />

  return (
    <Box>
      <AdminPageHeader
        switcher={false}
        eyebrow={t('admin.common.platform')}
        title={editing ? q.data?.name || t('admin.gyms.edit') : t('admin.gyms.new')}
        subtitle={editing ? t('admin.gyms.editSubtitle') : t('admin.gyms.newSubtitle')}
      />
      {editing && q.isLoading && <DetailSkeleton />}
      {editing && q.isError && <ErrorState error={q.error} onRetry={() => q.refetch()} />}
      {(!editing || q.data) && (
        <GymEditor
          key={q.data?.updated_at || 'new'}
          mode={editing ? 'edit' : 'create'}
          gym={q.data}
          api={gymsApi}
          onCancel={() => navigate(-1)}
          onSaved={(g) => navigate(`/admin/gyms/${g.id}`)}
        />
      )}
    </Box>
  )
}
