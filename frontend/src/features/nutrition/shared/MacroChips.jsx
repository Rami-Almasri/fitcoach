import { Stack, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'
import useFormat from '../../../hooks/useFormat'
import { round1, useMacroColors } from '../lib'

/** Compact "P 31 · C 0 · F 4" macro line (grams). */
export default function MacroChips({ item, size = 'caption', sx }) {
  const { t } = useTranslation()
  const { formatNumber } = useFormat()
  const c = useMacroColors()
  const parts = [['protein', item.protein_g, c.protein], ['carbs', item.carbs_g, c.carbs], ['fat', item.fat_g, c.fat]]
  return (
    <Stack direction="row" spacing={1.25} sx={sx}>
      {parts.map(([k, v, color]) => (
        <Typography key={k} variant={size} className="fc-num" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, color: 'text.secondary' }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: color, display: 'inline-block' }} />
          {t(`nutrition.macro.${k}Short`)} {formatNumber(round1(v))}
        </Typography>
      ))}
    </Stack>
  )
}
