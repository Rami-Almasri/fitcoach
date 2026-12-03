import { Box, Card, CircularProgress, Grid2 as Grid, Skeleton, Stack, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'

/**
 * Generic loading state. Prefer a skeleton preset that matches the final layout.
 * @param {{ label?: string, minHeight?: number|string }} props
 */
export default function LoadingState({ label, minHeight = 240, sx }) {
  const { t } = useTranslation()
  return (
    <Stack alignItems="center" justifyContent="center" spacing={1.5} sx={{ minHeight, ...sx }} role="status" aria-live="polite">
      <CircularProgress size={28} thickness={5} />
      <Typography variant="body2" color="text.secondary">
        {label || t('common.loading')}
      </Typography>
    </Stack>
  )
}

/** Table-shaped skeleton. @param {{ rows?: number, columns?: number }} props */
export function TableSkeleton({ rows = 8, columns = 5, sx }) {
  return (
    <Box sx={{ ...sx }} aria-busy="true">
      <Stack direction="row" spacing={2} sx={{ px: 2, py: 1.5, borderBottom: 1, borderColor: 'divider' }}>
        {Array.from({ length: columns }).map((_, i) => (
          <Skeleton key={i} height={14} sx={{ flex: i === 0 ? 2 : 1 }} />
        ))}
      </Stack>
      {Array.from({ length: rows }).map((_, r) => (
        <Stack key={r} direction="row" spacing={2} alignItems="center" sx={{ px: 2, py: 1.6, borderBottom: 1, borderColor: 'divider', opacity: 1 - r * 0.07 }}>
          {Array.from({ length: columns }).map((__, c) =>
            c === 0 ? (
              <Stack key={c} direction="row" spacing={1.25} alignItems="center" sx={{ flex: 2 }}>
                <Skeleton variant="circular" width={30} height={30} />
                <Skeleton height={14} sx={{ flex: 1, maxWidth: 180 }} />
              </Stack>
            ) : (
              <Skeleton key={c} height={14} sx={{ flex: 1 }} />
            ),
          )}
        </Stack>
      ))}
    </Box>
  )
}

/** Grid of stat-card skeletons. @param {{ count?: number, height?: number }} props */
export function CardsSkeleton({ count = 4, height = 140, sx }) {
  return (
    <Grid container spacing={2} sx={sx} aria-busy="true">
      {Array.from({ length: count }).map((_, i) => (
        <Grid key={i} size={{ xs: 12, sm: 6, lg: 12 / Math.min(count, 4) }}>
          <Card sx={{ p: 2.5, height }}>
            <Skeleton width="40%" height={14} />
            <Skeleton width="60%" height={44} sx={{ mt: 1.5 }} />
            <Skeleton width="30%" height={20} sx={{ mt: 1 }} />
          </Card>
        </Grid>
      ))}
    </Grid>
  )
}

/** Detail page skeleton: header + key/value block + side card. */
export function DetailSkeleton({ sx }) {
  return (
    <Box sx={sx} aria-busy="true">
      <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 3 }}>
        <Skeleton variant="circular" width={64} height={64} />
        <Box sx={{ flex: 1 }}>
          <Skeleton width="30%" height={32} />
          <Skeleton width="20%" height={18} />
        </Box>
      </Stack>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Card sx={{ p: 2.5 }}>
            {Array.from({ length: 6 }).map((_, i) => (
              <Stack key={i} direction="row" spacing={2} sx={{ py: 1.25 }}>
                <Skeleton width="30%" height={16} />
                <Skeleton width="50%" height={16} />
              </Stack>
            ))}
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card sx={{ p: 2.5 }}>
            <Skeleton variant="rounded" height={160} />
            <Skeleton width="70%" sx={{ mt: 2 }} />
            <Skeleton width="50%" />
          </Card>
        </Grid>
      </Grid>
    </Box>
  )
}

/** Full-page skeleton used as the Suspense fallback for lazy pages. */
export function PageSkeleton() {
  return (
    <Box aria-busy="true">
      <Skeleton width={120} height={14} />
      <Skeleton width={280} height={42} sx={{ mb: 3 }} />
      <CardsSkeleton count={4} />
      <Card sx={{ mt: 2 }}>
        <TableSkeleton rows={5} />
      </Card>
    </Box>
  )
}
