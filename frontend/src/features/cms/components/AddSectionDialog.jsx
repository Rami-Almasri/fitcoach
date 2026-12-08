import { Box, ButtonBase, Dialog, DialogContent, DialogTitle, Grid2 as Grid, IconButton, Typography, alpha, useTheme } from '@mui/material'
import { useTranslation } from 'react-i18next'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import { SECTION_ICONS } from './sectionIcons'

/** Grid of section types to add. */
export default function AddSectionDialog({ open, onClose, types = [], onPick }) {
  const theme = useTheme()
  const { t } = useTranslation()
  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        {t('cms.sections.choose')}
        <IconButton onClick={onClose} aria-label={t('common.close')}>
          <CloseRoundedIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent>
        <Grid container spacing={1.5}>
          {types.map((s) => {
            const Icon = SECTION_ICONS[s.type] || SECTION_ICONS.text
            return (
              <Grid key={s.type} size={{ xs: 12, sm: 6, md: 4 }}>
                <ButtonBase
                  onClick={() => onPick(s.type)}
                  sx={{
                    width: '100%',
                    height: '100%',
                    p: 2,
                    gap: 1.5,
                    borderRadius: 3,
                    alignItems: 'flex-start',
                    justifyContent: 'flex-start',
                    textAlign: 'start',
                    border: `1px solid ${theme.fc.border}`,
                    transition: 'all .2s',
                    '&:hover, &:focus-visible': { borderColor: theme.palette.primary.main, bgcolor: alpha(theme.palette.primary.main, 0.06) },
                  }}
                >
                  <Box sx={{ width: 40, height: 40, flexShrink: 0, borderRadius: 2, display: 'grid', placeItems: 'center', bgcolor: alpha(theme.fc.brand.primary, 0.15), color: theme.palette.mode === 'dark' ? theme.fc.brand.primary : 'primary.main' }}>
                    <Icon fontSize="small" />
                  </Box>
                  <Box>
                    <Typography sx={{ fontWeight: 700 }}>{t(`cms.sections.types.${s.type}`, { defaultValue: s.type })}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {t(`cms.sections.descriptions.${s.type}`, { defaultValue: '' })}
                    </Typography>
                  </Box>
                </ButtonBase>
              </Grid>
            )
          })}
        </Grid>
      </DialogContent>
    </Dialog>
  )
}
