import { useEffect, useState } from 'react'
import { Box, Button, Stack, TextField, Typography } from '@mui/material'
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link as RouterLink, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import PageHeader from '../../../components/display/PageHeader'
import SectionCard from '../../../components/display/SectionCard'
import StatusChip from '../../../components/display/StatusChip'
import UserAvatar from '../../../components/display/UserAvatar'
import ErrorState from '../../../components/feedback/ErrorState'
import { DetailSkeleton } from '../../../components/feedback/LoadingState'
import { useToast } from '../../../app/ToastProvider'
import useFormat from '../../../hooks/useFormat'
import { coachCheckInsApi } from '../api'
import AnswerView from './AnswerView'
import { CHECKIN_STATUS } from './statuses'
import '../i18n'

export default function ReviewPage() {
  const { id } = useParams()
  const { t } = useTranslation()
  const toast = useToast()
  const qc = useQueryClient()
  const { formatDateTime } = useFormat()
  const [feedback, setFeedback] = useState('')
  const q = useQuery({ queryKey: ['progress', 'checkin', id], queryFn: () => coachCheckInsApi.get(id) })
  useEffect(() => { if (q.data) setFeedback(q.data.coach_feedback || '') }, [q.data])
  const review = useMutation({
    mutationFn: () => coachCheckInsApi.review(id, feedback.trim() || null),
    onSuccess: () => { toast.success(t('progress.checkins.reviewedToast')); qc.invalidateQueries({ queryKey: ['progress'] }); qc.invalidateQueries({ queryKey: ['dashboard'] }) },
    onError: (e) => toast.error(e),
  })
  if (q.isLoading) return <DetailSkeleton />
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />
  const c = q.data
  const canReview = c.status === 'submitted' || c.status === 'reviewed'
  return (
    <Stack spacing={3}>
      <PageHeader
        title={c.form?.name} breadcrumbs={false}
        subtitle={<Stack direction="row" spacing={1.5} alignItems="center" component="span"><UserAvatar name={c.player?.name} src={c.player?.avatar_url} size={28} /><span>{c.player?.name}</span><StatusChip status={c.status} map={CHECKIN_STATUS} /></Stack>}
        actions={c.player?.id && <Button component={RouterLink} to={`/coach/players/${c.player.id}`}>{t('progress.checkins.openProfile')}</Button>}
      />
      <SectionCard title={t('progress.checkins.answers')} subtitle={c.submitted_at ? t('progress.checkins.submittedOn', { date: formatDateTime(c.submitted_at, { dateStyle: 'medium', timeStyle: 'short' }) }) : undefined}>
        <Box sx={{ mt: 1, '& > *:not(:last-child)': { borderBottom: 1, borderColor: 'divider' } }}>
          {(c.questions || []).map((qq) => <AnswerView key={qq.id} q={qq} />)}
          {!c.questions?.length && <Typography color="text.secondary" sx={{ py: 2 }}>{t('progress.checkins.notSubmitted')}</Typography>}
        </Box>
      </SectionCard>
      {canReview && (
        <SectionCard title={t('progress.checkins.feedback')} subtitle={c.reviewer ? t('progress.checkins.reviewedBy', { name: c.reviewer.name }) : undefined}>
          <Stack spacing={2} sx={{ mt: 2 }}>
            <TextField multiline minRows={3} fullWidth value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder={t('progress.checkins.feedbackPlaceholder')} inputProps={{ maxLength: 5000, 'aria-label': t('progress.checkins.feedback') }} />
            <Button variant="contained" startIcon={<TaskAltRoundedIcon />} disabled={review.isPending} onClick={() => review.mutate()} sx={{ alignSelf: 'flex-start' }}>
              {t(c.status === 'reviewed' ? 'progress.checkins.updateReview' : 'progress.checkins.markReviewed')}
            </Button>
          </Stack>
        </SectionCard>
      )}
    </Stack>
  )
}
