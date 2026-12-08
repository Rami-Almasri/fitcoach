import { useCallback, useEffect } from 'react'
import { useBlocker } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useConfirm } from '../../app/ConfirmProvider'
import { useToast } from '../../app/ToastProvider'

/**
 * Maps a Laravel 422 ApiError onto react-hook-form fields.
 * Returns `handle(error)` → true when it was a validation error (fields set), false otherwise (toast shown).
 *
 * @example
 * const handleServerErrors = useServerErrors(setError)
 * mutation.mutate(data, { onError: handleServerErrors })
 *
 * @param {Function} setError  from useForm()
 * @param {{ fieldMap?: Record<string, string>, toastOnValidation?: boolean }} [options]  fieldMap renames server keys → form names.
 */
export function useServerErrors(setError, { fieldMap = {}, toastOnValidation = false } = {}) {
  const toast = useToast()
  return useCallback(
    (error) => {
      const errors = error?.errors || {}
      const keys = Object.keys(errors)
      if (error?.status === 422 && keys.length) {
        keys.forEach((k, i) => {
          const msg = Array.isArray(errors[k]) ? errors[k][0] : String(errors[k])
          setError(fieldMap[k] || k, { type: 'server', message: msg }, { shouldFocus: i === 0 })
        })
        if (toastOnValidation) toast.error(error)
        return true
      }
      toast.error(error)
      return false
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [setError, toast, toastOnValidation, JSON.stringify(fieldMap)],
  )
}

/**
 * Warns before leaving a page with unsaved changes (in-app navigation via router blocker + tab close via beforeunload).
 * @example useUnsavedChangesGuard(formState.isDirty && !formState.isSubmitSuccessful)
 * @param {boolean} when
 */
export function useUnsavedChangesGuard(when) {
  const { t } = useTranslation()
  const confirm = useConfirm()
  const blocker = useBlocker(({ currentLocation, nextLocation }) => when && currentLocation.pathname !== nextLocation.pathname)

  useEffect(() => {
    if (blocker.state !== 'blocked') return
    confirm({ title: t('form.unsavedTitle'), description: t('form.unsavedChanges'), confirmText: t('form.leave'), cancelText: t('form.stay'), destructive: true }).then((ok) =>
      ok ? blocker.proceed() : blocker.reset(),
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blocker.state])

  useEffect(() => {
    if (!when) return undefined
    const handler = (e) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [when])
}
