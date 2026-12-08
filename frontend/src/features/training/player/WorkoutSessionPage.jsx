import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import {
  Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Drawer, IconButton, LinearProgress, List, ListItemButton,
  ListItemText, Menu, MenuItem, Portal, Slider, Stack, TextField, Typography, alpha, useTheme,
} from '@mui/material'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import MoreVertRoundedIcon from '@mui/icons-material/MoreVertRounded'
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded'
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined'
import FlagRoundedIcon from '@mui/icons-material/FlagRounded'
import SwapHorizRoundedIcon from '@mui/icons-material/SwapHorizRounded'
import SkipNextRoundedIcon from '@mui/icons-material/SkipNextRounded'
import FitnessCenterRoundedIcon from '@mui/icons-material/FitnessCenterRounded'
import ErrorState from '../../../components/feedback/ErrorState'
import { PageSkeleton } from '../../../components/feedback/LoadingState'
import { flipInRtl } from '../../../components/rtl'
import { useConfirm } from '../../../app/ConfirmProvider'
import { useToast } from '../../../app/ToastProvider'
import usePageTitle from '../../../hooks/usePageTitle'
import { playerTrainingApi, exercisesApi, TRACKING_FIELDS } from '../api'
import { clock, describeTarget, useWeightUnit } from '../units'
import SetRow from './SetRow'
import RestTimer from './RestTimer'
import PrCelebration from './PrCelebration'
import { todayQueryKey } from './TodayWorkoutCard'
import '../i18n'

const keyFor = (scheduledId) => `fc_workout_key_${scheduledId}`

function uuid() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
  })
}

function idempotencyKey(scheduledId) {
  try {
    const existing = localStorage.getItem(keyFor(scheduledId))
    if (existing) return existing
    const k = uuid()
    localStorage.setItem(keyFor(scheduledId), k)
    return k
  } catch {
    return uuid()
  }
}

/** Build editable rows for an exercise log from the log, the prescription and previous performance. */
function buildRows(exLog, detailEx, w) {
  const presc = detailEx?.sets || []
  const prev = detailEx?.previous_performance?.sets || []
  const logged = exLog?.sets || []
  const n = Math.max(presc.length, logged.length, 1)
  const toDist = (m) => (m == null || m === '' ? '' : w.distanceUnit === 'mi' ? +(m / 1609.344).toFixed(2) : +(m / 1000).toFixed(2))
  return Array.from({ length: n }, (_, i) => {
    const l = logged.find((s) => s.set_number === i + 1)
    const p = presc[i]
    const pv = prev[i] || prev[prev.length - 1]
    return {
      set_number: i + 1,
      set_type: l?.set_type || p?.set_type || 'working',
      weight: l ? w.toDisplay(l.weight_kg) : p?.weight_kg != null ? w.toDisplay(p.weight_kg) : pv?.weight_kg != null ? w.toDisplay(pv.weight_kg) : '',
      reps: l?.reps ?? p?.reps ?? p?.max_reps ?? p?.min_reps ?? pv?.reps ?? '',
      duration: l?.duration_seconds ?? p?.duration_seconds ?? pv?.duration_seconds ?? '',
      distance: l ? toDist(l.distance_m) : p?.distance_m != null ? toDist(p.distance_m) : toDist(pv?.distance_m),
      rpe: l?.rpe ?? '',
      state: l ? 'done' : 'idle',
      target: p || null,
      prev: pv || null,
      rest_seconds: p?.rest_seconds ?? null,
    }
  })
}

/** Full-screen workout execution mode for a scheduled workout. */
export default function WorkoutSessionPage() {
  const { scheduledWorkoutId } = useParams()
  const { t } = useTranslation()
  const theme = useTheme()
  const navigate = useNavigate()
  const confirm = useConfirm()
  const toast = useToast()
  const qc = useQueryClient()
  const w = useWeightUnit()

  const detailQ = useQuery({ queryKey: ['player', 'scheduled', scheduledWorkoutId], queryFn: () => playerTrainingApi.scheduled(scheduledWorkoutId) })
  const detail = detailQ.data
  usePageTitle(detail?.workout?.name || t('training.todaysWorkout'))

  const [log, setLog] = useState(null)
  const [startError, setStartError] = useState(null)
  const [rows, setRows] = useState({}) // exerciseLogId -> rows[]
  const [index, setIndex] = useState(0)
  const [timer, setTimer] = useState(null)
  const [finishOpen, setFinishOpen] = useState(false)
  const [result, setResult] = useState(null)
  const [infoOpen, setInfoOpen] = useState(false)
  const [swapOpen, setSwapOpen] = useState(false)
  const [menuEl, setMenuEl] = useState(null)
  const [elapsed, setElapsed] = useState(0)
  const started = useRef(false)

  // Start (or resume) the log once the prescription is loaded. Idempotent server-side.
  useEffect(() => {
    if (!detail || started.current) return
    if (detail.status === 'completed' && detail.completed_workout_log_id) {
      navigate(`/player/workouts/logs/${detail.completed_workout_log_id}`, { replace: true })
      return
    }
    started.current = true
    playerTrainingApi
      .start({ idempotency_key: idempotencyKey(scheduledWorkoutId), scheduled_workout_id: Number(scheduledWorkoutId) })
      .then((l) => setLog(l))
      .catch((e) => setStartError(e))
  }, [detail, scheduledWorkoutId, navigate])

  const detailById = useMemo(() => {
    const m = {}
    ;(detail?.workout_detail?.exercises || []).forEach((e) => {
      m[e.id] = e
    })
    return m
  }, [detail])

  const exerciseLogs = useMemo(() => (log?.exercises || []).slice().sort((a, b) => a.order - b.order), [log])

  // Initialise rows for any exercise log we haven't seen (keeps user edits on refetch).
  useEffect(() => {
    if (!exerciseLogs.length) return
    setRows((prev) => {
      const next = { ...prev }
      exerciseLogs.forEach((el) => {
        if (!next[el.id]) next[el.id] = buildRows(el, detailById[el.workout_exercise_id], w)
      })
      return next
    })
  }, [exerciseLogs, detailById, w])

  useEffect(() => {
    if (!log?.started_at) return undefined
    const start = new Date(log.started_at).getTime()
    const tick = () => setElapsed(Math.max(0, Math.floor((Date.now() - start) / 1000)))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [log?.started_at])

  const settings = detail?.settings || {}
  const current = exerciseLogs[index]
  const currentDetail = current ? detailById[current.workout_exercise_id] : null
  const exercise = current?.exercise || currentDetail?.exercise || {}
  const trackingType = exercise.tracking_type || 'weight_reps'
  const fields = TRACKING_FIELDS[trackingType] || TRACKING_FIELDS.weight_reps
  const currentRows = (current && rows[current.id]) || []
  const groups = detail?.workout_detail?.groups || []
  const group = currentDetail?.group_key ? groups.find((g) => g.key === currentDetail.group_key) : null
  const partners = group ? exerciseLogs.filter((el) => detailById[el.workout_exercise_id]?.group_key === group.key) : []

  const totals = useMemo(() => {
    let sets = 0
    let reps = 0
    let volume = 0
    let planned = 0
    exerciseLogs.forEach((el) => {
      const rs = rows[el.id] || []
      planned += el.skipped ? 0 : rs.length
      rs.forEach((r) => {
        if (r.state !== 'done') return
        sets += 1
        const rp = Number(r.reps) || 0
        reps += rp
        const kg = w.toKg(r.weight)
        if (kg && rp) volume += kg * rp
      })
    })
    return { sets, reps, volume, planned }
  }, [exerciseLogs, rows, w])

  const updateRow = useCallback((exLogId, i, patch) => {
    setRows((prev) => ({ ...prev, [exLogId]: prev[exLogId].map((r, j) => (j === i ? { ...r, ...patch, ...(r.state === 'done' && !('state' in patch) ? { state: 'idle' } : {}) } : r)) }))
  }, [])

  const restFor = (row) => row.rest_seconds ?? group?.rest_seconds ?? currentDetail?.effective_rest_seconds ?? settings.default_rest_seconds ?? 90

  const completeSet = async (i) => {
    if (!current || !log) return
    const row = currentRows[i]
    const payload = { exercise_log_id: current.id, set_number: row.set_number, set_type: row.set_type, completed_at: new Date().toISOString() }
    const num = (v) => (v === '' || v === null || v === undefined || Number.isNaN(Number(v)) ? null : Number(v))
    if (fields.includes('weight_kg')) payload.weight_kg = num(row.weight) == null ? null : +w.toKg(row.weight).toFixed(3)
    if (fields.includes('reps')) payload.reps = num(row.reps) == null ? null : Math.round(num(row.reps))
    if (fields.includes('rpe')) payload.rpe = num(row.rpe)
    if (fields.includes('duration_seconds')) payload.duration_seconds = num(row.duration) == null ? null : Math.round(num(row.duration))
    if (fields.includes('distance_m')) payload.distance_m = num(row.distance) == null ? null : Math.round(num(row.distance) * (w.distanceUnit === 'mi' ? 1609.344 : 1000))

    updateRow(current.id, i, { state: 'saving' })
    try {
      await playerTrainingApi.upsertSet(log.id, payload)
      updateRow(current.id, i, { state: 'done' })
      try {
        navigator.vibrate?.(30)
      } catch {
        /* ignore */
      }
      // Superset flow: move to the next partner without resting; rest after the last exercise in the round.
      const partnerIdx = partners.findIndex((p) => p.id === current.id)
      if (group && partnerIdx > -1 && partnerIdx < partners.length - 1) {
        setIndex(exerciseLogs.findIndex((el) => el.id === partners[partnerIdx + 1].id))
        return
      }
      if (group && partnerIdx === partners.length - 1 && partners.length > 1) {
        setIndex(exerciseLogs.findIndex((el) => el.id === partners[0].id))
      }
      const allDone = currentRows.every((r, j) => j === i || r.state === 'done')
      const rest = restFor(row)
      if (rest > 0 && !(allDone && index === exerciseLogs.length - 1)) setTimer({ seconds: rest, startedAt: Date.now() })
    } catch (e) {
      updateRow(current.id, i, { state: 'error' })
      toast.error(e?.errors ? Object.values(e.errors).flat()[0] : t('training.session.saveFailed'))
    }
  }

  const addSet = () => {
    if (!current) return
    setRows((prev) => {
      const list = prev[current.id] || []
      const last = list[list.length - 1] || {}
      return { ...prev, [current.id]: [...list, { ...last, set_number: list.length + 1, state: 'idle', target: null, set_type: last.set_type === 'warmup' ? 'working' : last.set_type || 'working' }] }
    })
  }

  const refreshLog = async () => {
    const fresh = await playerTrainingApi.log(log.id)
    setLog(fresh)
    return fresh
  }

  const skipExercise = async () => {
    setMenuEl(null)
    try {
      await playerTrainingApi.skipExercise(log.id, current.id)
      await refreshLog()
      if (index < exerciseLogs.length - 1) setIndex(index + 1)
    } catch (e) {
      toast.error(e)
    }
  }

  const substitute = async (exerciseId) => {
    try {
      const fresh = await playerTrainingApi.substitute(log.id, current.id, exerciseId)
      const next = fresh?.exercises ? fresh : await refreshLog()
      setLog(next)
      setRows((prev) => {
        const copy = { ...prev }
        delete copy[current.id]
        return copy
      })
      setSwapOpen(false)
    } catch (e) {
      toast.error(e)
    }
  }

  const abandon = async () => {
    setMenuEl(null)
    const ok = await confirm({ title: t('training.session.abandonTitle'), description: t('training.session.abandonText'), destructive: true })
    if (!ok) return
    try {
      await playerTrainingApi.abandon(log.id)
      try {
        localStorage.removeItem(keyFor(scheduledWorkoutId))
      } catch {
        /* ignore */
      }
      qc.invalidateQueries({ queryKey: todayQueryKey })
      navigate('/player', { replace: true })
    } catch (e) {
      toast.error(e)
    }
  }

  const completeMutation = useMutation({
    mutationFn: (data) => playerTrainingApi.complete(log.id, data),
    onSuccess: ({ log: done }) => {
      try {
        localStorage.removeItem(keyFor(scheduledWorkoutId))
      } catch {
        /* ignore */
      }
      setFinishOpen(false)
      setTimer(null)
      setResult(done)
      qc.invalidateQueries({ queryKey: ['player'] })
    },
    onError: (e) => toast.error(e),
  })

  if (detailQ.isLoading || (!log && !startError && !detailQ.isError)) {
    return (
      <FullScreen>
        <Box sx={{ p: 2 }}><PageSkeleton /></Box>
      </FullScreen>
    )
  }
  if (detailQ.isError || startError) {
    return (
      <FullScreen>
        <Box sx={{ p: 3 }}>
          <ErrorState error={detailQ.error || startError} onRetry={() => { started.current = false; setStartError(null); detailQ.refetch() }} />
          <Button sx={{ mt: 2 }} onClick={() => navigate('/player')}>{t('training.summary.backToToday')}</Button>
        </Box>
      </FullScreen>
    )
  }

  if (result) return <SessionResult log={result} onDone={() => navigate('/player', { replace: true })} />

  const progress = totals.planned ? Math.min(100, (totals.sets / totals.planned) * 100) : 0
  const label = currentDetail?.label
  const prevSets = currentDetail?.previous_performance?.sets || []
  const lastTime = prevSets.length
    ? prevSets.filter((s) => s.set_type !== 'warmup').slice(0, 1).map((s) => describeTarget({ ...s, rpe: null }, trackingType, w, t))[0]
    : null

  return (
    <FullScreen>
      {/* Top bar */}
      <Box sx={{ position: 'sticky', top: 0, zIndex: 2, bgcolor: alpha(theme.palette.background.default, 0.85), backdropFilter: 'blur(14px)', borderBottom: `1px solid ${theme.palette.divider}` }}>
        <Stack direction="row" alignItems="center" spacing={1} sx={{ px: 1.5, py: 1, maxWidth: 820, mx: 'auto' }}>
          <IconButton aria-label={t('common.close', { defaultValue: 'Close' })} onClick={() => navigate('/player')}>
            <CloseRoundedIcon />
          </IconButton>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography fontWeight={800} noWrap>{detail?.workout?.name}</Typography>
            <Typography variant="caption" color="text.secondary" dir="auto">
              {t('training.session.elapsed')} <Box component="span" dir="ltr" sx={{ fontVariantNumeric: 'tabular-nums', fontWeight: 700 }}>{clock(elapsed)}</Box>
              {' · '}{totals.sets}/{totals.planned} {t('training.session.sets').toLowerCase()}
            </Typography>
          </Box>
          <Button variant="contained" color="success" startIcon={<FlagRoundedIcon />} onClick={() => setFinishOpen(true)} sx={{ borderRadius: 999, fontWeight: 800 }}>
            {t('training.session.finish')}
          </Button>
          <IconButton aria-label="more" onClick={(e) => setMenuEl(e.currentTarget)}><MoreVertRoundedIcon /></IconButton>
          <Menu anchorEl={menuEl} open={Boolean(menuEl)} onClose={() => setMenuEl(null)}>
            <MenuItem onClick={skipExercise} disabled={!current || current.skipped}><SkipNextRoundedIcon fontSize="small" sx={{ me: 1, marginInlineEnd: 1 }} />{t('training.session.skipExercise')}</MenuItem>
            <MenuItem onClick={abandon} sx={{ color: 'error.main' }}><CloseRoundedIcon fontSize="small" sx={{ marginInlineEnd: 1 }} />{t('training.session.abandon')}</MenuItem>
          </Menu>
        </Stack>
        <LinearProgress variant="determinate" value={progress} sx={{ height: 3 }} aria-label="progress" />
      </Box>

      {/* Exercise strip */}
      <Box sx={{ overflowX: 'auto', borderBottom: `1px solid ${theme.palette.divider}`, '&::-webkit-scrollbar': { display: 'none' } }}>
        <Stack direction="row" spacing={1} sx={{ px: 1.5, py: 1.25, maxWidth: 820, mx: 'auto' }}>
          {exerciseLogs.map((el, i) => {
            const rs = rows[el.id] || []
            const done = rs.length > 0 && rs.every((r) => r.state === 'done')
            const lbl = detailById[el.workout_exercise_id]?.label || String(i + 1)
            return (
              <Chip
                key={el.id}
                label={lbl}
                onClick={() => setIndex(i)}
                color={i === index ? 'primary' : done ? 'success' : 'default'}
                variant={i === index ? 'filled' : 'outlined'}
                sx={{ fontWeight: 800, minWidth: 44, opacity: el.skipped ? 0.45 : 1, textDecoration: el.skipped ? 'line-through' : 'none' }}
                aria-current={i === index ? 'step' : undefined}
              />
            )
          })}
        </Stack>
      </Box>

      {current && (
        <Box sx={{ px: { xs: 1.5, sm: 2.5 }, py: 2.5, maxWidth: 820, mx: 'auto', pb: 18 }}>
          <Typography variant="caption" color="text.secondary">{t('training.session.exercise', { current: index + 1, total: exerciseLogs.length })}</Typography>
          <Stack direction="row" spacing={2} alignItems="flex-start" sx={{ mt: 0.5 }}>
            <Box
              onClick={() => setInfoOpen(true)}
              sx={{ width: 76, height: 76, borderRadius: 3, flexShrink: 0, cursor: 'pointer', overflow: 'hidden', display: 'grid', placeItems: 'center', bgcolor: alpha(theme.palette.primary.main, 0.1), color: 'primary.main', backgroundImage: exercise.thumbnail_url ? `url(${exercise.thumbnail_url})` : 'none', backgroundSize: 'cover', backgroundPosition: 'center' }}
              role="button"
              aria-label={t('training.session.instructions')}
            >
              {!exercise.thumbnail_url && <FitnessCenterRoundedIcon fontSize="large" />}
            </Box>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ flexWrap: 'wrap', rowGap: 0.5 }}>
                {label && <Chip size="small" color="primary" label={label} sx={{ fontWeight: 800 }} />}
                {group && <Chip size="small" variant="outlined" label={`${t(`training.group.${group.type}`, { defaultValue: group.type })}${group.rounds ? ` · ${t('training.session.rounds', { count: group.rounds })}` : ''}`} />}
                {current.substituted_from && <Chip size="small" icon={<SwapHorizRoundedIcon />} label={current.substituted_from.name} variant="outlined" />}
              </Stack>
              <Typography variant="h5" fontWeight={800} sx={{ mt: 0.5, lineHeight: 1.15 }}>{exercise.name}</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {lastTime ? `${t('training.session.lastTime')}: ${lastTime}` : t('training.session.noPrevious')}
              </Typography>
              {group && partners.length > 1 && (
                <Typography variant="caption" color="primary.main" fontWeight={700}>
                  {t('training.session.supersetWith', { name: partners.filter((p) => p.id !== current.id).map((p) => p.exercise?.name).join(', ') })}
                </Typography>
              )}
            </Box>
            <IconButton onClick={() => setInfoOpen(true)} aria-label={t('training.session.instructions')}><InfoOutlinedIcon /></IconButton>
          </Stack>

          {(currentDetail?.coach_instructions || currentDetail?.notes) && (
            <Box sx={{ mt: 2, p: 1.5, borderRadius: 2.5, bgcolor: alpha(theme.palette.primary.main, 0.06), borderInlineStart: `3px solid ${theme.palette.primary.main}` }}>
              <Typography variant="caption" fontWeight={700} color="text.secondary">{t('training.coachNotes')}</Typography>
              <Typography variant="body2" sx={{ whiteSpace: 'pre-line' }}>{currentDetail.coach_instructions || currentDetail.notes}</Typography>
            </Box>
          )}

          {current.skipped ? (
            <Box sx={{ mt: 3, p: 3, textAlign: 'center', borderRadius: 3, border: `1px dashed ${theme.palette.divider}` }}>
              <Typography color="text.secondary">{t('training.session.skipped')}</Typography>
            </Box>
          ) : (
            <Stack spacing={1.25} sx={{ mt: 2.5 }}>
              {currentRows.map((row, i) => (
                <SetRow
                  key={`${current.id}-${i}`}
                  index={i}
                  row={row}
                  fields={fields}
                  unit={w.unit}
                  distanceUnit={w.distanceUnit}
                  targetText={row.target ? describeTarget(row.target, trackingType, w, t) : ''}
                  previousText={row.prev ? describeTarget({ ...row.prev, rpe: null }, trackingType, w, t) : ''}
                  onChange={(patch) => updateRow(current.id, i, patch)}
                  onComplete={() => completeSet(i)}
                />
              ))}
              <Stack direction="row" spacing={1} justifyContent="space-between" sx={{ pt: 0.5 }}>
                <Button startIcon={<AddRoundedIcon />} onClick={addSet}>{t('training.session.addSet')}</Button>
                {currentDetail?.substitution_allowed && current.sets?.length === 0 && (
                  <Button startIcon={<SwapHorizRoundedIcon />} onClick={() => setSwapOpen(true)}>{t('training.session.substitute')}</Button>
                )}
              </Stack>
            </Stack>
          )}
        </Box>
      )}

      {/* Bottom navigation between exercises */}
      <Box sx={{ position: 'fixed', bottom: 0, insetInline: 0, zIndex: 1, bgcolor: alpha(theme.palette.background.default, 0.9), backdropFilter: 'blur(14px)', borderTop: `1px solid ${theme.palette.divider}`, pb: 'env(safe-area-inset-bottom)', display: timer ? 'none' : 'block' }}>
        <Stack direction="row" spacing={1.5} sx={{ p: 1.5, maxWidth: 820, mx: 'auto' }}>
          <Button fullWidth size="large" variant="outlined" disabled={index === 0} onClick={() => setIndex(index - 1)} startIcon={<ChevronLeftRoundedIcon sx={flipInRtl} />} sx={{ borderRadius: 999 }}>
            {t('training.session.previousExercise')}
          </Button>
          {index < exerciseLogs.length - 1 ? (
            <Button fullWidth size="large" variant="contained" onClick={() => setIndex(index + 1)} endIcon={<ChevronRightRoundedIcon sx={flipInRtl} />} sx={{ borderRadius: 999, fontWeight: 800 }}>
              {t('training.session.next')}
            </Button>
          ) : (
            <Button fullWidth size="large" variant="contained" color="success" onClick={() => setFinishOpen(true)} startIcon={<FlagRoundedIcon />} sx={{ borderRadius: 999, fontWeight: 800 }}>
              {t('training.session.finish')}
            </Button>
          )}
        </Stack>
      </Box>

      <RestTimer
        timer={timer}
        step={settings.rest_timer_step_seconds || 15}
        soundDefault={settings.rest_timer_sound !== false}
        onClose={() => setTimer(null)}
      />

      <InstructionsDrawer open={infoOpen} onClose={() => setInfoOpen(false)} exercise={exercise} />
      {swapOpen && current && <SubstituteDialog onClose={() => setSwapOpen(false)} exerciseId={current.exercise_id} onPick={substitute} />}
      <FinishDialog
        open={finishOpen}
        onClose={() => setFinishOpen(false)}
        totals={totals}
        elapsed={elapsed}
        loading={completeMutation.isPending}
        onSave={(data) => completeMutation.mutate({ ...data, duration_seconds: elapsed })}
      />
    </FullScreen>
  )
}

/**
 * Covers the portal shell so the workout gets the whole screen. Rendered in a Portal on <body>
 * because the shell animates route transitions with `transform`, which would trap `position: fixed`.
 */
function FullScreen({ children }) {
  const theme = useTheme()
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])
  return (
    <Portal>
      <Box role="main" sx={{ position: 'fixed', inset: 0, zIndex: theme.zIndex.modal - 1, bgcolor: 'background.default', overflowY: 'auto', WebkitOverflowScrolling: 'touch' }}>
        {children}
      </Box>
    </Portal>
  )
}

function InstructionsDrawer({ open, onClose, exercise }) {
  const { t } = useTranslation()
  const q = useQuery({ queryKey: ['exercise', exercise?.id], queryFn: () => exercisesApi.get(exercise.id), enabled: open && Boolean(exercise?.id) })
  const ex = q.data || exercise || {}
  const steps = (text) => (text || '').split('\n').map((s) => s.trim()).filter(Boolean)
  const sections = [
    ['setup_instructions', t('training.session.instructions')],
    ['execution_instructions', null],
    ['breathing_instructions', null],
  ]
  return (
    <Drawer anchor="bottom" open={open} onClose={onClose} PaperProps={{ sx: { borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '85vh' } }}>
      <Box sx={{ p: 2.5, maxWidth: 760, mx: 'auto', width: '100%' }}>
        <Box sx={{ width: 40, height: 4, borderRadius: 2, bgcolor: 'divider', mx: 'auto', mb: 2 }} />
        <Typography variant="h6" fontWeight={800}>{ex.name}</Typography>
        {ex.video_embed_url && (
          <Box sx={{ mt: 2, position: 'relative', pt: '56.25%', borderRadius: 3, overflow: 'hidden' }}>
            <iframe src={ex.video_embed_url} title={ex.name} allow="encrypted-media; picture-in-picture" allowFullScreen style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }} />
          </Box>
        )}
        {q.isLoading && <LinearProgress sx={{ mt: 2 }} />}
        {[ex.instructions, ...sections.map(([k]) => ex[k])].filter(Boolean).length === 0 && !q.isLoading && (
          <Typography color="text.secondary" sx={{ mt: 2 }}>{ex.description || ex.instructions_summary}</Typography>
        )}
        {['instructions', 'setup_instructions', 'execution_instructions', 'breathing_instructions', 'common_mistakes'].map((k) =>
          ex[k] ? (
            <Box key={k} component="ol" sx={{ mt: 2, mb: 0, paddingInlineStart: 2.5, '& li': { mb: 0.75 } }}>
              {steps(ex[k]).map((s, i) => <Typography component="li" key={i} variant="body2">{s}</Typography>)}
            </Box>
          ) : null,
        )}
        <Button fullWidth sx={{ mt: 2 }} onClick={onClose}>{t('common.close', { defaultValue: 'Close' })}</Button>
      </Box>
    </Drawer>
  )
}

function SubstituteDialog({ exerciseId, onClose, onPick }) {
  const { t } = useTranslation()
  const q = useQuery({ queryKey: ['exercise', exerciseId], queryFn: () => exercisesApi.get(exerciseId) })
  const alts = q.data?.alternatives || []
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>{t('training.session.substituteTitle')}</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary">{t('training.session.substituteText')}</Typography>
        {q.isLoading && <LinearProgress sx={{ mt: 2 }} />}
        {!q.isLoading && alts.length === 0 && <Typography sx={{ mt: 2 }}>{t('training.session.noAlternatives')}</Typography>}
        <List>
          {alts.map((a) => (
            <ListItemButton key={a.id} onClick={() => onPick(a.id)} sx={{ borderRadius: 2 }}>
              <ListItemText primary={a.name} secondary={a.reason ? a.reason.replace(/_/g, ' ') : a.difficulty} />
            </ListItemButton>
          ))}
        </List>
      </DialogContent>
      <DialogActions><Button onClick={onClose}>{t('common.cancel', { defaultValue: 'Cancel' })}</Button></DialogActions>
    </Dialog>
  )
}

function FinishDialog({ open, onClose, totals, elapsed, loading, onSave }) {
  const { t } = useTranslation()
  const w = useWeightUnit()
  const [rpe, setRpe] = useState(7)
  const [notes, setNotes] = useState('')
  return (
    <Dialog open={open} onClose={loading ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle sx={{ pb: 0.5 }}>
        <Typography variant="display3" component="span">{t('training.session.finishTitle')}</Typography>
        <Typography variant="body2" color="text.secondary">{t('training.session.finishSubtitle')}</Typography>
      </DialogTitle>
      <DialogContent>
        <Stack direction="row" spacing={1} sx={{ my: 2 }}>
          {[
            [t('training.summary.duration'), clock(elapsed)],
            [t('training.session.volume'), w.fmtVolume(totals.volume)],
            [t('training.session.sets'), totals.sets],
            [t('training.session.totalReps'), totals.reps],
          ].map(([k, v]) => (
            <Box key={k} sx={{ flex: 1, p: 1.25, borderRadius: 2.5, bgcolor: 'action.hover', textAlign: 'center' }}>
              <Typography variant="stat" dir="ltr" sx={{ fontSize: '1.3rem' }}>{v}</Typography>
              <Typography variant="caption" color="text.secondary" display="block">{k}</Typography>
            </Box>
          ))}
        </Stack>
        <Typography fontWeight={700} gutterBottom>{t('training.session.sessionRpe')}</Typography>
        <Box sx={{ px: 1 }}>
          <Slider value={rpe} onChange={(_, v) => setRpe(v)} min={1} max={10} step={0.5} marks valueLabelDisplay="on" aria-label={t('training.session.sessionRpe')} />
        </Box>
        <TextField fullWidth multiline minRows={2} label={t('training.session.sessionNotes')} value={notes} onChange={(e) => setNotes(e.target.value)} sx={{ mt: 2 }} />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} disabled={loading}>{t('common.cancel', { defaultValue: 'Cancel' })}</Button>
        <Button variant="contained" color="success" size="large" onClick={() => onSave({ rpe_session: rpe, notes: notes || null })} disabled={loading} sx={{ borderRadius: 999, fontWeight: 800, px: 3 }}>
          {loading ? t('training.session.saving') : t('training.session.save')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

function SessionResult({ log, onDone }) {
  const { t } = useTranslation()
  const w = useWeightUnit()
  const prs = log.personal_records || []
  return (
    <FullScreen>
      <Stack spacing={3} sx={{ p: { xs: 2, sm: 3 }, maxWidth: 640, mx: 'auto', py: 5 }}>
        <Box textAlign="center">
          <Typography variant="eyebrow" color="success.main">{t('training.summary.done')}</Typography>
          <Typography variant="display2" component="h1">{log.workout?.name}</Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          {[
            [t('training.summary.duration'), clock(log.duration_seconds)],
            [t('training.session.volume'), w.fmtVolume(log.total_volume_kg)],
            [t('training.session.sets'), log.total_sets],
            [t('training.session.totalReps'), log.total_reps],
          ].map(([k, v]) => (
            <Box key={k} sx={{ flex: 1, p: 1.5, borderRadius: 3, bgcolor: 'action.hover', textAlign: 'center' }}>
              <Typography variant="stat" dir="ltr" sx={{ fontSize: '1.5rem' }}>{v}</Typography>
              <Typography variant="caption" color="text.secondary" display="block">{k}</Typography>
            </Box>
          ))}
        </Stack>
        <PrCelebration records={prs} />
        <Button size="large" variant="contained" onClick={onDone} sx={{ borderRadius: 999, fontWeight: 800 }}>{t('training.summary.backToToday')}</Button>
      </Stack>
    </FullScreen>
  )
}
