import { Box, ButtonBase, Stack, Typography } from '@mui/material'
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded'
import SectionCard from './SectionCard'
import { flipInRtl } from '../rtl'

/**
 * Card containing a list of rows (upcoming sessions, recent players, top lifts…).
 *
 * @param {object} props
 * @param {React.ReactNode} [props.title]
 * @param {React.ReactNode} [props.action]
 * @param {{ id?: string|number, primary: React.ReactNode, secondary?: React.ReactNode, leading?: React.ReactNode,
 *   trailing?: React.ReactNode, onClick?: () => void }[]} props.items
 * @param {React.ReactNode} [props.empty]   Rendered when items is empty.
 */
export default function ListCard({ title, subtitle, action, items = [], empty, sx }) {
  return (
    <SectionCard title={title} subtitle={subtitle} action={action} padding={{ xs: 2, md: 2.5 }} sx={sx}>
      {items.length === 0 && empty}
      <Stack component="ul" sx={{ listStyle: 'none', m: 0, p: 0, mx: -1 }} spacing={0.25}>
        {items.map((it, i) => {
          const content = (
            <Stack direction="row" alignItems="center" spacing={1.5} sx={{ width: '100%', px: 1, py: 1.1, textAlign: 'start' }}>
              {it.leading && <Box sx={{ flexShrink: 0, display: 'flex' }}>{it.leading}</Box>}
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                  {it.primary}
                </Typography>
                {it.secondary && (
                  <Typography variant="caption" color="text.secondary" noWrap component="div">
                    {it.secondary}
                  </Typography>
                )}
              </Box>
              {it.trailing && <Box sx={{ flexShrink: 0 }}>{it.trailing}</Box>}
              {it.onClick && <ChevronRightRoundedIcon fontSize="small" sx={{ color: 'text.disabled', ...flipInRtl }} />}
            </Stack>
          )
          return (
            <Box component="li" key={it.id ?? i}>
              {it.onClick ? (
                <ButtonBase onClick={it.onClick} sx={{ width: '100%', borderRadius: 2.5, '&:hover': { bgcolor: 'action.hover' } }}>
                  {content}
                </ButtonBase>
              ) : (
                content
              )}
            </Box>
          )
        })}
      </Stack>
    </SectionCard>
  )
}
