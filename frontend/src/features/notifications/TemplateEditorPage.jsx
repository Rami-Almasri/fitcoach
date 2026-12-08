import { useEffect, useMemo, useRef, useState } from 'react'
import { Alert, Box, Button, Chip, FormControlLabel, Grid2 as Grid, Skeleton, Stack, Switch, Tab, Tabs, TextField, Typography } from '@mui/material'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../app/ToastProvider'
import { PageHeader, SectionCard } from '../../components'
import ErrorState from '../../components/feedback/ErrorState'
import useDebounce from '../../hooks/useDebounce'
import { templatesApi } from './api'
import NotificationItem from './NotificationItem'

const LOCALES = ['en', 'ar']
const BASE = '/admin/notification-templates'

export default function TemplateEditorPage() {
  const { t } = useTranslation()
  const { id } = useParams()
  const [params] = useSearchParams()
  const creating = id === 'new'
  const navigate = useNavigate()
  const toast = useToast()
  const qc = useQueryClient()
  const [locale, setLocale] = useState('en')
  const [form, setForm] = useState(null)
  const [errors, setErrors] = useState({})
  const [focus, setFocus] = useState('body')
  const refs = { title: useRef(null), body: useRef(null) }

  const events = useQuery({ queryKey: ['admin', 'notification-events'], queryFn: () => templatesApi.events() })
  const tpl = useQuery({ queryKey: ['admin', 'notification-template', id], queryFn: () => templatesApi.get(id), enabled: !creating })
  const eventKey = creating ? params.get('event') : tpl.data?.event
  const channel = creating ? params.get('channel') : tpl.data?.channel
  const eventDef = (events.data || []).find((e) => e.event === eventKey)
  const editable = creating ? true : Boolean(tpl.data?.editable)

  useEffect(() => {
    if (creating && !form) setForm({ title: { en: '', ar: '' }, body: { en: '', ar: '' }, action_url: '', is_active: true })
    if (tpl.data && !form) setForm({ title: { en: '', ar: '', ...tpl.data.translations.title }, body: { en: '', ar: '', ...tpl.data.translations.body }, action_url: tpl.data.action_url || '', is_active: tpl.data.is_active })
  }, [creating, tpl.data, form])

  const setText = (field, value) => { setForm((f) => ({ ...f, [field]: { ...f[field], [locale]: value } })); setErrors({}) }

  const insertVar = (v) => {
    const el = refs[focus].current
    const token = `{{${v}}}`
    const cur = form[focus][locale] || ''
    const s = el?.selectionStart ?? cur.length
    const e = el?.selectionEnd ?? cur.length
    setText(focus, cur.slice(0, s) + token + cur.slice(e))
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(s + token.length, s + token.length) })
  }

  // Live preview (debounced) — also surfaces placeholder validation errors early.
  const draftKey = useDebounce(form && eventKey ? JSON.stringify({ event: eventKey, title: form.title[locale], body: form.body[locale], action_url: form.action_url || undefined, locale }) : null, 450)
  const draft = useMemo(() => (draftKey ? JSON.parse(draftKey) : null), [draftKey])
  const preview = useQuery({
    queryKey: ['admin', 'notification-preview', draft],
    queryFn: () => templatesApi.preview(draft),
    enabled: Boolean(draft && (draft.title || draft.body)),
    retry: false,
    placeholderData: (p) => p,
  })

  const save = useMutation({
    mutationFn: () => {
      const payload = { title: form.title, body: form.body, action_url: form.action_url || null, is_active: form.is_active }
      return creating ? templatesApi.create({ ...payload, event: eventKey, channel }) : templatesApi.update(id, payload)
    },
    onSuccess: () => { toast.success(t('notifications.tpl.saved')); qc.invalidateQueries({ queryKey: ['admin', 'notification-templates'] }); navigate(BASE) },
    onError: (e) => { setErrors(e?.errors || {}); toast.error(e) },
  })

  const title = creating ? t('notifications.tpl.newTitle') : t('notifications.tpl.editTitle')
  if (!creating && tpl.isError) return <><PageHeader title={title} /><ErrorState error={tpl.error} onRetry={tpl.refetch} /></>
  if (!form || events.isLoading || (!creating && tpl.isLoading)) return <><PageHeader title={title} /><Skeleton variant="rounded" height={360} /></>
  if (creating && !eventKey) return <><PageHeader title={title} /><ErrorState title={t('notifications.tpl.noEvent')} description={t('notifications.tpl.noEventText')} /></>

  const fieldError = (f) => errors[f]?.[0] || errors[`${f}.${locale}`]?.[0]
  const previewError = preview.error?.errors?.title?.[0] || preview.error?.errors?.body?.[0] || preview.error?.errors?.action_url?.[0]
  const pv = preview.data

  return (
    <>
      <PageHeader
        title={title} subtitle={eventDef ? `${eventDef.description} · ${t(`notifications.channel.${channel}`, { defaultValue: channel })}` : eventKey}
        actions={<Stack direction="row" spacing={1}><Button color="inherit" onClick={() => navigate(BASE)}>{t('common.cancel')}</Button>{editable && <Button variant="contained" disabled={save.isPending} onClick={() => save.mutate()}>{t('common.save')}</Button>}</Stack>}
      />
      {!editable && <Alert severity="info" sx={{ mb: 2 }}>{t('notifications.tpl.readOnly')}</Alert>}
      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <SectionCard>
            <Tabs value={locale} onChange={(_, v) => setLocale(v)} sx={{ mb: 2 }}>
              {LOCALES.map((l) => <Tab key={l} value={l} label={t(`language.${l}`, { defaultValue: l.toUpperCase() })} />)}
            </Tabs>
            <Stack spacing={2}>
              <TextField
                label={t('notifications.tpl.titleField')} value={form.title[locale]} onChange={(e) => setText('title', e.target.value)} onFocus={() => setFocus('title')} inputRef={refs.title} disabled={!editable}
                error={Boolean(fieldError('title'))} helperText={fieldError('title')} dir={locale === 'ar' ? 'rtl' : 'ltr'} slotProps={{ htmlInput: { maxLength: 200 } }}
              />
              <TextField
                label={t('notifications.tpl.bodyField')} value={form.body[locale]} onChange={(e) => setText('body', e.target.value)} onFocus={() => setFocus('body')} inputRef={refs.body} disabled={!editable}
                multiline minRows={5} error={Boolean(fieldError('body'))} helperText={fieldError('body')} dir={locale === 'ar' ? 'rtl' : 'ltr'}
              />
              {editable && eventDef && (
                <Box>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>{t('notifications.tpl.variables', { target: t(`notifications.tpl.${focus}Field`) })}</Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mt: 0.75 }}>
                    {eventDef.variables.map((v) => <Chip key={v} size="small" variant="outlined" clickable label={`{{${v}}}`} onClick={() => insertVar(v)} sx={{ fontFamily: 'monospace' }} />)}
                  </Box>
                </Box>
              )}
              <TextField label={t('notifications.tpl.actionUrl')} value={form.action_url} onChange={(e) => { setForm({ ...form, action_url: e.target.value }); setErrors({}) }} disabled={!editable} error={Boolean(errors.action_url)} helperText={errors.action_url?.[0] || t('notifications.tpl.actionUrlHelp')} placeholder="/player/progress" />
              <Stack direction="row" spacing={2} alignItems="center">
                <Chip label={t(`notifications.channel.${channel}`, { defaultValue: channel })} />
                <FormControlLabel control={<Switch checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} disabled={!editable} />} label={t('notifications.tpl.active')} />
              </Stack>
            </Stack>
          </SectionCard>
        </Grid>
        <Grid size={{ xs: 12, lg: 5 }}>
          <Box sx={{ position: { lg: 'sticky' }, top: { lg: 88 } }}>
            <SectionCard title={t('notifications.tpl.preview')} subtitle={t('notifications.tpl.previewHint')} variant="sunken">
              {previewError ? <Alert severity="error">{previewError}</Alert> : pv ? (
                <Box dir={locale === 'ar' ? 'rtl' : 'ltr'} sx={{ bgcolor: 'background.paper', borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
                  <NotificationItem item={{ id: 'preview', event: eventKey, title: pv.title, body: pv.body, created_at: new Date().toISOString(), read_at: null }} onOpen={() => {}} />
                  {pv.action_url && <Typography variant="caption" color="text.secondary" sx={{ display: 'block', px: 2, pb: 1.5 }}>→ {pv.action_url}</Typography>}
                </Box>
              ) : <Typography variant="body2" color="text.secondary">{t('notifications.tpl.previewEmpty')}</Typography>}
              {pv?.sample_variables && (
                <Box sx={{ mt: 2 }}>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>{t('notifications.tpl.sampleData')}</Typography>
                  <Box sx={{ mt: 0.5, fontFamily: 'monospace', fontSize: 12, color: 'text.secondary' }}>
                    {Object.entries(pv.sample_variables).map(([k, v]) => <div key={k}>{k}: {String(v)}</div>)}
                  </Box>
                </Box>
              )}
            </SectionCard>
          </Box>
        </Grid>
      </Grid>
    </>
  )
}
