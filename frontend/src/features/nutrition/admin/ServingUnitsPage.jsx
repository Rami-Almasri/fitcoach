import { useTranslation } from 'react-i18next'
import { adminUnitsApi } from '../api'
import LookupCrudPage from './LookupCrudPage'

const toName = (row) => ({ en: '', ar: '', ...(row?.translations?.name || (row ? { en: row.name } : {})) })

export default function ServingUnitsPage() {
  const { t } = useTranslation()
  const config = {
    api: adminUnitsApi, queryKey: ['admin', 'serving-units'],
    title: t('nutrition.admin.unitsTitle'), subtitle: t('nutrition.admin.unitsSubtitle'),
    newTitle: t('nutrition.admin.newUnit'), editTitle: t('nutrition.admin.editUnit'),
    emptyTitle: t('nutrition.admin.noUnits'), emptyText: t('nutrition.admin.noUnitsText'),
    fields: [{ name: 'code', label: 'nutrition.admin.code', required: true, help: 'nutrition.admin.codeHelp' }, { name: 'grams_equivalent', label: 'nutrition.admin.gramsEquivalent', type: 'number', step: 0.1 }, { name: 'sort_order', label: 'nutrition.admin.sortOrder', type: 'number', step: 1 }],
    columns: (tt) => [{ field: 'code', headerName: tt('nutrition.admin.code'), render: (r) => r.code }, { field: 'grams_equivalent', headerName: tt('nutrition.admin.gramsEquivalent'), hideOnMobile: true, render: (r) => r.grams_equivalent ?? '—' }],
    toForm: (r) => ({ name: toName(r), code: r?.code || '', grams_equivalent: r?.grams_equivalent ?? '', sort_order: r?.sort_order ?? 0, is_active: r?.is_active ?? true }),
    toPayload: (v) => ({ ...v, grams_equivalent: v.grams_equivalent === '' || v.grams_equivalent === null ? null : Number(v.grams_equivalent), sort_order: Number(v.sort_order) || 0 }),
  }
  return <LookupCrudPage config={config} />
}
