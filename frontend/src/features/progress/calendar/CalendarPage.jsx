import { useMemo, useState } from 'react'
import { Box, Button, Chip, IconButton, Stack, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded'
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded'
import dayjs from 'dayjs'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import PageHeader from '../../../components/display/PageHeader'
import SectionCard from '../../../components/display/SectionCard'
import ErrorState from '../../../components/feedback/ErrorState'
import { useCan } from '../../../app/AuthProvider'
import useFormat from '../../../hooks/useFormat'
import { calendarApi } from '../api'
import AppointmentDialog from './AppointmentDialog'
import CalendarGrid from './CalendarGrid'
import ItemPopover from './ItemPopover'
import { ITEM_TYPES, TYPE_COLOR, rangeFor } from './calendarUtils'
import '../i18n'

const VIEWS = ['month', 'week', 'agenda']

/** Unified calendar (month / week / agenda) for the coach or the player portal. */
export default function CalendarPage({ portal = 'coach' }) {
  const { t, i18n } = useTranslation()
  const { formatDate } = useFormat()
  const canManage = useCan('appointments.manage')
  const [view, setView] = useState('month')
  const [anchor, setAnchor] = useState(() => dayjs())
  const [hidden, setHidden] = useState([])
  const [pop, setPop] = useState({ item: null, el: null })
  const [dialog, setDialog] = useState({ open: false, date: null })
  const range = useMemo(() => rangeFor(view, anchor), [view, anchor])
  const q = useQuery({
    queryKey: ['progress', 'calendar', portal, range.from.format('YYYY-MM-DD'), range.to.format('YYYY-MM-DD')],
    queryFn: () => calendarApi.feed(portal, { from: range.from.format('YYYY-MM-DD'), to: range.to.format('YYYY-MM-DD') }),
    placeholderData: (prev) => prev,
  })
  const items = (q.data || []).filter((i) => !hidden.includes(i.type))
  const step = view === 'month' ? 'month' : view === 'week' ? 'week' : 'day'
  const move = (dir) => setAnchor((a) => a.add(dir * (view === 'agenda' ? 30 : 1), step === 'day' ? 'day' : step))
  const title = view === 'month' ? formatDate(anchor.toDate(), { month: 'long', year: 'numeric' }) : `${formatDate(range.from.toDate(), { month: 'short', day: 'numeric' })} – ${formatDate(range.to.toDate(), { month: 'short', day: 'numeric' })}`
  const canCreate = portal === 'coach' ? canManage : true
  const newBtn = canCreate && <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setDialog({ open: true, date: null })}>{t(portal === 'coach' ? 'progress.calendar.newAppointment' : 'progress.calendar.book')}</Button>
  void i18n

  return (
    <Stack spacing={3}>
      <PageHeader title={t('progress.calendar.title')} subtitle={t(portal === 'coach' ? 'progress.calendar.coachSubtitle' : 'progress.calendar.playerSubtitle')} actions={newBtn} />
      <SectionCard padding={{ xs: 1, md: 2 }}>
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mb: 1.5, px: { xs: 1, md: 0 } }}>
          <IconButton aria-label={t('progress.calendar.prev')} onClick={() => move(-1)}><ChevronLeftRoundedIcon sx={{ '[dir=rtl] &': { transform: 'scaleX(-1)' } }} /></IconButton>
          <IconButton aria-label={t('progress.calendar.next')} onClick={() => move(1)}><ChevronRightRoundedIcon sx={{ '[dir=rtl] &': { transform: 'scaleX(-1)' } }} /></IconButton>
          <Button size="small" onClick={() => setAnchor(dayjs())}>{t('progress.calendar.today')}</Button>
          <Typography variant="h4" sx={{ flex: 1, minWidth: 140 }} aria-live="polite">{title}</Typography>
          <ToggleButtonGroup size="small" exclusive value={view} onChange={(_, v) => v && setView(v)} aria-label={t('progress.calendar.view')}>
            {VIEWS.map((v) => <ToggleButton key={v} value={v} sx={{ px: 1.5 }}>{t(`progress.calendar.views.${v}`)}</ToggleButton>)}
          </ToggleButtonGroup>
        </Stack>
        <Stack direction="row" spacing={0.75} useFlexGap flexWrap="wrap" sx={{ mb: 1.5, px: { xs: 1, md: 0 } }}>
          {ITEM_TYPES.map((k) => {
            const off = hidden.includes(k)
            return <Chip key={k} size="small" variant={off ? 'outlined' : 'filled'} onClick={() => setHidden((h) => (off ? h.filter((x) => x !== k) : [...h, k]))} label={t(`progress.calendar.types.${k}`)} icon={<Box component="span" sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: TYPE_COLOR[k], ml: '8px !important' }} sx={{ opacity: off ? 0.5 : 1 }} />} />
          })}
        </Stack>
        {q.isError && !q.data ? <ErrorState error={q.error} onRetry={() => q.refetch()} compact /> : (
          <Box sx={{ opacity: q.isFetching ? 0.7 : 1, transition: 'opacity .15s' }}>
            <CalendarGrid view={view} anchor={anchor} range={range} items={items} onOpen={(item, el) => setPop({ item, el })} onDay={canCreate ? (d) => setDialog({ open: true, date: d.toDate() }) : undefined} />
          </Box>
        )}
      </SectionCard>
      <ItemPopover item={pop.item} anchor={pop.el} portal={portal} onClose={() => setPop({ item: null, el: null })} />
      <AppointmentDialog open={dialog.open} portal={portal} initialDate={dialog.date} onClose={() => setDialog({ open: false, date: null })} />
    </Stack>
  )
}
