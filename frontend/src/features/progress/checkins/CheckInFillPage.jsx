import { useMemo, useState } from 'react'
import { Alert, Box, Button, LinearProgress, Stack, Typography, useMediaQuery, useTheme } from '@mui/material'
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded'
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded'
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import PageHeader from '../../../components/display/PageHeader'
import SectionCard from '../../../components/display/SectionCard'
import StatusChip from '../../../components/display/StatusChip'
import ErrorState from '../../../components/feedback/ErrorState'
import { DetailSkeleton } from '../../../components/feedback/LoadingState'
import { flipInRtl } from '../../../components/rtl'
import { useToast } from '../../../app/ToastProvider'
import { playerCheckInsApi } from '../api'
import AnswerView from './AnswerView'
import QuestionInput, { hasAnswer } from './QuestionInput'
import { CHECKIN_STATUS } from './statuses'
import '../i18n'

function validate(q, v, t) {
  if (q.is_required && !hasAnswer(v)) return t('progress.checkins.requiredError')
  if (hasAnswer(v) && q.type === 'number') {
    const n = Number(v)
    if (Number.isNaN(n)) return t('progress.checkins.numberError')
    if (q.min != null && n < Number(q.min)) return t('progress.checkins.minError', { min: q.min })
    if (q.max != null && n > Number(q.max)) return t('progress.checkins.maxError', { max: q.max })
  }
  return null
}

function buildBody(questions, answers) {
  const files = questions.some((q) => answers[q.id] instanceof File)
  if (!files) {
    const out = {}
    questions.forEach((q) => { if (hasAnswer(answers[q.id])) out[q.id] = q.type === 'number' ? Number(answers[q.id]) : answers[q.id] })
    return { answers: out }
  }
  const form = new FormData()
  questions.forEach((q) => {
    const v = answers[q.id]
    if (!hasAnswer(v)) return
    if (v instanceof File) form.append(`answers[${q.id}]`, v)
    else if (Array.isArray(v)) v.forEach((x) => form.append(`answers[${q.id}][]`, x))
    else if (typeof v === 'boolean') form.append(`answers[${q.id}]`, v ? '1' : '0')
    else form.append(`answers[${q.id}]`, v)
  })
  return form
}

/** Fill a check-in (one question per screen on mobile, single scroll on desktop). Submitted ones show read-only detail + feedback. */
export default function CheckInFillPage() {
  const { id } = useParams()
  const { t } = useTranslation()
  const theme = useTheme()
  const mobile = useMediaQuery(theme.breakpoints.down('md'))
  const toast = useToast()
  const qc = useQueryClient()
  const navigate = useNavigate()
  const [answers, setAnswers] = useState({})
  const [errors, setErrors] = useState({})
  const [step, setStep] = useState(0)
  const [done, setDone] = useState(false)
  const q = useQuery({ queryKey: ['progress', 'my-checkin', id], queryFn: () => playerCheckInsApi.get(id) })
  const questions = useMemo(() => q.data?.questions || [], [q.data])

  const submit = useMutation({
    mutationFn: () => playerCheckInsApi.submit(id, buildBody(questions, answers)),
    onSuccess: () => { setDone(true); qc.invalidateQueries({ queryKey: ['progress'] }); qc.invalidateQueries({ queryKey: ['dashboard'] }) },
    onError: (e) => {
      if (e?.status === 422 && e.errors) {
        const next = {}
        Object.entries(e.errors).forEach(([k, m]) => { const qid = k.split('.')[1]; if (qid) next[qid] = Array.isArray(m) ? m[0] : m })
        setErrors(next)
        const first = questions.findIndex((x) => next[x.id])
        if (first >= 0) setStep(first)
      }
      toast.error(e)
    },
  })

  if (q.isLoading) return <DetailSkeleton />
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />
  const c = q.data

  if (done) {
    return (
      <Stack alignItems="center" spacing={2} sx={{ py: 8, textAlign: 'center' }}>
        <CheckCircleRoundedIcon color="success" sx={{ fontSize: 80 }} />
        <Typography variant="h3">{t('progress.checkins.doneTitle')}</Typography>
        <Typography color="text.secondary" sx={{ maxWidth: 360 }}>{t('progress.checkins.doneText')}</Typography>
        <Button variant="contained" component={RouterLink} to="/player/check-ins">{t('progress.checkins.backToList')}</Button>
      </Stack>
    )
  }

  if (!c.is_open) {
    return (
      <Stack spacing={3}>
        <PageHeader title={c.form?.name} subtitle={<StatusChip status={c.status} map={CHECKIN_STATUS} />} />
        {c.coach_feedback && (
          <SectionCard variant="accent" title={t('progress.checkins.coachFeedback')} subtitle={c.reviewer?.name}>
            <Typography sx={{ mt: 1.5, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{c.coach_feedback}</Typography>
          </SectionCard>
        )}
        <SectionCard title={t('progress.checkins.yourAnswers')}>
          <Box sx={{ mt: 1, '& > *:not(:last-child)': { borderBottom: 1, borderColor: 'divider' } }}>{questions.map((qq) => <AnswerView key={qq.id} q={qq} />)}</Box>
        </SectionCard>
      </Stack>
    )
  }

  const setAnswer = (qid, v) => { setAnswers((s) => ({ ...s, [qid]: v })); setErrors((s) => ({ ...s, [qid]: null })) }
  const check = (list) => {
    const next = {}
    list.forEach((qq) => { const e = validate(qq, answers[qq.id], t); if (e) next[qq.id] = e })
    setErrors((s) => ({ ...s, ...next }))
    return next
  }
  const finish = () => {
    const errs = check(questions)
    const first = questions.findIndex((x) => errs[x.id])
    if (first >= 0) { setStep(first); return }
    submit.mutate()
  }
  const total = questions.length
  const cur = questions[step]

  return (
    <Stack spacing={3} sx={{ maxWidth: 720, mx: 'auto' }}>
      <PageHeader title={c.form?.name} subtitle={c.form?.description} />
      {mobile ? (
        <>
          <Box>
            <Stack direction="row" justifyContent="space-between"><Typography variant="caption" color="text.secondary">{t('progress.checkins.stepOf', { n: step + 1, total })}</Typography></Stack>
            <LinearProgress variant="determinate" value={((step + 1) / total) * 100} sx={{ mt: 0.5, height: 6, borderRadius: 3 }} aria-label={t('progress.checkins.progress')} />
          </Box>
          <SectionCard sx={{ minHeight: 280 }}>{cur && <QuestionInput key={cur.id} q={cur} value={answers[cur.id]} onChange={(v) => setAnswer(cur.id, v)} error={errors[cur.id]} />}</SectionCard>
          <Stack direction="row" spacing={1.5}>
            <Button variant="outlined" startIcon={<ArrowBackRoundedIcon sx={flipInRtl} />} disabled={step === 0} onClick={() => setStep((s) => s - 1)} sx={{ flex: 1 }}>{t('progress.checkins.back')}</Button>
            {step < total - 1
              ? <Button variant="contained" endIcon={<ArrowForwardRoundedIcon sx={flipInRtl} />} sx={{ flex: 2 }} onClick={() => { if (!Object.keys(check([cur])).length) setStep((s) => s + 1) }}>{t('progress.checkins.next')}</Button>
              : <Button variant="contained" disabled={submit.isPending} sx={{ flex: 2 }} onClick={finish}>{t('progress.checkins.submit')}</Button>}
          </Stack>
        </>
      ) : (
        <>
          <SectionCard>
            <Stack spacing={4} divider={<Box sx={{ borderTop: `1px solid ${theme.fc.border}` }} />}>
              {questions.map((qq) => <QuestionInput key={qq.id} q={qq} value={answers[qq.id]} onChange={(v) => setAnswer(qq.id, v)} error={errors[qq.id]} />)}
            </Stack>
          </SectionCard>
          {Object.values(errors).some(Boolean) && <Alert severity="error">{t('progress.checkins.fixErrors')}</Alert>}
          <Stack direction="row" justifyContent="flex-end" spacing={1.5}>
            <Button onClick={() => navigate(-1)}>{t('common.cancel')}</Button>
            <Button variant="contained" size="large" disabled={submit.isPending} onClick={finish}>{t('progress.checkins.submit')}</Button>
          </Stack>
        </>
      )}
    </Stack>
  )
}
