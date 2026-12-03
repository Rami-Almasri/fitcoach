import { createContext, useCallback, useContext, useRef, useState } from 'react'
import ConfirmDialog from '../components/feedback/ConfirmDialog'

const ConfirmContext = createContext(null)

/** Hosts a single ConfirmDialog driven by `useConfirm()`. */
export function ConfirmProvider({ children }) {
  const [options, setOptions] = useState(null)
  const resolver = useRef(null)

  const confirm = useCallback((opts = {}) => {
    return new Promise((resolve) => {
      if (resolver.current) resolver.current(false)
      resolver.current = resolve
      setOptions({ ...opts })
    })
  }, [])

  const close = (result) => {
    if (resolver.current) resolver.current(result)
    resolver.current = null
    setOptions((o) => (o ? { ...o, open: false } : o))
  }

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <ConfirmDialog
        {...(options || {})}
        open={Boolean(options) && options.open !== false}
        onConfirm={() => close(true)}
        onCancel={() => close(false)}
      />
    </ConfirmContext.Provider>
  )
}

/**
 * Promise-based confirmation.
 * @example
 * const confirm = useConfirm()
 * if (await confirm({ title: t('gyms.deleteTitle'), description: name, destructive: true, consequence: t('gyms.deleteConsequence') })) remove()
 * @returns {(opts?: {title?: string, description?: React.ReactNode, consequence?: React.ReactNode, destructive?: boolean, confirmText?: string, cancelText?: string, typeToConfirm?: string}) => Promise<boolean>}
 */
export function useConfirm() {
  const ctx = useContext(ConfirmContext)
  if (!ctx) throw new Error('useConfirm must be used inside <ConfirmProvider>')
  return ctx
}
