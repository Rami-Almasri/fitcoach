import { Box, Stack, Typography, alpha, useTheme } from '@mui/material'

/**
 * Vertical activity timeline.
 *
 * @param {object} props
 * @param {{ id?: string|number, title: React.ReactNode, description?: React.ReactNode, time?: React.ReactNode,
 *   icon?: React.ReactNode, color?: 'primary'|'secondary'|'success'|'warning'|'error'|'info', content?: React.ReactNode }[]} props.items
 * @param {boolean} [props.dense]
 */
export default function Timeline({ items = [], dense = false, sx }) {
  const theme = useTheme()
  const colorOf = (c) => (c === 'primary' || !c ? theme.fc.brand.primary : c === 'secondary' ? theme.fc.brand.secondary : theme.palette[c]?.main || theme.fc.brand.primary)
  return (
    <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0, ...sx }}>
      {items.map((item, idx) => {
        const c = colorOf(item.color)
        const last = idx === items.length - 1
        return (
          <Box component="li" key={item.id ?? idx} sx={{ display: 'flex', gap: 1.75, position: 'relative', pb: last ? 0 : dense ? 2 : 3 }}>
            {!last && <Box aria-hidden sx={{ position: 'absolute', insetInlineStart: 15, top: 34, bottom: 4, width: '1px', bgcolor: 'divider' }} />}
            <Box
              sx={{
                width: 32,
                height: 32,
                borderRadius: '50%',
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
                color: c,
                bgcolor: alpha(c, 0.12),
                border: `1px solid ${alpha(c, 0.3)}`,
                '& svg': { fontSize: 16 },
              }}
            >
              {item.icon || <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: c }} />}
            </Box>
            <Box sx={{ flex: 1, minWidth: 0, pt: 0.5 }}>
              <Stack direction="row" spacing={1} alignItems="baseline" justifyContent="space-between">
                <Typography variant="subtitle2" sx={{ fontSize: '0.875rem' }}>
                  {item.title}
                </Typography>
                {item.time && (
                  <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0 }}>
                    {item.time}
                  </Typography>
                )}
              </Stack>
              {item.description && (
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                  {item.description}
                </Typography>
              )}
              {item.content && <Box sx={{ mt: 1 }}>{item.content}</Box>}
            </Box>
          </Box>
        )
      })}
    </Box>
  )
}
