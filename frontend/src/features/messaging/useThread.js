import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../../app/AuthProvider'
import { useToast } from '../../app/ToastProvider'
import { messagingApi } from './api'

const PAGE = 30
const POLL_MS = 5000
const REFRESH_EVERY = 4 // every Nth poll also re-reads the latest page (picks up edits / deletes)

/** Merge messages by id, ascending. */
function merge(prev, incoming) {
  const map = new Map(prev.map((m) => [m.id, m]))
  incoming.forEach((m) => map.set(m.id, m))
  return [...map.values()].sort((a, b) => a.id - b.id)
}

/**
 * Thread state for one conversation: cursor pagination upwards (before_id) with scroll anchoring,
 * polling for new messages (after_id, paused while the tab is hidden), optimistic send with retry,
 * edit / delete and mark-read.
 */
export default function useThread(conversationId, myLastReadId) {
  const { user } = useAuth()
  const toast = useToast()
  const qc = useQueryClient()
  const [messages, setMessages] = useState([])
  const [pending, setPending] = useState([])
  const [state, setState] = useState({ status: 'loading', error: null, hasMore: false, loadingOlder: false })
  const scrollRef = useRef(null)
  const stick = useRef(true)
  const anchor = useRef(null)
  const idRef = useRef(conversationId)
  const messagesRef = useRef([])
  const markedRef = useRef(0)
  messagesRef.current = messages

  const invalidateLists = useCallback(() => {
    qc.invalidateQueries({ queryKey: ['messaging', 'conversations'] })
    qc.invalidateQueries({ queryKey: ['messaging', 'unread'] })
  }, [qc])

  const loadInitial = useCallback(async () => {
    setState((s) => ({ ...s, status: 'loading', error: null }))
    try {
      const res = await messagingApi.messages(conversationId, { limit: PAGE })
      if (idRef.current !== conversationId) return
      stick.current = true
      setMessages([...res.data].reverse())
      setState({ status: 'ready', error: null, hasMore: Boolean(res.meta?.has_more), loadingOlder: false })
    } catch (error) {
      if (idRef.current === conversationId) setState((s) => ({ ...s, status: 'error', error }))
    }
  }, [conversationId])

  useEffect(() => {
    idRef.current = conversationId
    setMessages([])
    setPending([])
    markedRef.current = 0
    loadInitial()
  }, [conversationId, loadInitial])

  const loadOlder = useCallback(async () => {
    const oldest = messagesRef.current[0]?.id
    if (!oldest || state.loadingOlder || !state.hasMore) return
    setState((s) => ({ ...s, loadingOlder: true }))
    try {
      const res = await messagingApi.messages(conversationId, { before_id: oldest, limit: PAGE })
      if (idRef.current !== conversationId) return
      const el = scrollRef.current
      anchor.current = el ? { height: el.scrollHeight, top: el.scrollTop } : null
      stick.current = false
      setMessages((prev) => merge(prev, res.data))
      setState((s) => ({ ...s, hasMore: Boolean(res.meta?.has_more), loadingOlder: false }))
    } catch (error) {
      setState((s) => ({ ...s, loadingOlder: false }))
      toast.error(error)
    }
  }, [conversationId, state.loadingOlder, state.hasMore, toast])

  // Keep the viewport stable after prepending, or glued to the bottom for new messages.
  useLayoutEffect(() => {
    const el = scrollRef.current
    if (!el) return
    if (anchor.current) {
      el.scrollTop = anchor.current.top + (el.scrollHeight - anchor.current.height)
      anchor.current = null
    } else if (stick.current) {
      el.scrollTop = el.scrollHeight
    }
  }, [messages, pending, state.status])

  // Polling.
  useEffect(() => {
    if (state.status !== 'ready') return undefined
    let n = 0
    let busy = false
    const tick = async () => {
      if (document.hidden || busy) return
      busy = true
      n += 1
      try {
        const real = messagesRef.current
        const newest = real.length ? real[real.length - 1].id : null
        const res = await messagingApi.messages(conversationId, newest && n % REFRESH_EVERY !== 0 ? { after_id: newest, limit: 50 } : { limit: PAGE })
        if (idRef.current !== conversationId) return
        if (res.data.length) {
          const el = scrollRef.current
          if (el) stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 140
          setMessages((prev) => {
            const next = merge(prev, res.data)
            return next.length === prev.length && next.every((m, i) => m === prev[i]) ? prev : next
          })
          if (newest && res.data.some((m) => m.id > newest)) qc.invalidateQueries({ queryKey: ['messaging', 'conversations'] })
        }
      } catch {
        /* polling is best-effort */
      } finally {
        busy = false
      }
    }
    const timer = setInterval(tick, POLL_MS)
    const onVisible = () => !document.hidden && tick()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [conversationId, state.status, qc])

  // Mark read when the newest message has been seen.
  const newestId = messages.length ? messages[messages.length - 1].id : 0
  useEffect(() => {
    if (!newestId || document.hidden) return
    if (newestId <= (myLastReadId || 0) || newestId <= markedRef.current) return
    markedRef.current = newestId
    messagingApi.markRead(conversationId, newestId).then(invalidateLists).catch(() => { markedRef.current = 0 })
  }, [newestId, myLastReadId, conversationId, invalidateLists])

  const patch = (localId, fields) => setPending((p) => p.map((m) => (m.localId === localId ? { ...m, ...fields } : m)))

  const run = useCallback(
    async (item) => {
      patch(item.localId, { status: 'sending', progress: item.files.length ? 0 : null })
      try {
        const msg = await messagingApi.send(conversationId, { body: item.body, files: item.files }, (p) => patch(item.localId, { progress: p }))
        if (idRef.current !== conversationId) return
        item.attachments.forEach((a) => a.previewUrl && URL.revokeObjectURL(a.previewUrl))
        setPending((p) => p.filter((m) => m.localId !== item.localId))
        stick.current = true
        setMessages((prev) => merge(prev, [msg]))
        invalidateLists()
      } catch (error) {
        patch(item.localId, { status: 'failed' })
        toast.error(error?.message ? error : new Error('send failed'))
      }
    },
    [conversationId, invalidateLists, toast],
  )

  const send = useCallback(
    ({ body, files }) => {
      const item = {
        localId: `l${Date.now()}${Math.random().toString(36).slice(2, 7)}`,
        is_mine: true, is_deleted: false, status: 'sending', progress: files.length ? 0 : null,
        sender: { id: user?.id, name: user?.name, avatar_url: user?.avatar_url },
        body, files, created_at: new Date().toISOString(),
        attachments: files.map((f) => ({ kind: f.type.startsWith('image/') ? 'image' : 'document', mime_type: f.type, original_name: f.name, size: f.size, previewUrl: f.type.startsWith('image/') ? URL.createObjectURL(f) : null })),
      }
      stick.current = true
      setPending((p) => [...p, item])
      run(item)
    },
    [run, user],
  )

  const retry = useCallback((item) => run(item), [run])
  const discard = useCallback((item) => setPending((p) => p.filter((m) => m.localId !== item.localId)), [])

  const edit = useCallback(
    async (message, body) => {
      const before = message
      setMessages((prev) => prev.map((m) => (m.id === message.id ? { ...m, body, edited_at: new Date().toISOString() } : m)))
      try {
        const saved = await messagingApi.edit(message.id, body)
        if (saved?.id) setMessages((prev) => merge(prev, [saved]))
        invalidateLists()
      } catch (error) {
        setMessages((prev) => prev.map((m) => (m.id === before.id ? before : m)))
        toast.error(error)
      }
    },
    [invalidateLists, toast],
  )

  const remove = useCallback(
    async (message) => {
      setMessages((prev) => prev.map((m) => (m.id === message.id ? { ...m, is_deleted: true, body: null, attachments: [] } : m)))
      try {
        await messagingApi.remove(message.id)
        invalidateLists()
      } catch (error) {
        setMessages((prev) => prev.map((m) => (m.id === message.id ? message : m)))
        toast.error(error)
      }
    },
    [invalidateLists, toast],
  )

  const onScroll = useCallback(() => {
    const el = scrollRef.current
    if (!el) return
    stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 140
    if (el.scrollTop < 160) loadOlder()
  }, [loadOlder])

  return { messages, pending, state, scrollRef, onScroll, loadOlder, loadInitial, send, retry, discard, edit, remove }
}
