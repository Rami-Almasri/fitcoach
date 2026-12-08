import { useState } from 'react'
import { Accordion, AccordionDetails, AccordionSummary, Box, Typography, alpha, useTheme } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import MarkdownView from '../../../components/display/MarkdownView'

/** Borderless FAQ accordion with a rotating "+" (one open at a time). Items: `{ id, question, answer }`. */
export default function FaqAccordion({ items = [], defaultOpen = null }) {
  const theme = useTheme()
  const [open, setOpen] = useState(defaultOpen)
  return (
    <Box>
      {items.map((f) => {
        const expanded = open === f.id
        return (
          <Accordion
            key={f.id}
            disableGutters
            elevation={0}
            expanded={expanded}
            onChange={() => setOpen(expanded ? null : f.id)}
            sx={{
              bgcolor: 'transparent',
              backgroundImage: 'none',
              border: 'none',
              borderRadius: '0 !important',
              borderBottom: `1px solid ${theme.fc.border}`,
              '&::before': { display: 'none' },
            }}
          >
            <AccordionSummary
              id={`faq-${f.id}-h`}
              aria-controls={`faq-${f.id}-c`}
              expandIcon={
                <Box sx={{ width: 32, height: 32, borderRadius: '50%', display: 'grid', placeItems: 'center', border: `1px solid ${expanded ? theme.fc.brand.primary : theme.fc.borderStrong}`, bgcolor: expanded ? theme.fc.brand.primary : 'transparent', color: expanded ? theme.fc.brand.primaryContrast : 'text.primary', transition: 'all .25s' }}>
                  <AddRoundedIcon fontSize="small" />
                </Box>
              }
              sx={{ px: 0, py: 1, '& .MuiAccordionSummary-expandIconWrapper.Mui-expanded': { transform: 'rotate(45deg)' }, '&:hover .fc-q': { color: theme.palette.mode === 'dark' ? theme.fc.brand.primary : 'primary.main' } }}
            >
              <Typography className="fc-q" component="h3" sx={{ fontWeight: 600, fontSize: { xs: '1rem', md: '1.125rem' }, paddingInlineEnd: 2, transition: 'color .2s' }}>
                {f.question}
              </Typography>
            </AccordionSummary>
            <AccordionDetails id={`faq-${f.id}-c`} sx={{ px: 0, pt: 0, pb: 3, color: 'text.secondary', maxWidth: 720, '& p': { color: alpha(theme.palette.text.primary, 0.72) } }}>
              <MarkdownView source={f.answer || ''} />
            </AccordionDetails>
          </Accordion>
        )
      })}
    </Box>
  )
}
