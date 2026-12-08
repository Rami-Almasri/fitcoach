import { Box, Typography } from '@mui/material'
import usePageTitle from '../../hooks/usePageTitle'

/** Title block used at the top of every auth form. */
export default function AuthHeading({ eyebrow, title, subtitle }) {
  usePageTitle(typeof title === 'string' ? title : undefined)
  return (
    <Box sx={{ mb: 4 }}>
      {eyebrow && (
        <Typography variant="eyebrow" sx={{ color: 'primary.main', display: 'block', mb: 1 }}>
          {eyebrow}
        </Typography>
      )}
      <Typography variant="display2" component="h1">
        {title}
      </Typography>
      {subtitle && (
        <Typography variant="body1" color="text.secondary" sx={{ mt: 1.25 }}>
          {subtitle}
        </Typography>
      )}
    </Box>
  )
}
