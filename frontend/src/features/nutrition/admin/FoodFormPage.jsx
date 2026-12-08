import { useEffect } from 'react'
import { Grid2 as Grid, Skeleton } from '@mui/material'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../../app/ToastProvider'
import { PageHeader } from '../../../components'
import ErrorState from '../../../components/feedback/ErrorState'
import { FormActions, FormNumberField, FormSection, FormSelect, FormSwitch, FormTextField, FormTranslatableField, useServerErrors, useUnsavedChangesGuard } from '../../../components/form'
import { adminFoodsApi } from '../api'
import { useFoodCategories, useServingUnits } from '../shared/FoodSearch'

const NUTRIENTS = [['calories', 'nutrition.kcal'], ['protein_g', 'nutrition.macro.protein'], ['carbs_g', 'nutrition.macro.carbs'], ['fat_g', 'nutrition.macro.fat']]
const EXTRA = [['fiber_g', 'nutrition.admin.fiber', 'g'], ['sugar_g', 'nutrition.admin.sugar', 'g'], ['sodium_mg', 'nutrition.admin.sodium', 'mg']]
const blank = { name: { en: '', ar: '' }, brand: '', category_id: '', serving_size: 100, serving_unit_id: '', calories: '', protein_g: '', carbs_g: '', fat_g: '', fiber_g: '', sugar_g: '', sodium_mg: '', barcode: '', is_active: true }

export default function FoodFormPage() {
  const { t } = useTranslation()
  const { id } = useParams()
  const editing = Boolean(id)
  const navigate = useNavigate()
  const toast = useToast()
  const qc = useQueryClient()
  const cats = useFoodCategories().data?.data || []
  const units = useServingUnits().data?.data || []
  const { control, handleSubmit, reset, setError, formState } = useForm({ defaultValues: blank })
  const onServerError = useServerErrors(setError)
  const q = useQuery({ queryKey: ['admin', 'food', id], queryFn: () => adminFoodsApi.get(id), enabled: editing })
  useEffect(() => {
    if (!q.data) return
    const f = q.data
    reset({ ...blank, ...Object.fromEntries(Object.keys(blank).map((k) => [k, f[k] ?? blank[k]])), name: { en: '', ar: '', ...(f.translations?.name || { en: f.name }) }, category_id: f.category_id ?? '', serving_unit_id: f.serving_unit_id ?? '' })
  }, [q.data, reset])
  const m = useMutation({
    mutationFn: (v) => {
      const num = (x) => (x === '' || x === null ? null : Number(x))
      const body = { ...v, category_id: v.category_id || null, serving_unit_id: Number(v.serving_unit_id), serving_size: Number(v.serving_size), calories: num(v.calories), protein_g: num(v.protein_g), carbs_g: num(v.carbs_g), fat_g: num(v.fat_g), fiber_g: num(v.fiber_g), sugar_g: num(v.sugar_g), sodium_mg: num(v.sodium_mg), barcode: v.barcode || null, brand: v.brand || null }
      return editing ? adminFoodsApi.update(id, body) : adminFoodsApi.create(body)
    },
    onError: onServerError,
    onSuccess: () => { toast.success(t('nutrition.admin.foodSaved')); qc.invalidateQueries({ queryKey: ['admin', 'foods'] }); navigate('/admin/foods') },
  })
  useUnsavedChangesGuard(formState.isDirty && !m.isSuccess)
  const title = editing ? t('nutrition.admin.editFood') : t('nutrition.admin.newFood')
  if (editing && q.isError) return <><PageHeader title={title} /><ErrorState error={q.error} onRetry={q.refetch} /></>
  if (editing && q.isLoading) return <><PageHeader title={title} /><Skeleton variant="rounded" height={360} /></>
  return (
    <>
      <PageHeader title={title} />
      <form onSubmit={handleSubmit((v) => m.mutate(v))} noValidate>
        <FormSection title={t('nutrition.admin.basics')}>
          <FormTranslatableField name="name" control={control} label={t('nutrition.admin.name')} requiredLocales={['en']} />
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6 }}><FormTextField name="brand" control={control} label={t('nutrition.admin.brand')} /></Grid>
            <Grid size={{ xs: 12, sm: 6 }}><FormSelect name="category_id" control={control} label={t('nutrition.admin.category')} allowEmpty options={cats.map((c) => ({ value: c.id, label: c.name }))} /></Grid>
            <Grid size={{ xs: 12, sm: 6 }}><FormNumberField name="serving_size" control={control} label={t('nutrition.admin.servingSize')} min={0} step={0.1} required /></Grid>
            <Grid size={{ xs: 12, sm: 6 }}><FormSelect name="serving_unit_id" control={control} label={t('nutrition.unit')} required options={units.map((u) => ({ value: u.id, label: u.name }))} /></Grid>
          </Grid>
        </FormSection>
        <FormSection title={t('nutrition.admin.nutrition')} description={t('nutrition.admin.perServing')}>
          <Grid container spacing={2}>
            {NUTRIENTS.map(([k, l]) => <Grid key={k} size={{ xs: 6, sm: 3 }}><FormNumberField name={k} control={control} label={t(l)} unit={k === 'calories' ? t('nutrition.kcal') : 'g'} min={0} step={0.1} required /></Grid>)}
            {EXTRA.map(([k, l, u]) => <Grid key={k} size={{ xs: 6, sm: 4 }}><FormNumberField name={k} control={control} label={t(l)} unit={u} min={0} step={0.1} /></Grid>)}
          </Grid>
        </FormSection>
        <FormSection title={t('nutrition.admin.other')}>
          <FormTextField name="barcode" control={control} label={t('nutrition.admin.barcode')} />
          <FormSwitch name="is_active" control={control} label={t('nutrition.admin.active')} />
        </FormSection>
        <FormActions loading={m.isPending} onCancel={() => navigate('/admin/foods')} />
      </form>
    </>
  )
}
