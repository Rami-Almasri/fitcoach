import { useEffect } from 'react'
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, useMediaQuery, useTheme } from '@mui/material'
import { FormProvider, useForm } from 'react-hook-form'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useServerErrors } from '../../../components/form'
import { useToast } from '../../../app/ToastProvider'

/**
 * Dialog + react-hook-form wrapper for small library editors. Children render fields (FormProvider context).
 * @param {{ open: boolean, title: string, row?: object|null, api: object, toDefaults: (row) => object, toPayload: (values) => object,
 *   onClose: () => void, onSaved: () => void, maxWidth?: string, children: (form) => React.ReactNode }} props
 */
export default function CrudDialog({ open, title, row, api, toDefaults, toPayload, onClose, onSaved, maxWidth = 'sm', children }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'))
  const toast = useToast()
  const form = useForm({ defaultValues: toDefaults(row) })
  const { reset, handleSubmit, setError } = form
  useEffect(() => {
    if (open) reset(toDefaults(row))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, row])
  const onServerError = useServerErrors(setError)
  const save = useMutation({
    mutationFn: (v) => (row?.id ? api.update(row.id, toPayload(v)) : api.create(toPayload(v))),
    onSuccess: () => {
      toast.success(t('gamification.hub.saved'))
      onSaved?.()
    },
    onError: onServerError,
  })
  return (
    <Dialog open={open} onClose={save.isPending ? undefined : onClose} fullWidth maxWidth={maxWidth} fullScreen={fullScreen} aria-labelledby="gam-crud-title">
      <FormProvider {...form}>
        <form onSubmit={handleSubmit((v) => save.mutate(v))} noValidate>
          <DialogTitle id="gam-crud-title">{title}</DialogTitle>
          <DialogContent dividers>{children(form)}</DialogContent>
          <DialogActions>
            <Button color="inherit" variant="outlined" onClick={onClose} disabled={save.isPending}>{t('common.cancel')}</Button>
            <Button type="submit" variant="contained" disabled={save.isPending}>{save.isPending ? t('common.saving') : t('common.save')}</Button>
          </DialogActions>
        </form>
      </FormProvider>
    </Dialog>
  )
}

/** Shared delete handler (confirm with consequence → remove → toast → refresh). */
export function useLibraryRemove({ api, queryKey }) {
  const { t } = useTranslation()
  const toast = useToast()
  const qc = useQueryClient()
  return async (row) => {
    await api.remove(row.id)
    toast.success(t('gamification.hub.deleted'))
    qc.invalidateQueries({ queryKey })
  }
}

/** Returns `(queryKey) => invalidate`. */
export function useLibraryRefresh() {
  const qc = useQueryClient()
  return (queryKey) => qc.invalidateQueries({ queryKey })
}
