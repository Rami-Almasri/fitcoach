import { Box, keyframes, useTheme } from '@mui/material'
import BrandMark from '../display/BrandMark'

const pulse = keyframes`
  0%, 100% { transform: scale(1); opacity: 1; }
  50% { transform: scale(0.94); opacity: .7; }
`
const bar = keyframes`
  0% { transform: translateX(-100%); }
  100% { transform: translateX(250%); }
`

/** Full-screen branded loader shown while the session is being restored. */
export default function SplashScreen() {
  const theme = useTheme()
  return (
    <Box role="status" aria-label="loading" sx={{ position: 'fixed', inset: 0, display: 'grid', placeItems: 'center', bgcolor: 'background.default', zIndex: theme.zIndex.modal + 10 }}>
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
        <Box sx={{ animation: `${pulse} 1.6s ease-in-out infinite` }}>
          <BrandMark size={56} />
        </Box>
        <Box sx={{ width: 120, height: 3, borderRadius: 2, bgcolor: 'action.selected', overflow: 'hidden' }}>
          <Box sx={{ width: '40%', height: '100%', borderRadius: 2, background: theme.fc.gradients.primary, animation: `${bar} 1.2s ${theme.fc.ease} infinite` }} />
        </Box>
      </Box>
    </Box>
  )
}
