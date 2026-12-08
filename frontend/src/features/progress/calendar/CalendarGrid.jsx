import { Box, ButtonBase, Stack, Typography, alpha, useTheme } from '@mui/material'
import dayjs from 'dayjs'
import { useTranslation } from 'react-i18next'
import useFormat from '../../../hooks/useFormat'
import { dayKey, groupByDay, itemColor } from './calendarUtils'

function Chip({ item, onOpen, compact }) {
  const { formatTime } = useFormat()
  const c = itemColor(item)
  const done = item.status === 'completed' || item.status === 'reviewed' || item.status === 'submitted'
  const dim = item.status === 'cancelled' || item.status === 'missed' || item.status === 'no_show'
  return (
    <ButtonBase
      onClick={(e) => { e.stopPropagation(); onOpen(item, e.currentTarget) }}
      sx={{ display: 'flex', width: '100%', justifyContent: 'flex-start', gap: 0.5, px: 0.75, py: compact ? 0.15 : 0.4, borderRadius: 1.5, textAlign: 'start', bgcolor: alpha(c, 0.16), borderInlineStart: `3px solid ${c}`, color: 'text.primary', opacity: dim ? 0.55 : 1, textDecoration: item.status === 'cancelled' ? 'line-through' : 'none', '&:hover': { bgcolor: alpha(c, 0.28) } }}
    >
      <Typography variant="caption" noWrap sx={{ fontWeight: 600, lineHeight: 1.35, fontSize: compact ? 11 : 12 }}>
        {!item.all_day && <span className="fc-num">{formatTime(item.start)} </span>}{done ? '✓ ' : ''}{item.title}
      </Typography>
    </ButtonBase>
  )
}

/** Month grid (6 rows max), week columns, and agenda list. */
export default function CalendarGrid({ view, anchor, range, items, onOpen, onDay }) {
  const theme = useTheme()
  const { t } = useTranslation()
  const { formatDate } = useFormat()
  const byDay = groupByDay(items)
  const today = dayKey(new Date())
  const days = []
  for (let d = range.from.startOf('day'); !d.isAfter(range.to); d = d.add(1, 'day')) days.push(d)

  if (view === 'agenda') {
    const withItems = days.filter((d) => byDay.get(d.format('YYYY-MM-DD'))?.length)
    if (!withItems.length) return <Typography color="text.secondary" sx={{ p: 4, textAlign: 'center' }}>{t('progress.calendar.nothing')}</Typography>
    return (
      <Stack divider={<Box sx={{ borderTop: `1px solid ${theme.fc.border}` }} />}>
        {withItems.map((d) => {
          const k = d.format('YYYY-MM-DD')
          return (
            <Stack key={k} direction="row" spacing={2} sx={{ py: 1.5, px: 1 }}>
              <Box sx={{ width: 64, flexShrink: 0, textAlign: 'center' }}>
                <Typography variant="eyebrow" color={k === today ? 'primary.main' : 'text.secondary'}>{formatDate(d.toDate(), { weekday: 'short' })}</Typography>
                <Typography variant="h4" className="fc-num" sx={{ color: k === today ? 'primary.main' : 'text.primary' }}>{d.date()}</Typography>
              </Box>
              <Stack spacing={0.5} sx={{ flex: 1, minWidth: 0 }}>{byDay.get(k).map((it) => <Chip key={it.id} item={it} onOpen={onOpen} />)}</Stack>
            </Stack>
          )
        })}
      </Stack>
    )
  }

  const week = view === 'week'
  return (
    <Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', borderBottom: `1px solid ${theme.fc.border}` }}>
        {days.slice(0, 7).map((d) => <Typography key={d.day()} variant="eyebrow" color="text.secondary" sx={{ py: 1, textAlign: 'center' }}>{formatDate(d.toDate(), { weekday: 'short' })}</Typography>)}
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))' }}>
        {days.map((d) => {
          const k = d.format('YYYY-MM-DD')
          const list = byDay.get(k) || []
          const outside = !week && !d.isSame(anchor, 'month')
          const max = week ? 20 : 3
          return (
            <Box
              key={k} role="button" tabIndex={0} aria-label={formatDate(d.toDate(), { dateStyle: 'full' })}
              onClick={() => onDay?.(d)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onDay?.(d))}
              sx={{ minHeight: week ? 280 : { xs: 64, md: 112 }, p: 0.5, borderInlineEnd: `1px solid ${theme.fc.border}`, borderBottom: `1px solid ${theme.fc.border}`, cursor: onDay ? 'pointer' : 'default', bgcolor: outside ? alpha(theme.palette.text.primary, 0.025) : 'transparent', '&:hover': onDay ? { bgcolor: alpha(theme.fc.brand.primary, 0.05) } : undefined, '&:focus-visible': { boxShadow: `inset ${theme.fc.focusRing.replace(/^0 0 0 /, '0 0 0 ')}`, outline: 'none' }, '&:nth-of-type(7n)': { borderInlineEnd: 0 }, minWidth: 0 }}
            >
              <Box sx={{ width: 26, height: 26, mb: 0.25, borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 700, bgcolor: k === today ? 'primary.main' : 'transparent', color: k === today ? 'primary.contrastText' : outside ? 'text.disabled' : 'text.primary' }} className="fc-num">{d.date()}</Box>
              <Stack spacing={0.25}>
                {/* On phones show colour dots only; chips from md up. */}
                <Box sx={{ display: { xs: 'none', md: 'block' } }}>
                  <Stack spacing={0.25}>
                    {list.slice(0, max).map((it) => <Chip key={it.id} item={it} onOpen={onOpen} compact />)}
                    {list.length > max && <Typography variant="caption" color="text.secondary" sx={{ px: 0.5 }}>{t('progress.calendar.more', { count: list.length - max })}</Typography>}
                  </Stack>
                </Box>
                <Stack direction="row" spacing={0.4} useFlexGap flexWrap="wrap" sx={{ display: { xs: 'flex', md: 'none' }, px: 0.25 }}>
                  {list.slice(0, 6).map((it) => <Box key={it.id} component="span" onClick={(e) => { e.stopPropagation(); onOpen(it, e.currentTarget) }} sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: itemColor(it) }} />)}
                </Stack>
              </Stack>
            </Box>
          )
        })}
      </Box>
    </Box>
  )
}
