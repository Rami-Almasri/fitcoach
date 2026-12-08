import { useState } from 'react'
import { Box, Button, Chip, Dialog, DialogContent, DialogTitle, IconButton, Stack, Tab, Tabs, TextField, Tooltip, Typography } from '@mui/material'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import CheckRoundedIcon from '@mui/icons-material/CheckRounded'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import { useConfirm } from '../../../app/ConfirmProvider'
import { useToast } from '../../../app/ToastProvider'
import { blogCategoriesApi, blogTagsApi, slugify } from '../api'

/**
 * Inline manager for a taxonomy (FAQ categories, blog categories, blog tags): add, rename (EN/AR), delete.
 * @param {{ api: object, queryKey: unknown[], addLabel: string }} props
 */
export function TaxonomyManager({ api, queryKey, addLabel }) {
  const { t } = useTranslation()
  const toast = useToast()
  const confirm = useConfirm()
  const qc = useQueryClient()
  const list = useQuery({ queryKey, queryFn: () => api.list({ per_page: 100 }) })
  const [draft, setDraft] = useState({ en: '', ar: '' })
  const [editing, setEditing] = useState(null)
  const refresh = () => qc.invalidateQueries({ queryKey: queryKey.slice(0, 3) })
  const onError = (e) => toast.error(e)
  const create = useMutation({
    mutationFn: () => api.create({ name: Object.fromEntries(Object.entries(draft).filter(([, v]) => v.trim())), slug: slugify(draft.en) || `item-${Date.now()}` }),
    onSuccess: () => {
      setDraft({ en: '', ar: '' })
      toast.success(t('cms.common.created'))
      refresh()
    },
    onError,
  })
  const update = useMutation({
    mutationFn: ({ id, name }) => api.update(id, { name: Object.fromEntries(Object.entries(name).filter(([, v]) => v?.trim())) }),
    onSuccess: () => {
      setEditing(null)
      toast.success(t('cms.common.saved'))
      refresh()
    },
    onError,
  })
  const remove = useMutation({ mutationFn: (id) => api.remove(id), onSuccess: () => { toast.success(t('cms.common.deleted')); refresh() }, onError })
  const rows = list.data?.data || []

  return (
    <Stack spacing={2}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} component="form" onSubmit={(e) => { e.preventDefault(); if (draft.en.trim()) create.mutate() }}>
        <TextField size="small" label="EN" value={draft.en} onChange={(e) => setDraft((d) => ({ ...d, en: e.target.value }))} inputProps={{ maxLength: 120, dir: 'ltr' }} sx={{ flex: 1 }} />
        <TextField size="small" label="AR" value={draft.ar} onChange={(e) => setDraft((d) => ({ ...d, ar: e.target.value }))} inputProps={{ maxLength: 120, dir: 'rtl' }} sx={{ flex: 1 }} />
        <Button type="submit" variant="contained" startIcon={<AddRoundedIcon />} disabled={!draft.en.trim() || create.isPending}>
          {addLabel}
        </Button>
      </Stack>
      <Stack spacing={0.75}>
        {rows.map((r) => (
          <Stack key={r.id} direction="row" spacing={1} alignItems="center" sx={{ p: 1.25, borderRadius: 2, border: 1, borderColor: 'divider' }}>
            {editing?.id === r.id ? (
              <>
                <TextField size="small" value={editing.name.en} onChange={(e) => setEditing((s) => ({ ...s, name: { ...s.name, en: e.target.value } }))} inputProps={{ 'aria-label': 'EN', dir: 'ltr' }} sx={{ flex: 1 }} />
                <TextField size="small" value={editing.name.ar} onChange={(e) => setEditing((s) => ({ ...s, name: { ...s.name, ar: e.target.value } }))} inputProps={{ 'aria-label': 'AR', dir: 'rtl' }} sx={{ flex: 1 }} />
                <IconButton size="small" color="primary" onClick={() => update.mutate(editing)} aria-label={t('common.save')}>
                  <CheckRoundedIcon fontSize="small" />
                </IconButton>
              </>
            ) : (
              <>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {r.name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" dir="ltr">
                    {r.slug}
                  </Typography>
                </Box>
                {r.items_count != null && <Chip size="small" label={r.items_count} />}
                <Tooltip title={t('common.edit')}>
                  <IconButton size="small" onClick={() => setEditing({ id: r.id, name: { en: r.translations?.name?.en || r.name || '', ar: r.translations?.name?.ar || '' } })} aria-label={t('common.edit')}>
                    <EditRoundedIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </>
            )}
            <Tooltip title={t('common.delete')}>
              <IconButton size="small" color="error" aria-label={t('common.delete')} onClick={async () => (await confirm({ title: t('common.delete'), description: r.name, destructive: true })) && remove.mutate(r.id)}>
                <DeleteOutlineRoundedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>
        ))}
      </Stack>
    </Stack>
  )
}

/** Blog categories & tags dialog. */
export default function TaxonomyDialog({ open, onClose }) {
  const { t } = useTranslation()
  const [tab, setTab] = useState(0)
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        {t('cms.blog.manageTaxonomies')}
        <IconButton onClick={onClose} aria-label={t('common.close')}>
          <CloseRoundedIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
          <Tab label={t('cms.blog.categories')} />
          <Tab label={t('cms.blog.tags')} />
        </Tabs>
        {tab === 0 ? (
          <TaxonomyManager api={blogCategoriesApi} queryKey={['admin', 'cms', 'blog-categories', 'manage']} addLabel={t('cms.blog.newCategory')} />
        ) : (
          <TaxonomyManager api={blogTagsApi} queryKey={['admin', 'cms', 'blog-tags', 'manage']} addLabel={t('cms.blog.newTag')} />
        )}
      </DialogContent>
    </Dialog>
  )
}
