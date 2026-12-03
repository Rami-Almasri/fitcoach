import { Box, keyframes, useTheme } from '@mui/material'

const slide = keyframes`
  0% { transform: translateX(-100%) scaleX(0.3); }
  50% { transform: translateX(10%) scaleX(0.6); }
  100% { transform: translateX(100%) scaleX(0.3); }
`

/** Thin indeterminate brand-colored bar fixed at the top of the viewport (route/page loading). */
export default function TopProgress() {
  const theme = useTheme()
  return (
    <Box role="progressbar" aria-label="loading" sx={{ position: 'fixed', top: 0, insetInline: 0, height: 2.5, zIndex: theme.zIndex.tooltip + 1, overflow: 'hidden', pointerEvents: 'none' }}>
      <Box
        sx={{
          height: '100%',
          width: '100%',
          background: theme.fc.gradients.primary,
          boxShadow: `0 0 12px ${theme.fc.brand.primary}`,
          transformOrigin: 'left',
          animation: `${slide} 1.1s ${theme.fc.ease} infinite`,
          '[dir="rtl"] &': { animationDirection: 'reverse' },
        }}
      />
    </Box>
  )
}
