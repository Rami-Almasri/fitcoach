import { useMemo } from 'react'
import { Box, Tooltip, alpha, useTheme } from '@mui/material'
import useFormat from '../../../hooks/useFormat'

const iso = (d) => d.toISOString().slice(0, 10)

/**
 * GitHub-style heatmap: columns are weeks, rows are weekdays. `logs` = [{date, value, completed}].
 * Layout is forced LTR via the `dir` attribute so time always runs left to right.
 */
export default function HabitHeatmap({ logs = [], from, to, color }) {
  const theme = useTheme()
  const { formatDate } = useFormat()
  const cells = useMemo(() => {
    const map = new Map(logs.map((l) => [l.date, l]))
    const start = new Date(`${from}T00:00:00Z`)
    const end = new Date(`${to}T00:00:00Z`)
    start.setUTCDate(start.getUTCDate() - start.getUTCDay())
    const weeks = []
    for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
      const w = Math.floor((d - start) / (7 * 86400000))
      weeks[w] = weeks[w] || []
      const key = iso(d)
      weeks[w][d.getUTCDay()] = { key, log: map.get(key), outside: key < from || key > to }
    }
    return weeks
  }, [logs, from, to])
  const c = color || theme.fc.brand.primary
  return (
    <Box dir="ltr" sx={{ display: 'flex', gap: '3px', overflowX: 'auto', py: 0.5 }} role="img" aria-label="habit history heatmap">
      {cells.map((week, wi) => (
        <Box key={wi} sx={{ display: 'grid', gridTemplateRows: 'repeat(7, 14px)', gap: '3px' }}>
          {Array.from({ length: 7 }, (_, di) => {
            const cell = week[di]
            if (!cell || cell.outside) return <Box key={di} sx={{ width: 14, height: 14 }} />
            const l = cell.log
            const bg = !l ? alpha(theme.palette.text.primary, 0.07) : l.completed ? c : alpha(c, 0.35)
            return (
              <Tooltip key={di} title={`${formatDate(cell.key, { dateStyle: 'medium' })}${l ? ` · ${l.value ?? ''}` : ''}`} arrow disableInteractive>
                <Box sx={{ width: 14, height: 14, borderRadius: '4px', bgcolor: bg }} />
              </Tooltip>
            )
          })}
        </Box>
      ))}
    </Box>
  )
}
