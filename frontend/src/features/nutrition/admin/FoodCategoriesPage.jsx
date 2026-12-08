import { useTranslation } from 'react-i18next'
import { adminCategoriesApi } from '../api'
import LookupCrudPage from './LookupCrudPage'

const toName = (row) => ({ en: '', ar: '', ...(row?.translations?.name || (row ? { en: row.name } : {})) })

export default function FoodCategoriesPage() {
  const { t } = useTranslation()
  const config = {
    api: adminCategoriesApi, queryKey: ['admin', 'food-categories'],
    title: t('nutrition.admin.categoriesTitle'), subtitle: t('nutrition.admin.categoriesSubtitle'),
    newTitle: t('nutrition.admin.newCategory'), editTitle: t('nutrition.admin.editCategory'),
    emptyTitle: t('nutrition.admin.noCategories'), emptyText: t('nutrition.admin.noCategoriesText'),
    fields: [{ name: 'slug', label: 'nutrition.admin.slug', required: true }, { name: 'color', label: 'nutrition.admin.color', type: 'color' }, { name: 'icon', label: 'nutrition.admin.icon' }, { name: 'sort_order', label: 'nutrition.admin.sortOrder', type: 'number', step: 1 }],
    columns: (tt) => [{ field: 'slug', headerName: tt('nutrition.admin.slug'), hideOnMobile: true, render: (r) => r.slug }, { field: 'foods_count', headerName: tt('nutrition.admin.foodsCount'), render: (r) => r.foods_count ?? '—' }],
    toForm: (r) => ({ name: toName(r), slug: r?.slug || '', color: r?.color || '', icon: r?.icon || '', sort_order: r?.sort_order ?? 0, is_active: r?.is_active ?? true }),
    toPayload: (v) => ({ ...v, color: v.color || null, icon: v.icon || null, sort_order: Number(v.sort_order) || 0 }),
  }
  return <LookupCrudPage config={config} />
}
