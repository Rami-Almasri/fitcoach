import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useCan } from '../../../app/AuthProvider'
import { useConfirm } from '../../../app/ConfirmProvider'
import { useToast } from '../../../app/ToastProvider'
import { invoicesApi, openInvoicePrint } from '../api'

export const INV_QK = ['admin', 'billing', 'invoices']

/**
 * Invoice lifecycle actions with confirmations (consequence text) and toasts.
 * `available(inv)` lists what the current user may do with the invoice right now.
 */
export default function useInvoiceActions({ onChanged, onDeleted } = {}) {
  const { t } = useTranslation()
  const confirm = useConfirm()
  const toast = useToast()
  const qc = useQueryClient()
  const canManage = useCan('invoices.manage')
  const canRecord = useCan('payments.record')
  const changed = (inv) => {
    qc.invalidateQueries({ queryKey: INV_QK })
    qc.invalidateQueries({ queryKey: ['admin', 'billing', 'memberships'] })
    onChanged?.(inv)
  }

  const run = async (fn, okMsg) => {
    try {
      const res = await fn()
      toast.success(okMsg)
      changed(res)
      return res
    } catch (e) {
      toast.error(e)
      return null
    }
  }

  const label = (inv) => inv.number || t('billing.invoices.draftNumber')

  return {
    available(inv) {
      const tr = new Set(inv.allowed_transitions || [])
      return {
        edit: canManage && inv.status === 'draft',
        finalize: canManage && inv.status === 'draft' && tr.has('open'),
        record: canRecord && tr.has('paid') && inv.balance > 0,
        void: canManage && tr.has('void') && !(inv.amount_paid > 0),
        uncollectible: canManage && tr.has('uncollectible'),
        remove: canManage && inv.status === 'draft',
        print: inv.status !== 'draft',
      }
    },
    async finalize(inv) {
      if (!(await confirm({ title: t('billing.invoices.finalizeTitle'), description: t('billing.invoices.finalizeText'), confirmText: t('billing.invoices.finalize') }))) return null
      return run(() => invoicesApi.transition(inv.id, 'finalize'), t('billing.invoices.finalized'))
    },
    async void(inv) {
      if (!(await confirm({ title: t('billing.invoices.voidTitle'), description: label(inv), consequence: t('billing.invoices.voidConsequence'), destructive: true, confirmText: t('billing.invoices.void') }))) return null
      return run(() => invoicesApi.transition(inv.id, 'void'), t('billing.invoices.voided'))
    },
    async uncollectible(inv) {
      if (!(await confirm({ title: t('billing.invoices.uncollectibleTitle'), description: t('billing.invoices.uncollectibleText'), destructive: true, confirmText: t('billing.invoices.uncollectible') }))) return null
      return run(() => invoicesApi.transition(inv.id, 'uncollectible'), t('billing.invoices.markedUncollectible'))
    },
    async remove(inv) {
      if (!(await confirm({ title: t('billing.invoices.deleteTitle'), description: label(inv), consequence: t('billing.invoices.deleteConsequence'), destructive: true }))) return false
      try {
        await invoicesApi.remove(inv.id)
        toast.success(t('billing.invoices.deleted'))
        qc.invalidateQueries({ queryKey: INV_QK })
        onDeleted?.(inv)
        return true
      } catch (e) {
        toast.error(e)
        return false
      }
    },
    async print(inv) {
      try {
        await openInvoicePrint(inv.id, 'admin')
      } catch (e) {
        toast.error(e)
      }
    },
  }
}
