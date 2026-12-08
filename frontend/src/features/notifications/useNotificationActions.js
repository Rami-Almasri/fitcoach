import { useCallback } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useToast } from '../../app/ToastProvider'
import { notificationsApi } from './api'

/** Shared click / delete / read-all behaviour for the center page and the popover. */
export default function useNotificationActions({ onNavigate } = {}) {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const toast = useToast()
  const refresh = useCallback(() => {
    qc.invalidateQueries({ queryKey: ['notifications'] })
  }, [qc])
  const read = useMutation({ mutationFn: (id) => notificationsApi.read(id), onSuccess: refresh })
  const readAll = useMutation({ mutationFn: () => notificationsApi.readAll(), onSuccess: refresh, onError: (e) => toast.error(e) })
  const remove = useMutation({ mutationFn: (id) => notificationsApi.remove(id), onSuccess: refresh, onError: (e) => toast.error(e) })

  const open = useCallback(
    (item) => {
      if (!item.read_at) read.mutate(item.id)
      const url = item.action_url
      if (!url) return
      onNavigate?.()
      if (url.startsWith('/')) navigate(url)
      else window.open(url, '_blank', 'noopener,noreferrer')
    },
    [navigate, read, onNavigate],
  )
  return { open, read, readAll, remove }
}
