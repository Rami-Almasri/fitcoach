import { useEffect, useState } from 'react'
import { Box, Button, Grid2 as Grid, Stack, Tab, Tabs } from '@mui/material'
import { FormProvider, useForm, useWatch } from 'react-hook-form'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded'
import { ErrorState, PageHeader, SectionCard, StatusChip } from '../../components'
import { DetailSkeleton } from '../../components/feedback/LoadingState'
import { FormDatePicker, FormMultiSelect, FormRichText, FormSelect, FormTextField, FormTranslatableField, useServerErrors, useUnsavedChangesGuard } from '../../components/form'
import { useToast } from '../../app/ToastProvider'
import { useAuth } from '../../app/AuthProvider'
import { STATUS_MAP, blogCategoriesApi, blogTagsApi, cleanTr, postsApi, slugify, tr } from './api'
import MediaField from './components/MediaField'
import SeoFields, { seoToForm, seoToPayload } from './components/SeoFields'

const toForm = (p) => ({
  title: tr(p?.translations?.title || (p?.title ? { en: p.title } : null)),
  slug: p?.slug || '',
  excerpt: tr(p?.translations?.excerpt || (p?.excerpt ? { en: p.excerpt } : null)),
  content: tr(p?.translations?.content || (p?.content ? { en: p.content } : null)),
  cover_media_id: p?.cover_media_id || '',
  category_id: p?.category?.id || '',
  tag_ids: (p?.tags || []).map((x) => x.id),
  status: p?.status || 'draft',
  published_at: p?.published_at || null,
  seo: seoToForm(p?.seo),
})

const toPayload = (v) => ({
  title: cleanTr(v.title),
  slug: v.slug,
  excerpt: cleanTr(v.excerpt),
  content: cleanTr(v.content),
  cover_media_id: v.cover_media_id || null,
  category_id: v.category_id || null,
  tag_ids: v.tag_ids || [],
  status: v.status,
  published_at: v.published_at || null,
  seo: seoToPayload(v.seo),
})

/** `/admin/blog/new` and `/admin/blog/:id` — post editor (markdown with preview, cover, taxonomy, scheduling, SEO). */
export default function BlogEditorPage() {
  const { id } = useParams()
  const isNew = !id || id === 'new'
  const q = useQuery({ queryKey: ['admin', 'cms', 'posts', id], queryFn: () => postsApi.get(id), enabled: !isNew })
  if (!isNew && q.isLoading) return <DetailSkeleton />
  if (q.isError) return <ErrorState error={q.error} onRetry={q.refetch} />
  return <BlogEditor key={q.data?.id || 'new'} post={isNew ? null : q.data} />
}

function BlogEditor({ post }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const toast = useToast()
  const qc = useQueryClient()
  const { user } = useAuth()
  const [lang, setLang] = useState(0)
  const methods = useForm({ defaultValues: toForm(post) })
  const { control, handleSubmit, setError, reset, formState, setValue, getFieldState } = methods
  const onServerError = useServerErrors(setError, { toastOnValidation: true })
  const cats = useQuery({ queryKey: ['admin', 'cms', 'blog-categories', 'options'], queryFn: () => blogCategoriesApi.list({ per_page: 100 }) })
  const tags = useQuery({ queryKey: ['admin', 'cms', 'blog-tags', 'options'], queryFn: () => blogTagsApi.list({ per_page: 100 }) })

  const save = useMutation({
    mutationFn: (v) => (post ? postsApi.update(post.id, toPayload(v)) : postsApi.create(toPayload(v))),
    onError: onServerError,
    onSuccess: (saved) => {
      toast.success(post ? t('cms.common.saved') : t('cms.common.created'))
      qc.invalidateQueries({ queryKey: ['admin', 'cms', 'posts'] })
      qc.invalidateQueries({ queryKey: ['site'] })
      if (!post) navigate(`/admin/blog/${saved.id}`, { replace: true })
      else reset(toForm(saved))
    },
  })
  useUnsavedChangesGuard(formState.isDirty && !save.isPending)

  const title = useWatch({ control, name: 'title' })
  const status = useWatch({ control, name: 'status' })
  useEffect(() => {
    if (!post && !getFieldState('slug').isTouched) setValue('slug', slugify(title?.en || ''), { shouldDirty: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title?.en])

  const live = post && (post.effective_status || post.status) === 'published'
  return (
    <FormProvider {...methods}>
      <PageHeader
        title={post ? title?.en || post.title : t('cms.blog.new')}
        subtitle={post ? <Box component="span" dir="ltr">/blog/{post.slug}</Box> : t('cms.blog.subtitle')}
        actions={
          <Stack direction="row" spacing={1}>
            {live && (
              <Button color="inherit" startIcon={<OpenInNewRoundedIcon />} component="a" href={`/blog/${post.slug}${user?.gym?.slug ? `?gym=${user.gym.slug}` : ''}`} target="_blank" rel="noopener">
                {t('cms.common.viewLive')}
              </Button>
            )}
            <Button variant="contained" type="submit" form="post-form" disabled={save.isPending}>
              {save.isPending ? t('common.saving') : t('common.save')}
            </Button>
          </Stack>
        }
      >
        <Box sx={{ mt: 1 }}>
          <StatusChip status={post?.effective_status || status} map={STATUS_MAP} />
        </Box>
      </PageHeader>
      <Box component="form" id="post-form" noValidate onSubmit={handleSubmit((v) => save.mutate(v))}>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, lg: 8 }}>
            <Stack spacing={3}>
              <SectionCard>
                <Stack spacing={2.5}>
                  <FormTranslatableField name="title" control={control} label={t('cms.common.title')} inputProps={{ maxLength: 200 }} />
                  <FormTranslatableField name="excerpt" control={control} label={t('cms.blog.excerpt')} requiredLocales={[]} multiline rows={2} inputProps={{ maxLength: 500 }} />
                  <Box>
                    <Tabs value={lang} onChange={(_, v) => setLang(v)} sx={{ mb: 1, minHeight: 36, '& .MuiTab-root': { minHeight: 36 } }} aria-label={t('form.translations')}>
                      <Tab label={`${t('cms.blog.content')} · EN`} />
                      <Tab label={`${t('cms.blog.content')} · AR`} />
                    </Tabs>
                    <Box hidden={lang !== 0}>
                      <FormRichText name="content.en" control={control} rows={20} dir="ltr" />
                    </Box>
                    <Box hidden={lang !== 1}>
                      <FormRichText name="content.ar" control={control} rows={20} dir="rtl" />
                    </Box>
                  </Box>
                </Stack>
              </SectionCard>
              <SectionCard title={t('cms.common.seo')}>
                <SeoFields />
              </SectionCard>
            </Stack>
          </Grid>
          <Grid size={{ xs: 12, lg: 4 }}>
            <Stack spacing={3} sx={{ position: { lg: 'sticky' }, top: { lg: 88 } }}>
              <SectionCard title={t('cms.common.details')}>
                <Stack spacing={2}>
                  <FormSelect name="status" control={control} label={t('cms.common.status')} options={['draft', 'scheduled', 'published', 'archived'].map((v) => ({ value: v, label: t(`cms.statuses.${v}`) }))} />
                  <FormDatePicker name="published_at" control={control} label={t('cms.blog.schedule')} withTime helperText={t('cms.blog.scheduleHelp')} />
                  <FormTextField name="slug" control={control} label={t('cms.common.slug')} required helperText={t('cms.common.slugHelp')} inputProps={{ dir: 'ltr', maxLength: 160 }} rules={{ pattern: { value: /^[a-z0-9-]+$/, message: t('cms.common.slugHelp') } }} />
                  <FormSelect name="category_id" control={control} label={t('cms.common.category')} allowEmpty emptyLabel={t('cms.common.none')} options={(cats.data?.data || []).map((c) => ({ value: c.id, label: c.name }))} />
                  <FormMultiSelect name="tag_ids" control={control} label={t('cms.blog.tags')} options={(tags.data?.data || []).map((c) => ({ value: c.id, label: c.name }))} />
                </Stack>
              </SectionCard>
              <SectionCard title={t('cms.blog.cover')}>
                <MediaField name="cover_media_id" control={control} previewUrl={post?.cover_url} />
              </SectionCard>
            </Stack>
          </Grid>
        </Grid>
      </Box>
    </FormProvider>
  )
}
