import { useState } from 'react'
import { Alert, Box, Button, IconButton, Skeleton, Stack, Tooltip, Typography, alpha, useTheme } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { EmptyState, ErrorState, SectionCard } from '../../../components'
import { FormColorPicker, FormNumberField, FormTranslatableField } from '../../../components/form'
import { useConfirm } from '../../../app/ConfirmProvider'
import { useToast } from '../../../app/ToastProvider'
import useFormat from '../../../hooks/useFormat'
import { levelsApi } from '../api'
import IconPicker from '../components/IconPicker'
import { LevelMedal, ScopeChip } from '../components/Medals'
import { cleanTranslatable, translationsOf } from '../lib/meta'
import CrudDialog, { useLibraryRefresh, useLibraryRemove } from './CrudDialog'

const QK = ['admin', 'gamification', 'levels']

/** Levels admin tab: ordered XP ladder with inline edit/delete. */
export default function LevelsTab() {
  const { t } = useTranslation()
  const theme = useTheme()
  const confirm = useConfirm()
  const toast = useToast()
  const { formatNumber } = useFormat()
  const refresh = useLibraryRefresh()
  const remove = useLibraryRemove({ api: levelsApi, queryKey: QK })
  const [dialog, setDialog] = useState(null)
  const q = useQuery({ queryKey: QK, queryFn: () => levelsApi.list({ per_page: 100, sort: 'min_xp' }) })
  const rows = q.data?.data || []
  const maxXp = Math.max(1, ...rows.map((r) => r.min_xp || 0))
  const hasGymLevels = rows.some((r) => r.editable !== false && !r.is_global)
  const nextNumber = rows.length ? Math.max(...rows.map((r) => r.number || 0)) + 1 : 1

  const onDelete = async (r) => {
    if (await confirm({ destructive: true, description: r.name, consequence: t('gamification.levels.deleteConsequence') })) {
      try {
        await remove(r)
      } catch (e) {
        toast.error(e)
      }
    }
  }

  return (
    <SectionCard
      title={t('gamification.hub.tabs.levels')}
      icon={<TrendingUpRoundedIcon />}
      action={<Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setDialog({})}>{t('gamification.levels.new')}</Button>}
    >
      {!hasGymLevels && rows.length > 0 && <Alert severity="info" variant="outlined" sx={{ mb: 2 }}>{t('gamification.levels.note')}</Alert>}
      {q.isLoading ? (
        <Stack spacing={1}>{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} variant="rounded" height={64} />)}</Stack>
      ) : q.isError ? (
        <ErrorState compact error={q.error} onRetry={() => q.refetch()} />
      ) : !rows.length ? (
        <EmptyState compact icon={<TrendingUpRoundedIcon />} title={t('gamification.levels.empty')} description={t('gamification.levels.emptyText')} action={{ label: t('gamification.levels.new'), onClick: () => setDialog({}) }} />
      ) : (
        <Stack component="ol" spacing={1} sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {rows.map((r, i) => {
            const next = rows[i + 1]
            const c = r.color || theme.fc.brand.primary
            return (
              <Stack component="li" key={r.id} direction="row" spacing={2} alignItems="center" sx={{ p: 1.25, borderRadius: 3, border: `1px solid ${theme.fc.border}`, '&:hover': { borderColor: alpha(c, 0.5) } }}>
                <LevelMedal level={r} size={46} />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Typography variant="body2" sx={{ fontWeight: 800 }} noWrap>{r.name}</Typography>
                    <ScopeChip row={r} t={t} />
                  </Stack>
                  <Typography variant="caption" color="text.secondary" className="fc-num">
                    {next ? t('gamification.levels.range', { from: formatNumber(r.min_xp), to: formatNumber(next.min_xp - 1) }) : t('gamification.levels.rangeOpen', { from: formatNumber(r.min_xp) })}
                  </Typography>
                  <Box sx={{ mt: 0.75, height: 5, borderRadius: 3, bgcolor: alpha(theme.palette.text.primary, 0.06), overflow: 'hidden' }} aria-hidden>
                    <Box sx={{ width: `${Math.max(3, ((r.min_xp || 0) / maxXp) * 100)}%`, height: '100%', bgcolor: c, borderRadius: 3 }} />
                  </Box>
                </Box>
                <Stack direction="row" spacing={0.25}>
                  <Tooltip title={r.editable === false ? t('gamification.platformHint') : t('common.edit')}>
                    <span><IconButton size="small" onClick={() => setDialog(r)} disabled={r.editable === false} aria-label={t('common.edit')}><EditRoundedIcon fontSize="small" /></IconButton></span>
                  </Tooltip>
                  <Tooltip title={r.editable === false ? t('gamification.platformHint') : t('common.delete')}>
                    <span><IconButton size="small" color="error" onClick={() => onDelete(r)} disabled={r.editable === false} aria-label={t('common.delete')}><DeleteOutlineRoundedIcon fontSize="small" /></IconButton></span>
                  </Tooltip>
                </Stack>
              </Stack>
            )
          })}
        </Stack>
      )}
      <CrudDialog
        open={Boolean(dialog)}
        row={dialog?.id ? dialog : null}
        title={dialog?.id ? t('gamification.levels.edit') : t('gamification.levels.new')}
        api={levelsApi}
        toDefaults={(row) => ({ number: row?.number ?? nextNumber, name: translationsOf(row, 'name'), min_xp: row?.min_xp ?? 0, icon: row?.icon || 'military_tech', color: row?.color || '' })}
        toPayload={(v) => ({ number: v.number, name: cleanTranslatable(v.name), min_xp: v.min_xp ?? 0, icon: v.icon || null, color: v.color || null })}
        onClose={() => setDialog(null)}
        onSaved={() => (setDialog(null), refresh(QK))}
      >
        {({ control }) => (
          <Stack spacing={2}>
            <Stack direction="row" spacing={2}>
              <FormNumberField name="number" control={control} required min={1} step={1} label={t('gamification.levels.fields.number')} />
              <FormNumberField name="min_xp" control={control} required min={0} step={1} unit={t('gamification.xp')} label={t('gamification.levels.fields.minXp')} />
            </Stack>
            <FormTranslatableField name="name" control={control} label={t('gamification.levels.fields.name')} />
            <FormColorPicker name="color" control={control} label={t('gamification.levels.fields.color')} />
            <IconPicker name="icon" control={control} label={t('gamification.levels.fields.icon')} />
          </Stack>
        )}
      </CrudDialog>
    </SectionCard>
  )
}
