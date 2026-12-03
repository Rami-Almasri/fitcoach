import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import dayjs from 'dayjs'
import 'dayjs/locale/ar'
import relativeTime from 'dayjs/plugin/relativeTime'
import localizedFormat from 'dayjs/plugin/localizedFormat'
import en from './locales/en.json'
import ar from './locales/ar.json'
import { STORAGE_KEYS, storageGet, storageSet } from '../utils/storage'
import { setFormatContext } from '../utils/format'

dayjs.extend(relativeTime)
dayjs.extend(localizedFormat)

/** UI languages bundled with the app (UI chrome only — business content comes translated from the API). */
export const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English', dir: 'ltr' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', dir: 'rtl' },
]

const RTL = new Set(['ar', 'fa', 'he', 'ur'])

/** Text direction for a language code. */
export const getDirection = (lng) => (RTL.has(String(lng || '').slice(0, 2)) ? 'rtl' : 'ltr')

function detectInitial() {
  const stored = storageGet(STORAGE_KEYS.locale)
  if (stored && SUPPORTED_LANGUAGES.some((l) => l.code === stored)) return stored
  const nav = (typeof navigator !== 'undefined' && navigator.language) || 'en'
  const short = nav.slice(0, 2)
  return SUPPORTED_LANGUAGES.some((l) => l.code === short) ? short : 'en'
}

function applyDocumentLanguage(lng) {
  const dir = getDirection(lng)
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('lang', lng)
    document.documentElement.setAttribute('dir', dir)
  }
  dayjs.locale(lng === 'ar' ? 'ar' : 'en')
  setFormatContext({ locale: lng })
}

i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, ar: { translation: ar } },
  lng: detectInitial(),
  fallbackLng: 'en',
  supportedLngs: SUPPORTED_LANGUAGES.map((l) => l.code),
  interpolation: { escapeValue: false },
  returnNull: false,
  initAsync: false,
  react: { useSuspense: false },
})

applyDocumentLanguage(i18n.language || 'en')

i18n.on('languageChanged', (lng) => applyDocumentLanguage(lng))

/** Explicit user choice: persists to `fc_locale` and switches the UI language. */
export function setLanguage(lng) {
  storageSet(STORAGE_KEYS.locale, lng)
  return i18n.changeLanguage(lng)
}

export default i18n
