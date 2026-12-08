import { Button, IconButton, Stack, Typography } from '@mui/material'
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded'
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded'
import { useTranslation } from 'react-i18next'
import { flipInRtl } from '../../../components/rtl'
import { plainDate, shiftDate } from '../lib'

/** Previous / next day control. `today` is the server's current date; the future is disabled. */
export default function DayNavigator({ date, today, onChange, max }) {
  const { t, i18n } = useTranslation()
  const limit = max || today
  const isToday = date === today
  return (
    <Stack direction="row" alignItems="center" spacing={0.5}>
      <IconButton onClick={() => onChange(shiftDate(date, -1))} aria-label={t('nutrition.today.prevDay')}><ChevronLeftRoundedIcon sx={flipInRtl} /></IconButton>
      <Stack alignItems="center" sx={{ minWidth: 150 }}>
        <Typography sx={{ fontWeight: 700 }}>{isToday ? t('nutrition.today.today') : plainDate(date, i18n.language, { weekday: 'long' })}</Typography>
        <Typography variant="caption" color="text.secondary">{plainDate(date, i18n.language, { day: 'numeric', month: 'long', year: 'numeric' })}</Typography>
      </Stack>
      <IconButton onClick={() => onChange(shiftDate(date, 1))} disabled={!limit || date >= limit} aria-label={t('nutrition.today.nextDay')}><ChevronRightRoundedIcon sx={flipInRtl} /></IconButton>
      {!isToday && <Button size="small" onClick={() => onChange(today)}>{t('nutrition.today.today')}</Button>}
    </Stack>
  )
}
