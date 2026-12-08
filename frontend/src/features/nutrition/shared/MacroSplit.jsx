import { Box, Stack, Typography } from '@mui/material'
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts'
import { useTranslation } from 'react-i18next'
import useFormat from '../../../hooks/useFormat'
import { useMacroColors } from '../lib'

/** Donut of calories contributed by protein / carbs / fat (4 / 4 / 9 kcal per gram). */
export default function MacroSplit({ totals, size = 150 }) {
  const { t } = useTranslation()
  const { formatPercent } = useFormat()
  const c = useMacroColors()
  const parts = [
    ['protein', (Number(totals?.protein_g) || 0) * 4, c.protein],
    ['carbs', (Number(totals?.carbs_g) || 0) * 4, c.carbs],
    ['fat', (Number(totals?.fat_g) || 0) * 9, c.fat],
  ]
  const sum = parts.reduce((s, p) => s + p[1], 0)
  const data = parts.map(([k, v, color]) => ({ k, v, color }))
  return (
    <Stack direction="row" spacing={2} alignItems="center">
      <Box sx={{ width: size, height: size, flexShrink: 0, direction: 'ltr' }} role="img" aria-label={t('nutrition.plan.macroSplit')}>
        <ResponsiveContainer>
          <PieChart>
            <Pie data={sum ? data : [{ k: 'none', v: 1, color: 'rgba(128,128,128,.25)' }]} dataKey="v" innerRadius="66%" outerRadius="100%" paddingAngle={sum ? 3 : 0} stroke="none" cornerRadius={4} isAnimationActive={false}>
              {(sum ? data : [{ color: 'rgba(128,128,128,.25)' }]).map((d, i) => <Cell key={i} fill={d.color} />)}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
      </Box>
      <Stack spacing={0.75}>
        {parts.map(([k, v, color]) => (
          <Stack key={k} direction="row" spacing={1} alignItems="center">
            <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: color }} />
            <Typography variant="body2" sx={{ minWidth: 60 }}>{t(`nutrition.macro.${k}`)}</Typography>
            <Typography variant="body2" className="fc-num" sx={{ fontWeight: 700 }}>{sum ? formatPercent(v / sum) : '—'}</Typography>
          </Stack>
        ))}
      </Stack>
    </Stack>
  )
}
