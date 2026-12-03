import { Box, Typography } from '@mui/material'

/**
 * Label/value rows for detail pages.
 *
 * @param {object} props
 * @param {{ label: React.ReactNode, value: React.ReactNode, hidden?: boolean }[]} props.items  Empty values render "—".
 * @param {1|2|3} [props.columns=1]  Columns on md+ (always 1 on xs).
 * @param {boolean} [props.dense]
 */
export default function KeyValueList({ items = [], columns = 1, dense = false, sx }) {
  const visible = items.filter((i) => !i.hidden)
  return (
    <Box component="dl" sx={{ m: 0, display: 'grid', gridTemplateColumns: { xs: '1fr', md: `repeat(${columns}, 1fr)` }, columnGap: 4, ...sx }}>
      {visible.map((item, idx) => (
        <Box
          key={idx}
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'minmax(120px, 38%) 1fr' },
            gap: { xs: 0.25, sm: 2 },
            py: dense ? 1 : 1.5,
            borderBottom: 1,
            borderColor: 'divider',
          }}
        >
          <Typography component="dt" variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
            {item.label}
          </Typography>
          <Typography component="dd" variant="body2" sx={{ m: 0, fontWeight: 500, wordBreak: 'break-word' }}>
            {item.value === null || item.value === undefined || item.value === '' ? '—' : item.value}
          </Typography>
        </Box>
      ))}
    </Box>
  )
}
