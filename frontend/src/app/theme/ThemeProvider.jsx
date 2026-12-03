import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { CacheProvider } from '@emotion/react'
import createCache from '@emotion/cache'
import { prefixer } from 'stylis'
import rtlPlugin from 'stylis-plugin-rtl'
import { CssBaseline, ThemeProvider as MuiThemeProvider, useMediaQuery } from '@mui/material'
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider'
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs'
import { useTranslation } from 'react-i18next'
import { createAppTheme } from './createAppTheme'
import { getDirection } from '../../i18n'
import { useAuth } from '../AuthProvider'
import { useBootstrap } from '../BootstrapProvider'
import { STORAGE_KEYS, storageGet, storageSet } from '../../utils/storage'

const ltrCache = createCache({ key: 'mui', prepend: true })
const rtlCache = createCache({ key: 'muirtl', prepend: true, stylisPlugins: [prefixer, rtlPlugin] })

const ThemeModeContext = createContext(null)
const BrandingContext = createContext(null)

const BUNDLED_FONTS = ['inter', 'barlow condensed', 'ibm plex sans arabic']
const MODES = ['light', 'dark', 'system']

function loadGoogleFont(family) {
  if (!family || BUNDLED_FONTS.includes(family.toLowerCase())) return
  const id = 'fc-brand-font'
  const href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family).replace(/%20/g, '+')}:wght@400;500;600;700&display=swap`
  let link = document.getElementById(id)
  if (!link) {
    link = document.createElement('link')
    link.id = id
    link.rel = 'stylesheet'
    document.head.appendChild(link)
  }
  if (link.getAttribute('href') !== href) link.setAttribute('href', href)
}

function setFavicon(url) {
  let link = document.querySelector('link[rel="icon"]')
  if (!link) {
    link = document.createElement('link')
    link.rel = 'icon'
    document.head.appendChild(link)
  }
  const next = url || '/favicon.svg'
  if (link.getAttribute('href') !== next) {
    link.removeAttribute('type')
    link.setAttribute('href', next)
  }
}

/**
 * Theme provider: light/dark/system mode (persisted in `fc_theme_mode`), branding-driven palette
 * (user gym branding → public bootstrap branding → defaults), RTL emotion cache, `dir`/`lang`
 * on <html>, date-picker localisation, favicon & theme-color.
 */
export function AppThemeProvider({ children }) {
  const { i18n } = useTranslation()
  const { user } = useAuth()
  const { data: bootstrap } = useBootstrap()
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)', { noSsr: true })

  const [mode, setModeState] = useState(() => {
    const stored = storageGet(STORAGE_KEYS.themeMode)
    return MODES.includes(stored) ? stored : 'dark'
  })

  // Adopt the account's saved preference when the user loads (unless the device already chose).
  useEffect(() => {
    const pref = user?.theme_preference
    if (pref && MODES.includes(pref) && !storageGet(STORAGE_KEYS.themeMode)) setModeState(pref)
  }, [user?.theme_preference])

  // Adopt the account language once, unless the device already chose one.
  useEffect(() => {
    const loc = user?.locale
    if (loc && !storageGet(STORAGE_KEYS.locale) && loc !== i18n.language && i18n.options.supportedLngs?.includes(loc)) {
      i18n.changeLanguage(loc)
    }
  }, [user?.locale, i18n])

  // Guests: default locale from bootstrap when the device has none.
  useEffect(() => {
    const loc = bootstrap?.default_locale
    if (!user && loc && !storageGet(STORAGE_KEYS.locale) && loc !== i18n.language && i18n.options.supportedLngs?.includes(loc)) {
      i18n.changeLanguage(loc)
    }
  }, [bootstrap?.default_locale, user, i18n])

  const setMode = useCallback((next) => {
    if (!MODES.includes(next)) return
    storageSet(STORAGE_KEYS.themeMode, next)
    setModeState(next)
  }, [])

  const resolvedMode = mode === 'system' ? (prefersDark ? 'dark' : 'light') : mode
  const language = i18n.language || 'en'
  const localeDir = bootstrap?.locales?.find?.((l) => l.code === language)?.dir
  const direction = localeDir === 'rtl' || localeDir === 'ltr' ? localeDir : getDirection(language)

  const gym = user?.gym || bootstrap?.gym || null
  const rawBranding = gym?.branding || null

  const branding = useMemo(
    () => ({
      appName: rawBranding?.app_name || gym?.name || 'FitCoach',
      gymName: gym?.name || null,
      logoUrl: gym?.logo_url || null,
      faviconUrl: gym?.favicon_url || null,
      primaryColor: rawBranding?.primary_color || null,
      secondaryColor: rawBranding?.secondary_color || null,
      accentColor: rawBranding?.accent_color || null,
      fontFamily: rawBranding?.font_family || null,
      raw: rawBranding,
    }),
    [rawBranding, gym?.name, gym?.logo_url, gym?.favicon_url],
  )

  const theme = useMemo(
    () => createAppTheme({ mode: resolvedMode, direction, language, branding: rawBranding || {} }),
    [resolvedMode, direction, language, rawBranding],
  )

  useEffect(() => {
    document.documentElement.setAttribute('dir', direction)
    document.documentElement.setAttribute('lang', language)
    document.documentElement.setAttribute('data-boot-theme', resolvedMode)
    document.documentElement.style.colorScheme = resolvedMode
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', theme.palette.background.default)
  }, [direction, language, resolvedMode, theme])

  useEffect(() => setFavicon(branding.faviconUrl), [branding.faviconUrl])
  useEffect(() => loadGoogleFont(branding.fontFamily), [branding.fontFamily])

  const modeValue = useMemo(
    () => ({
      mode,
      resolvedMode,
      direction,
      setMode,
      toggleMode: () => setMode(resolvedMode === 'dark' ? 'light' : 'dark'),
    }),
    [mode, resolvedMode, direction, setMode],
  )

  return (
    <CacheProvider value={direction === 'rtl' ? rtlCache : ltrCache}>
      <ThemeModeContext.Provider value={modeValue}>
        <BrandingContext.Provider value={branding}>
          <MuiThemeProvider theme={theme}>
            <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale={language === 'ar' ? 'ar' : 'en'}>
              <CssBaseline enableColorScheme />
              {children}
            </LocalizationProvider>
          </MuiThemeProvider>
        </BrandingContext.Provider>
      </ThemeModeContext.Provider>
    </CacheProvider>
  )
}

/** `{ mode: 'light'|'dark'|'system', resolvedMode, direction, setMode, toggleMode }` */
export function useThemeMode() {
  const ctx = useContext(ThemeModeContext)
  if (!ctx) throw new Error('useThemeMode must be used inside <AppThemeProvider>')
  return ctx
}

/** `{ appName, gymName, logoUrl, faviconUrl, primaryColor, secondaryColor, accentColor, fontFamily, raw }` */
export function useBranding() {
  return useContext(BrandingContext) || { appName: 'FitCoach' }
}
