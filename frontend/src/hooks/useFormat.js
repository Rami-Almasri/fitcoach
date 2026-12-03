import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../app/AuthProvider'
import * as f from '../utils/format'

/**
 * Formatting helpers bound to the active language and the gym's currency/timezone/units.
 * Re-renders when the language or user changes.
 * @example const { formatCurrency, formatDate } = useFormat(); formatCurrency(49)
 */
export default function useFormat() {
  const { i18n } = useTranslation()
  const { user } = useAuth()
  const lang = i18n.language
  return useMemo(() => {
    const gym = user?.gym
    const tz = user?.timezone || gym?.timezone
    const withLocale = (o = {}) => ({ locale: lang, timezone: tz, ...o })
    return {
      formatDate: (v, o) => f.formatDate(v, withLocale(o)),
      formatDateTime: (v, o) => f.formatDateTime(v, withLocale(o)),
      formatTime: (v, o) => f.formatTime(v, withLocale(o)),
      formatRelative: (v, o) => f.formatRelative(v, { locale: lang, ...o }),
      formatNumber: (v, o) => f.formatNumber(v, { locale: lang, ...o }),
      formatPercent: (v, o) => f.formatPercent(v, { locale: lang, ...o }),
      formatCurrency: (v, cur, o) => f.formatCurrency(v, cur || gym?.currency, { locale: lang, ...o }),
      formatWeight: (v, unit, o) => f.formatWeight(v, unit || gym?.units?.weight, { locale: lang, ...o }),
      formatDuration: (v, o) => f.formatDuration(v, { locale: lang, ...o }),
    }
  }, [lang, user])
}
