import { createTheme, alpha } from '@mui/material/styles'
import { contrastTextFor, ensureContrast, lighten, darken, safeColor } from '../../utils/color'

/** Default brand (overridden at runtime by tenant branding from the API). */
export const DEFAULT_BRANDING = {
  primary_color: '#C8FF3D',
  secondary_color: '#7C5CFF',
  accent_color: '#22D3EE',
  font_family: null,
}

const SURFACES = {
  dark: {
    base: '#0A0C0F',
    paper: '#12151A',
    raised: '#181C22',
    sunken: '#0E1014',
    border: 'rgba(255,255,255,0.06)',
    borderStrong: 'rgba(255,255,255,0.12)',
    text: '#F2F4F7',
    textSecondary: '#98A2B3',
    textDisabled: '#5B6472',
    hover: 'rgba(255,255,255,0.04)',
    selected: 'rgba(255,255,255,0.07)',
  },
  light: {
    base: '#F5F6F8',
    paper: '#FFFFFF',
    raised: '#FFFFFF',
    sunken: '#EEF0F3',
    border: '#E6E8EC',
    borderStrong: '#D5D9E0',
    text: '#0F1419',
    textSecondary: '#5B6472',
    textDisabled: '#9AA3AF',
    hover: 'rgba(15,20,25,0.04)',
    selected: 'rgba(15,20,25,0.06)',
  },
}

const SEMANTIC = {
  dark: { success: '#34D399', warning: '#FBBF24', error: '#F87171', info: '#60A5FA' },
  light: { success: '#079455', warning: '#B54708', error: '#D92D20', info: '#1570EF' },
}

export const FONT_UI = '"Inter", "Segoe UI", system-ui, -apple-system, Roboto, "Helvetica Neue", Arial, sans-serif'
export const FONT_AR = '"IBM Plex Sans Arabic", "Inter", "Segoe UI", Tahoma, system-ui, sans-serif'
export const FONT_DISPLAY = '"Barlow Condensed", "Inter", "Arial Narrow", sans-serif'
export const FONT_DISPLAY_AR = '"IBM Plex Sans Arabic", "Barlow Condensed", sans-serif'

/**
 * Builds the FitCoach MUI theme.
 * @param {{ mode: 'light'|'dark', direction: 'ltr'|'rtl', language: string, branding?: object }} opts
 */
export function createAppTheme({ mode = 'dark', direction = 'ltr', language = 'en', branding = {} } = {}) {
  const s = SURFACES[mode]
  const sem = SEMANTIC[mode]
  const isAr = language === 'ar'

  const brandPrimary = safeColor(branding?.primary_color, DEFAULT_BRANDING.primary_color)
  const brandSecondary = safeColor(branding?.secondary_color, DEFAULT_BRANDING.secondary_color)
  const brandAccent = safeColor(branding?.accent_color, DEFAULT_BRANDING.accent_color)

  // Text-safe versions for outline/text usage; raw brand kept for fills & glows.
  const primaryMain = ensureContrast(brandPrimary, s.paper, 3)
  const secondaryMain = ensureContrast(brandSecondary, s.paper, 3)

  const customFont = typeof branding?.font_family === 'string' && branding.font_family.trim()
    ? `"${branding.font_family.trim().replace(/"/g, '')}", `
    : ''
  const bodyFont = customFont + (isAr ? FONT_AR : FONT_UI)
  const displayFont = isAr ? FONT_DISPLAY_AR : FONT_DISPLAY

  const radius = { xs: 8, sm: 10, md: 14, lg: 16, xl: 22 }
  const focusRing = `0 0 0 3px ${alpha(brandPrimary, mode === 'dark' ? 0.35 : 0.45)}`
  const ease = 'cubic-bezier(0.2, 0.8, 0.2, 1)'

  const fc = {
    brand: {
      primary: brandPrimary,
      primaryContrast: contrastTextFor(brandPrimary),
      secondary: brandSecondary,
      secondaryContrast: contrastTextFor(brandSecondary),
      accent: brandAccent,
    },
    surface: { base: s.base, paper: s.paper, raised: s.raised, sunken: s.sunken },
    border: s.border,
    borderStrong: s.borderStrong,
    radius,
    displayFont,
    focusRing,
    ease,
    glow: (color = brandPrimary, strength = 0.35) => `0 0 0 1px ${alpha(color, 0.25)}, 0 8px 32px -8px ${alpha(color, strength)}`,
    gradients: {
      primary: `linear-gradient(135deg, ${brandPrimary} 0%, ${lighten(brandPrimary, 0.15)} 50%, ${brandAccent} 140%)`,
      secondary: `linear-gradient(135deg, ${brandSecondary} 0%, ${darken(brandSecondary, 0.25)} 100%)`,
      hero:
        mode === 'dark'
          ? `radial-gradient(120% 140% at 0% 0%, ${alpha(brandSecondary, 0.28)} 0%, transparent 55%), radial-gradient(90% 120% at 100% 100%, ${alpha(brandPrimary, 0.16)} 0%, transparent 60%), ${s.paper}`
          : `radial-gradient(120% 140% at 0% 0%, ${alpha(brandSecondary, 0.14)} 0%, transparent 55%), radial-gradient(90% 120% at 100% 100%, ${alpha(brandPrimary, 0.22)} 0%, transparent 60%), ${s.paper}`,
      sheen: `linear-gradient(180deg, ${alpha('#FFFFFF', mode === 'dark' ? 0.04 : 0.6)} 0%, transparent 100%)`,
    },
    chart: [brandPrimary, brandSecondary, brandAccent, sem.warning, sem.error, sem.success, sem.info],
  }

  const theme = createTheme({
    direction,
    palette: {
      mode,
      primary: { main: primaryMain, light: lighten(brandPrimary, 0.2), dark: darken(brandPrimary, 0.2), contrastText: contrastTextFor(primaryMain) },
      secondary: { main: secondaryMain, light: lighten(brandSecondary, 0.2), dark: darken(brandSecondary, 0.2), contrastText: contrastTextFor(secondaryMain) },
      success: { main: sem.success, contrastText: contrastTextFor(sem.success) },
      warning: { main: sem.warning, contrastText: contrastTextFor(sem.warning) },
      error: { main: sem.error, contrastText: contrastTextFor(sem.error) },
      info: { main: sem.info, contrastText: contrastTextFor(sem.info) },
      background: { default: s.base, paper: s.paper },
      text: { primary: s.text, secondary: s.textSecondary, disabled: s.textDisabled },
      divider: s.border,
      action: { hover: s.hover, selected: s.selected, focus: alpha(brandPrimary, 0.12), disabledBackground: alpha(s.text, 0.08), disabled: s.textDisabled },
    },
    shape: { borderRadius: radius.sm },
    spacing: 8,
    typography: {
      fontFamily: bodyFont,
      fontSize: 14,
      htmlFontSize: 16,
      h1: { fontWeight: 700, fontSize: '2.25rem', lineHeight: 1.15, letterSpacing: isAr ? 0 : '-0.025em' },
      h2: { fontWeight: 700, fontSize: '1.875rem', lineHeight: 1.2, letterSpacing: isAr ? 0 : '-0.022em' },
      h3: { fontWeight: 700, fontSize: '1.5rem', lineHeight: 1.25, letterSpacing: isAr ? 0 : '-0.02em' },
      h4: { fontWeight: 650, fontSize: '1.25rem', lineHeight: 1.3, letterSpacing: isAr ? 0 : '-0.015em' },
      h5: { fontWeight: 650, fontSize: '1.0625rem', lineHeight: 1.35, letterSpacing: isAr ? 0 : '-0.01em' },
      h6: { fontWeight: 600, fontSize: '0.9375rem', lineHeight: 1.4 },
      subtitle1: { fontWeight: 500, fontSize: '0.9375rem' },
      subtitle2: { fontWeight: 600, fontSize: '0.8125rem' },
      body1: { fontSize: '0.9375rem', lineHeight: 1.6 },
      body2: { fontSize: '0.8125rem', lineHeight: 1.55 },
      caption: { fontSize: '0.75rem', lineHeight: 1.45 },
      overline: { fontWeight: 600, fontSize: '0.6875rem', letterSpacing: isAr ? 0 : '0.12em', lineHeight: 1.6 },
      button: { fontWeight: 600, textTransform: 'none', letterSpacing: isAr ? 0 : '-0.005em' },
      // Custom athletic display variants
      display1: { fontFamily: displayFont, fontWeight: 800, fontSize: 'clamp(2.75rem, 6vw, 4.75rem)', lineHeight: 0.92, letterSpacing: isAr ? 0 : '-0.01em', textTransform: 'uppercase' },
      display2: { fontFamily: displayFont, fontWeight: 800, fontSize: 'clamp(2rem, 4vw, 3rem)', lineHeight: 0.95, letterSpacing: isAr ? 0 : '-0.005em', textTransform: 'uppercase' },
      display3: { fontFamily: displayFont, fontWeight: 700, fontSize: '1.75rem', lineHeight: 1, textTransform: 'uppercase' },
      stat: { fontFamily: displayFont, fontWeight: 700, fontSize: '2.25rem', lineHeight: 1, letterSpacing: isAr ? 0 : '-0.01em', fontVariantNumeric: 'tabular-nums' },
      eyebrow: { fontFamily: bodyFont, fontWeight: 600, fontSize: '0.6875rem', lineHeight: 1.4, letterSpacing: isAr ? 0 : '0.14em', textTransform: 'uppercase' },
    },
    breakpoints: { values: { xs: 0, sm: 600, md: 900, lg: 1200, xl: 1536 } },
    transitions: { easing: { easeOut: ease } },
  })

  theme.fc = fc

  theme.components = {
    MuiCssBaseline: {
      styleOverrides: {
        ':root': { colorScheme: mode },
        html: { WebkitFontSmoothing: 'antialiased', MozOsxFontSmoothing: 'grayscale', textRendering: 'optimizeLegibility' },
        body: { backgroundColor: s.base, color: s.text, fontFeatureSettings: '"cv11", "ss01", "ss03"' },
        '::selection': { backgroundColor: alpha(brandPrimary, 0.32), color: s.text },
        '*': { scrollbarWidth: 'thin', scrollbarColor: `${s.borderStrong} transparent` },
        '*::-webkit-scrollbar': { width: 10, height: 10 },
        '*::-webkit-scrollbar-track': { background: 'transparent' },
        '*::-webkit-scrollbar-thumb': { backgroundColor: s.borderStrong, borderRadius: 10, border: '3px solid transparent', backgroundClip: 'content-box' },
        '*::-webkit-scrollbar-thumb:hover': { backgroundColor: s.textDisabled },
        ':focus-visible': { outline: 'none' },
        'a:focus-visible, [role="button"]:focus-visible': { boxShadow: focusRing, borderRadius: 6 },
        '.fc-num': { fontVariantNumeric: 'tabular-nums' },
        '@keyframes fcFadeUp': { from: { opacity: 0, transform: 'translateY(6px)' }, to: { opacity: 1, transform: 'none' } },
        '@keyframes fcPulse': { '0%,100%': { opacity: 1 }, '50%': { opacity: 0.55 } },
        '@media (prefers-reduced-motion: reduce)': {
          '*, *::before, *::after': { animationDuration: '0.01ms !important', animationIterationCount: '1 !important', transitionDuration: '0.01ms !important', scrollBehavior: 'auto !important' },
        },
      },
    },
    MuiTypography: {
      defaultProps: {
        variantMapping: { display1: 'h1', display2: 'h2', display3: 'h3', stat: 'div', eyebrow: 'span' },
      },
    },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: { backgroundImage: 'none' },
        outlined: { borderColor: s.border },
      },
    },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          borderRadius: radius.lg,
          border: `1px solid ${s.border}`,
          backgroundColor: s.paper,
          backgroundImage: 'none',
          transition: `border-color .2s ${ease}, transform .2s ${ease}, box-shadow .2s ${ease}`,
        },
      },
    },
    MuiCardContent: { styleOverrides: { root: { padding: 20, '&:last-child': { paddingBottom: 20 } } } },
    MuiButtonBase: { defaultProps: { disableRipple: false } },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: radius.sm,
          minHeight: 40,
          paddingInline: 16,
          transition: `background-color .15s ${ease}, box-shadow .2s ${ease}, transform .1s ${ease}, border-color .15s ${ease}`,
          '&:focus-visible': { boxShadow: focusRing },
          '&:active': { transform: 'translateY(1px)' },
        },
        sizeSmall: { minHeight: 32, paddingInline: 12, fontSize: '0.8125rem', borderRadius: radius.xs },
        sizeLarge: { minHeight: 48, paddingInline: 22, fontSize: '0.9375rem', borderRadius: radius.md },
        containedPrimary: {
          backgroundColor: brandPrimary,
          color: fc.brand.primaryContrast,
          boxShadow: `inset 0 1px 0 ${alpha('#fff', 0.25)}`,
          '&:hover': { backgroundColor: lighten(brandPrimary, 0.08), boxShadow: `inset 0 1px 0 ${alpha('#fff', 0.25)}, 0 8px 24px -8px ${alpha(brandPrimary, 0.6)}` },
        },
        containedSecondary: {
          backgroundColor: brandSecondary,
          color: fc.brand.secondaryContrast,
          '&:hover': { backgroundColor: lighten(brandSecondary, 0.08) },
        },
        outlined: { borderColor: s.borderStrong, '&:hover': { borderColor: s.textDisabled, backgroundColor: s.hover } },
        outlinedInherit: { borderColor: s.borderStrong },
        text: { '&:hover': { backgroundColor: s.hover } },
      },
      variants: [
        {
          props: { variant: 'soft' },
          style: { backgroundColor: alpha(primaryMain, 0.12), color: mode === 'dark' ? brandPrimary : primaryMain, '&:hover': { backgroundColor: alpha(primaryMain, 0.2) } },
        },
        {
          props: { variant: 'soft', color: 'inherit' },
          style: { backgroundColor: s.hover, color: s.text, '&:hover': { backgroundColor: s.selected } },
        },
        {
          props: { variant: 'soft', color: 'error' },
          style: { backgroundColor: alpha(sem.error, 0.12), color: sem.error, '&:hover': { backgroundColor: alpha(sem.error, 0.2) } },
        },
      ],
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          borderRadius: radius.sm,
          transition: `background-color .15s ${ease}, color .15s ${ease}`,
          '&:focus-visible': { boxShadow: focusRing },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { borderRadius: 8, fontWeight: 600, fontSize: '0.75rem', height: 26 },
        sizeSmall: { height: 22, fontSize: '0.6875rem' },
        outlined: { borderColor: s.borderStrong },
        colorDefault: { '&.MuiChip-filled': { backgroundColor: s.selected } },
      },
    },
    MuiTooltip: {
      defaultProps: { arrow: true, enterDelay: 300 },
      styleOverrides: {
        tooltip: { backgroundColor: mode === 'dark' ? '#F2F4F7' : '#0F1419', color: mode === 'dark' ? '#0F1419' : '#F2F4F7', fontSize: '0.75rem', fontWeight: 500, borderRadius: 8, padding: '6px 10px' },
        arrow: { color: mode === 'dark' ? '#F2F4F7' : '#0F1419' },
      },
    },
    MuiInputLabel: { styleOverrides: { root: { fontWeight: 500 } } },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: radius.sm,
          backgroundColor: mode === 'dark' ? s.sunken : s.paper,
          transition: `box-shadow .15s ${ease}, background-color .15s ${ease}`,
          '& .MuiOutlinedInput-notchedOutline': { borderColor: s.borderStrong, transition: `border-color .15s ${ease}` },
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: s.textDisabled },
          '&.Mui-focused': { boxShadow: focusRing },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: primaryMain, borderWidth: 1 },
          '&.Mui-error.Mui-focused': { boxShadow: `0 0 0 3px ${alpha(sem.error, 0.25)}` },
        },
        input: { '&::placeholder': { color: s.textDisabled, opacity: 1 } },
      },
    },
    MuiTextField: { defaultProps: { fullWidth: true } },
    MuiFormHelperText: { styleOverrides: { root: { marginInline: 2 } } },
    MuiSelect: { defaultProps: { MenuProps: { PaperProps: { sx: { mt: 0.5 } } } } },
    MuiMenu: {
      styleOverrides: {
        paper: { borderRadius: radius.md, border: `1px solid ${s.borderStrong}`, backgroundColor: s.raised, boxShadow: mode === 'dark' ? '0 16px 48px -12px rgba(0,0,0,0.7)' : '0 16px 48px -12px rgba(15,20,25,0.18)' },
        list: { padding: 6 },
      },
    },
    MuiMenuItem: {
      styleOverrides: {
        root: { borderRadius: 8, minHeight: 38, fontSize: '0.875rem', gap: 10, '& .MuiListItemIcon-root': { minWidth: 0 } },
      },
    },
    MuiPopover: { styleOverrides: { paper: { borderRadius: radius.md, border: `1px solid ${s.borderStrong}`, backgroundColor: s.raised } } },
    MuiAutocomplete: {
      styleOverrides: {
        paper: { borderRadius: radius.md, border: `1px solid ${s.borderStrong}`, backgroundColor: s.raised, marginTop: 4 },
        option: { borderRadius: 8, margin: '0 6px', fontSize: '0.875rem' },
        listbox: { padding: '6px 0' },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: { borderRadius: radius.xl, border: `1px solid ${s.borderStrong}`, backgroundColor: s.paper, backgroundImage: fc.gradients.sheen },
      },
    },
    MuiBackdrop: { styleOverrides: { root: { backgroundColor: mode === 'dark' ? 'rgba(4,5,7,0.72)' : 'rgba(15,20,25,0.4)', backdropFilter: 'blur(4px)' }, invisible: { backgroundColor: 'transparent', backdropFilter: 'none' } } },
    MuiDialogTitle: { styleOverrides: { root: { fontWeight: 700, fontSize: '1.125rem', padding: '20px 24px 8px' } } },
    MuiDialogContent: { styleOverrides: { root: { padding: '8px 24px 16px' } } },
    MuiDialogActions: { styleOverrides: { root: { padding: '12px 24px 20px', gap: 8 } } },
    MuiDrawer: { styleOverrides: { paper: { backgroundColor: s.paper, borderColor: s.border, backgroundImage: 'none' } } },
    MuiAppBar: { defaultProps: { elevation: 0, color: 'transparent' } },
    MuiDivider: { styleOverrides: { root: { borderColor: s.border } } },
    MuiListItemButton: {
      styleOverrides: {
        root: { borderRadius: radius.sm, '&:focus-visible': { boxShadow: focusRing } },
      },
    },
    MuiTabs: {
      styleOverrides: {
        root: { minHeight: 40 },
        indicator: { height: 2, borderRadius: 2, backgroundColor: mode === 'dark' ? brandPrimary : primaryMain },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: { minHeight: 40, textTransform: 'none', fontWeight: 600, fontSize: '0.875rem', paddingInline: 12, minWidth: 0, color: s.textSecondary, '&.Mui-selected': { color: s.text } },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: { borderBottom: `1px solid ${s.border}`, fontSize: '0.8125rem', paddingBlock: 12 },
        head: { fontWeight: 600, color: s.textSecondary, fontSize: '0.75rem', letterSpacing: isAr ? 0 : '0.02em', backgroundColor: mode === 'dark' ? s.paper : '#FAFBFC', whiteSpace: 'nowrap' },
        sizeSmall: { paddingBlock: 6 },
      },
    },
    MuiTableRow: { styleOverrides: { root: { transition: `background-color .12s ${ease}`, '&.MuiTableRow-hover:hover': { backgroundColor: s.hover } } } },
    MuiTablePagination: { styleOverrides: { root: { borderTop: 'none' }, toolbar: { minHeight: 52 } } },
    MuiSwitch: {
      styleOverrides: {
        root: { width: 44, height: 26, padding: 0, margin: 8 },
        switchBase: {
          padding: 3,
          '&.Mui-checked': { transform: 'translateX(18px)', color: fc.brand.primaryContrast, '& + .MuiSwitch-track': { backgroundColor: brandPrimary, opacity: 1 } },
          '&.Mui-focusVisible + .MuiSwitch-track': { boxShadow: focusRing },
        },
        thumb: { width: 20, height: 20, boxShadow: 'none' },
        track: { borderRadius: 13, backgroundColor: s.borderStrong, opacity: 1 },
      },
    },
    MuiCheckbox: { styleOverrides: { root: { color: s.textDisabled } } },
    MuiLinearProgress: { styleOverrides: { root: { borderRadius: 4, backgroundColor: s.selected }, bar: { borderRadius: 4 } } },
    MuiSkeleton: {
      defaultProps: { animation: 'wave' },
      styleOverrides: { root: { backgroundColor: mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(15,20,25,0.06)', borderRadius: 8 } },
    },
    MuiAlert: { styleOverrides: { root: { borderRadius: radius.md, alignItems: 'center' } } },
    MuiAvatar: { styleOverrides: { root: { fontWeight: 600 } } },
    MuiBadge: { styleOverrides: { badge: { fontWeight: 700, fontSize: '0.65rem', minWidth: 18, height: 18 } } },
    MuiBreadcrumbs: { styleOverrides: { root: { fontSize: '0.8125rem' }, separator: { marginInline: 6, color: s.textDisabled } } },
    MuiBottomNavigation: { styleOverrides: { root: { backgroundColor: 'transparent', height: 64 } } },
    MuiBottomNavigationAction: {
      styleOverrides: {
        root: { color: s.textSecondary, minWidth: 0, paddingInline: 4, '&.Mui-selected': { color: mode === 'dark' ? brandPrimary : primaryMain } },
        label: { fontSize: '0.6875rem', fontWeight: 600, '&.Mui-selected': { fontSize: '0.6875rem' } },
      },
    },
    MuiToggleButton: { styleOverrides: { root: { textTransform: 'none', fontWeight: 600, borderColor: s.borderStrong, borderRadius: radius.sm } } },
    MuiLink: { defaultProps: { underline: 'hover' }, styleOverrides: { root: { fontWeight: 600 } } },
  }

  return theme
}
