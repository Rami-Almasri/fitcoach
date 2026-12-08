import { Alert, Button, Card, Stack } from '@mui/material'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded'
import ArchiveRoundedIcon from '@mui/icons-material/ArchiveRounded'
import UnarchiveRoundedIcon from '@mui/icons-material/UnarchiveRounded'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link as RouterLink, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { EmptyState, ErrorState, PageHeader, StatusChip } from '../../../components'
import { useCan } from '../../../app/AuthProvider'
import { useToast } from '../../../app/ToastProvider'
import { adminExercisesApi } from '../lib/api'
import ExerciseDetailView from '../components/ExerciseDetailView'
import { DetailPageSkeleton } from '../pages/ExerciseDetailPage'
import { EXERCISE_STATUS, useExerciseActions } from './AdminExercisesPage'
import { ScopeBadge, useAdminKey } from './shared'

/** Admin exercise detail: the shared detail layout plus management actions. */
export default function AdminExerciseDetailPage() {
  const { t } = useTranslation()
  const { id } = useParams()
  const key = useAdminKey()
  const qc = useQueryClient()
  const toast = useToast()
  const canCreate = useCan('exercises.create')
  const canUpdate = useCan('exercises.update')
  const actions = useExerciseActions()
  const query = useQuery({ queryKey: ['admin', 'exercises', 'detail', id, ...key], queryFn: () => adminExercisesApi.get(id), retry: (n, e) => e?.status !== 404 && n < 2 })
  const ex = query.data
  const refetch = () => qc.invalidateQueries({ queryKey: ['admin', 'exercises'] })
  const archive = useMutation({
    mutationFn: () => (ex.status === 'archived' ? actions.unarchive(ex) : actions.archive(ex)),
    onSuccess: refetch,
    onError: (e) => toast.error(e),
  })
  const duplicate = useMutation({ mutationFn: () => actions.duplicate(ex), onError: (e) => toast.error(e) })

  if (query.isLoading) return <DetailPageSkeleton />
  if (query.isError)
    return (
      <Card>
        {query.error?.status === 404 ? (
          <EmptyState title={t('exercises.detail.notFound')} description={t('exercises.detail.notFoundText')} action={{ label: t('exercises.detail.backToLibrary'), component: RouterLink, to: '/admin/exercises' }} />
        ) : (
          <ErrorState error={query.error} onRetry={query.refetch} />
        )}
      </Card>
    )

  const editable = canUpdate && ex.can_edit && !ex.deleted_at
  return (
    <>
      <PageHeader
        title={ex.name}
        subtitle={
          <Stack direction="row" spacing={1} alignItems="center" component="span">
            <StatusChip status={ex.status} map={EXERCISE_STATUS} />
            <ScopeBadge row={ex} />
          </Stack>
        }
        actions={
          <>
            {editable && (
              <Button variant="outlined" color="inherit" startIcon={ex.status === 'archived' ? <UnarchiveRoundedIcon /> : <ArchiveRoundedIcon />} onClick={() => archive.mutate()} disabled={archive.isPending}>
                {ex.status === 'archived' ? t('exercises.admin.unarchive') : t('exercises.admin.archive')}
              </Button>
            )}
            {canCreate && (
              <Button variant={editable ? 'outlined' : 'contained'} color={editable ? 'inherit' : 'primary'} startIcon={<ContentCopyRoundedIcon />} onClick={() => duplicate.mutate()} disabled={duplicate.isPending}>
                {editable ? t('exercises.detail.duplicate') : t('exercises.admin.duplicateToCustomize')}
              </Button>
            )}
            {editable && (
              <Button variant="contained" startIcon={<EditRoundedIcon />} component={RouterLink} to="edit">
                {t('common.edit')}
              </Button>
            )}
          </>
        }
      />
      <ExerciseDetailView
        exercise={ex}
        linkFor={(item) => `/admin/exercises/${item.id}`}
        banner={
          !ex.can_edit && (
            <Alert severity="info" sx={{ mb: 2 }}>
              {t('exercises.globalHint')}
            </Alert>
          )
        }
      />
    </>
  )
}
