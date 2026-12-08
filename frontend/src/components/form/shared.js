import { useFormContext } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

/** Uses the explicit `control` prop or falls back to the nearest <FormProvider>. */
export function useFieldControl(control) {
  const ctx = useFormContext()
  const c = control || ctx?.control
  if (!c) throw new Error('Form fields need a `control` prop or a <FormProvider> ancestor')
  return c
}

/** Merges the `required` shortcut into RHF rules with a translated message. */
export function useRules(rules, required) {
  const { t } = useTranslation()
  if (!required) return rules
  return { required: t('form.required'), ...(rules || {}) }
}
