import { Box, Chip, LinearProgress, Stack, Typography, alpha, useTheme } from '@mui/material'
import StarRoundedIcon from '@mui/icons-material/StarRounded'
import StarBorderRoundedIcon from '@mui/icons-material/StarBorderRounded'
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded'
import CancelRoundedIcon from '@mui/icons-material/CancelRounded'
import { useTranslation } from 'react-i18next'
import useFormat from '../../../hooks/useFormat'

/** Read-only rendering of a question + answer (ratings as stars, scales as bars, photos, yes/no). */
export default function AnswerView({ q }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const { formatDate } = useFormat()
  const a = q.answer
  const v = a?.value
  let body
  if ((v === null || v === undefined || v === '') && !a?.photo_url) {
    body = <Typography variant="body2" color="text.disabled">{t('progress.checkins.noAnswer')}</Typography>
  } else if (q.type === 'rating') {
    const n = Number(q.max) || 5
    body = (
      <Stack direction="row" alignItems="center" spacing={0.5} aria-label={`${v}/${n}`}>
        {Array.from({ length: n }, (_, i) => i + 1).map((i) => (Number(v) >= i ? <StarRoundedIcon key={i} sx={{ color: 'warning.main' }} /> : <StarBorderRoundedIcon key={i} sx={{ color: 'text.disabled' }} />))}
        <Typography variant="body2" sx={{ fontWeight: 700 }} className="fc-num">{v}/{n}</Typography>
      </Stack>
    )
  } else if (q.type === 'scale') {
    const lo = Number(q.min ?? 1); const hi = Number(q.max ?? 10)
    const pct = ((Number(v) - lo) / (hi - lo)) * 100
    body = (
      <Stack direction="row" alignItems="center" spacing={1.5}>
        <LinearProgress variant="determinate" value={Math.max(0, Math.min(100, pct))} sx={{ flex: 1, height: 10, borderRadius: 5, bgcolor: alpha(theme.palette.text.primary, 0.08) }} />
        <Typography variant="body2" sx={{ fontWeight: 700 }} className="fc-num">{v}/{hi}</Typography>
      </Stack>
    )
  } else if (q.type === 'yes_no') {
    const yes = v === true || v === 1 || v === '1' || v === 'true'
    body = <Chip icon={yes ? <CheckCircleRoundedIcon /> : <CancelRoundedIcon />} color={yes ? 'success' : 'error'} variant="outlined" label={t(yes ? 'progress.checkins.yes' : 'progress.checkins.no')} />
  } else if (q.type === 'photo') {
    body = a?.photo_url ? <Box component="a" href={a.photo_url} target="_blank" rel="noreferrer"><Box component="img" src={a.photo_thumbnail_url || a.photo_url} alt={q.label} sx={{ maxWidth: 200, maxHeight: 260, borderRadius: 3, display: 'block' }} /></Box> : <Typography variant="body2" color="text.disabled">{t('progress.checkins.noAnswer')}</Typography>
  } else if (q.type === 'select' || q.type === 'multiselect') {
    const vals = Array.isArray(v) ? v : [v]
    body = <Stack direction="row" spacing={0.75} useFlexGap flexWrap="wrap">{vals.map((x) => <Chip key={x} size="small" label={q.options?.find((o) => String(o.value) === String(x))?.label ?? x} />)}</Stack>
  } else if (q.type === 'date') {
    body = <Typography variant="body1">{formatDate(v, { dateStyle: 'medium' })}</Typography>
  } else {
    body = <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }} className={q.type === 'number' ? 'fc-num' : undefined}>{String(v)}</Typography>
  }
  return (
    <Box sx={{ py: 1.75 }}>
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, display: 'block', mb: 0.75 }}>{q.label}</Typography>
      {body}
    </Box>
  )
}
