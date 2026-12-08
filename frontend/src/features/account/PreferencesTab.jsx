import { Box, ButtonBase, Stack, Typography, alpha, useTheme } from '@mui/material'
import DarkModeRoundedIcon from '@mui/icons-material/DarkModeRounded'
import LightModeRoundedIcon from '@mui/icons-material/LightModeRounded'
import SettingsBrightnessRoundedIcon from '@mui/icons-material/SettingsBrightnessRounded'
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded'
import { useTranslation } from 'react-i18next'
import { authApi } from '../../api/auth'
import { useAuth } from '../../app/AuthProvider'
import { useThemeMode } from '../../app/theme/ThemeProvider'
import { useToast } from '../../app/ToastProvider'
import SectionCard from '../../components/display/SectionCard'
import { FormSection } from '../../components/form'
import { SUPPORTED_LANGUAGES, setLanguage } from '../../i18n'

function OptionCard({ selected, onClick, icon, title, subtitle, lang }) {
  const theme = useTheme()
  return (
    <ButtonBase
      onClick={onClick}
      aria-pressed={selected}
      lang={lang}
      sx={{
        flex: 1,
        minWidth: 130,
        p: 2,
        borderRadius: 3,
        justifyContent: 'flex-start',
        textAlign: 'start',
        border: `1px solid ${selected ? theme.fc.brand.primary : theme.fc.borderStrong}`,
        bgcolor: selected ? alpha(theme.fc.brand.primary, 0.08) : 'transparent',
        boxShadow: selected ? theme.fc.glow(theme.fc.brand.primary, 0.15) : 'none',
        transition: 'all .15s',
        position: 'relative',
        '&:hover': { borderColor: selected ? theme.fc.brand.primary : theme.palette.text.secondary },
        '&:focus-visible': { boxShadow: theme.fc.focusRing },
      }}
    >
      <Stack spacing={1}>
        <Box sx={{ color: selected ? (theme.palette.mode === 'dark' ? theme.fc.brand.primary : 'primary.main') : 'text.secondary', display: 'flex' }}>{icon}</Box>
        <Box>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="caption" color="text.secondary">
              {subtitle}
            </Typography>
          )}
        </Box>
      </Stack>
      {selected && <CheckCircleRoundedIcon sx={{ position: 'absolute', top: 10, insetInlineEnd: 10, fontSize: 18, color: theme.fc.brand.primary }} />}
    </ButtonBase>
  )
}

/** Language & theme. Applied instantly, persisted on the device and (best effort) to the account. */
export default function PreferencesTab() {
  const { t, i18n } = useTranslation()
  const { mode, setMode } = useThemeMode()
  const { updateUser } = useAuth()
  const toast = useToast()

  const persist = (patch) => {
    updateUser(patch)
    authApi.updateProfile(patch).catch(() => toast.info(t('account.prefsLocalOnly')))
  }

  const modes = [
    { key: 'dark', icon: <DarkModeRoundedIcon />, title: t('theme.dark') },
    { key: 'light', icon: <LightModeRoundedIcon />, title: t('theme.light') },
    { key: 'system', icon: <SettingsBrightnessRoundedIcon />, title: t('theme.system'), subtitle: t('theme.systemHint') },
  ]

  return (
    <SectionCard>
      <FormSection title={t('language.label')} description={t('account.languageHint')}>
        <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
          {SUPPORTED_LANGUAGES.map((l) => (
            <OptionCard
              key={l.code}
              lang={l.code}
              selected={i18n.language === l.code}
              icon={<Typography sx={{ fontWeight: 800, fontSize: '1rem', lineHeight: 1 }}>{l.code.toUpperCase()}</Typography>}
              title={l.nativeName}
              subtitle={l.name}
              onClick={() => {
                setLanguage(l.code)
                persist({ locale: l.code })
              }}
            />
          ))}
        </Stack>
      </FormSection>
      <FormSection title={t('theme.label')} description={t('account.themeHint')} divider={false}>
        <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
          {modes.map((m) => (
            <OptionCard
              key={m.key}
              selected={mode === m.key}
              icon={m.icon}
              title={m.title}
              subtitle={m.subtitle}
              onClick={() => {
                setMode(m.key)
                persist({ theme_preference: m.key })
              }}
            />
          ))}
        </Stack>
      </FormSection>
    </SectionCard>
  )
}
