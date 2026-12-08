import { useState } from 'react'
import { Box, Button, Chip, Divider, Popover, Stack, Typography } from '@mui/material'
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link as RouterLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useConfirm } from '../../../app/ConfirmProvider'
import { useToast } from '../../../app/ToastProvider'
import useFormat from '../../../hooks/useFormat'
import { calendarApi } from '../api'
import { itemColor, itemLink } from './calendarUtils'
import '../i18n'

const STATUS_ACTIONS = { confirmed: 'confirm', completed: 'complete', cancelled: 'cancel', no_show: 'noShow' }

/** Detail popover for a feed item. Appointments load their detail for status transitions (coach) or cancel (player). */
export default function ItemPopover({ item, anchor, onClose, portal }) {
  const { t } = useTranslation()
  const toast = useToast()
  const confirm = useConfirm()
  const qc = useQueryClient()
  const { formatDateTime, formatTime, formatDate } = useFormat()
  const [busy, setBusy] = useState(false)
  const apptId = item?.type === 'appointment' ? item.meta?.appointment_id : null
  const detail = useQuery({ queryKey: ['progress', 'appointment', portal, apptId], queryFn: () => (portal === 'coach' ? calendarApi.coachAppointment(apptId) : calendarApi.playerAppointment(apptId)), enabled: Boolean(apptId) })
  const a = detail.data
  const refresh = () => { qc.invalidateQueries({ queryKey: ['progress', 'calendar'] }); qc.invalidateQueries({ queryKey: ['progress', 'appointment'] }); qc.invalidateQueries({ queryKey: ['dashboard'] }) }

  const run = async (fn, okKey) => {
    setBusy(true)
    try { await fn(); toast.success(t(okKey)); refresh(); onClose() } catch (e) { toast.error(e) } finally { setBusy(false) }
  }
  const transition = async (status) => {
    let reason
    if (status === 'cancelled' && !(await confirm({ title: t('progress.calendar.cancelTitle'), description: item.title, destructive: true }))) return
    await run(() => calendarApi.setStatus(apptId, status, reason), 'progress.calendar.statusUpdated')
  }
  const cancelOwn = async () => {
    if (!(await confirm({ title: t('progress.calendar.cancelTitle'), description: item.title, destructive: true }))) return
    await run(() => calendarApi.cancelPlayer(apptId), 'progress.calendar.cancelled')
  }
  const link = item ? itemLink(item, portal) : null
  const c = item ? itemColor(item) : '#888'
  const canCancelOwn = portal === 'player' && a && ['scheduled', 'confirmed'].includes(a.status) && new Date(a.starts_at) > new Date()

  return (
    <Popover open={Boolean(item && anchor)} anchorEl={anchor} onClose={onClose} anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }} slotProps={{ paper: { sx: { width: 320, maxWidth: '92vw', borderRadius: 4 } } }}>
      {item && (
        <Box sx={{ p: 2 }}>
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
            <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: c }} />
            <Typography variant="eyebrow" color="text.secondary">{t(`progress.calendar.types.${item.type}`)}</Typography>
            {item.status && <Chip size="small" label={t(`progress.calendar.status.${item.status}`, { defaultValue: item.status })} sx={{ ms: 'auto', marginInlineStart: 'auto' }} />}
          </Stack>
          <Typography variant="h5" sx={{ overflowWrap: 'anywhere' }}>{item.title}</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }} className="fc-num">
            {item.all_day ? formatDate(item.start, { dateStyle: 'full' }) : `${formatDateTime(item.start, { dateStyle: 'medium', timeStyle: 'short' })} – ${formatTime(item.end)}`}
          </Typography>
          {(item.meta?.location || a?.location) && <Typography variant="body2" sx={{ mt: 0.5 }}>{item.meta?.location || a?.location}</Typography>}
          {a?.notes && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, overflowWrap: 'anywhere' }}>{a.notes}</Typography>}
          {(link || (portal === 'coach' && a?.allowed_transitions?.length) || canCancelOwn) && <Divider sx={{ my: 1.5 }} />}
          <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
            {link && <Button size="small" variant="outlined" endIcon={<OpenInNewRoundedIcon fontSize="small" />} component={RouterLink} to={link} onClick={onClose}>{t('progress.calendar.open')}</Button>}
            {portal === 'coach' && (a?.allowed_transitions || []).map((s) => (
              <Button key={s} size="small" color={s === 'cancelled' || s === 'no_show' ? 'error' : 'primary'} variant={s === 'confirmed' || s === 'completed' ? 'contained' : 'text'} disabled={busy} onClick={() => transition(s)}>{t(`progress.calendar.action.${STATUS_ACTIONS[s] || s}`)}</Button>
            ))}
            {canCancelOwn && <Button size="small" color="error" disabled={busy} onClick={cancelOwn}>{t('progress.calendar.action.cancel')}</Button>}
          </Stack>
        </Box>
      )}
    </Popover>
  )
}
