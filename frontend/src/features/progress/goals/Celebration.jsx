import { Box, Button, Dialog, DialogContent, Typography, keyframes } from '@mui/material'
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded'
import { useTranslation } from 'react-i18next'

const fall = keyframes`
  0% { transform: translateY(-20px) rotate(0deg); opacity: 1; }
  100% { transform: translateY(320px) rotate(540deg); opacity: 0; }
`
const pop = keyframes`
  0% { transform: scale(.4); opacity: 0; }
  60% { transform: scale(1.15); opacity: 1; }
  100% { transform: scale(1); }
`
const COLORS = ['primary.main', 'secondary.main', 'success.main', 'warning.main', 'info.main', 'error.main']

/** Celebration dialog with CSS confetti (respects prefers-reduced-motion). */
export default function Celebration({ goal, onClose }) {
  const { t } = useTranslation()
  return (
    <Dialog open={Boolean(goal)} onClose={onClose} maxWidth="xs" fullWidth PaperProps={{ sx: { overflow: 'hidden', textAlign: 'center' } }}>
      <DialogContent sx={{ py: 5, position: 'relative' }}>
        <Box aria-hidden sx={{ position: 'absolute', inset: 0, pointerEvents: 'none', '@media (prefers-reduced-motion: reduce)': { display: 'none' } }}>
          {Array.from({ length: 28 }).map((_, i) => (
            <Box key={i} sx={{ position: 'absolute', top: 0, insetInlineStart: `${(i * 37) % 100}%`, width: 8, height: 14, borderRadius: 0.5, bgcolor: COLORS[i % COLORS.length], animation: `${fall} ${1.8 + (i % 5) * 0.35}s ease-in ${(i % 7) * 0.12}s both` }} />
          ))}
        </Box>
        <Box sx={{ width: 96, height: 96, mx: 'auto', borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: 'warning.main', color: 'common.white', animation: `${pop} .6s ease-out both` }}>
          <EmojiEventsRoundedIcon sx={{ fontSize: 56 }} />
        </Box>
        <Typography variant="h3" sx={{ mt: 3 }}>{t('progress.goals.celebrateTitle')}</Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mt: 1 }}>{goal?.title}</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{t('progress.goals.celebrateText')}</Typography>
        <Button variant="contained" sx={{ mt: 3 }} onClick={onClose}>{t('progress.goals.celebrateCta')}</Button>
      </DialogContent>
    </Dialog>
  )
}
