import dayjs from 'dayjs'
import isoWeek from 'dayjs/plugin/isoWeek'
import 'dayjs/locale/ar'

dayjs.extend(isoWeek)

/** Technical colours per feed item type (used when the API gives no colour). Keys mirror the API `type` enum. */
export const TYPE_COLOR = { appointment: '#7C5CFF', workout: '#22C55E', check_in: '#FFB020', class: '#2EC5FF' }
export const ITEM_TYPES = ['appointment', 'workout', 'check_in', 'class']
export const itemColor = (item) => item.color || TYPE_COLOR[item.type] || '#8892A6'

/** Visible range for a view anchored at `anchor` (dayjs). Week starts Sunday to match the weekday names used elsewhere. */
export function rangeFor(view, anchor) {
  if (view === 'month') return { from: anchor.startOf('month').startOf('week'), to: anchor.endOf('month').endOf('week') }
  if (view === 'week') return { from: anchor.startOf('week'), to: anchor.endOf('week') }
  return { from: anchor.startOf('day'), to: anchor.add(30, 'day').endOf('day') }
}

export const dayKey = (v) => dayjs(v).format('YYYY-MM-DD')

/** Groups feed items by local day, spreading multi-day items across their days. */
export function groupByDay(items) {
  const map = new Map()
  items.forEach((it) => {
    const s = dayjs(it.start)
    const e = it.end ? dayjs(it.end) : s
    for (let d = s.startOf('day'); !d.isAfter(e.startOf('day')) && d.diff(s, 'day') < 31; d = d.add(1, 'day')) {
      const k = d.format('YYYY-MM-DD')
      map.set(k, [...(map.get(k) || []), it])
    }
  })
  map.forEach((list, k) => map.set(k, list.sort((a, b) => Number(a.all_day) - Number(b.all_day) || dayjs(a.start).valueOf() - dayjs(b.start).valueOf())))
  return map
}

/** Item link for the detail popover (some API links point at pages that do not exist as routes). */
export function itemLink(item, portal) {
  if (item.type === 'workout') return portal === 'player' && item.meta?.scheduled_workout_id ? `/player/workout/${item.meta.scheduled_workout_id}` : portal === 'coach' ? item.link : null
  if (item.type === 'appointment') return null
  if (item.type === 'class') return portal === 'player' ? '/player/classes' : '/admin/classes'
  return item.link || null
}
