import { useState } from 'react'
import { Box, Button, Stack, Typography, alpha, useTheme } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import MilitaryTechRoundedIcon from '@mui/icons-material/MilitaryTechRounded'
import VisibilityOffRoundedIcon from '@mui/icons-material/VisibilityOffRounded'
import { useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { DataTable, StatusChip } from '../../../components'
import { FormColorPicker, FormNumberField, FormSelect, FormSwitch, FormTextField, FormTranslatableField } from '../../../components/form'
import useFormat from '../../../hooks/useFormat'
import { badgesApi } from '../api'
import IconPicker from '../components/IconPicker'
import { BadgeMedal, ScopeChip } from '../components/Medals'
import { ACTIVE_MAP, BADGE_METRICS, CRITERIA_PERIODS, OPERATORS, TIERS, cleanTranslatable, tierColor, translationsOf } from '../lib/meta'
import CrudDialog, { useLibraryRefresh, useLibraryRemove } from './CrudDialog'

const QK = ['admin', 'gamification', 'badges']

/** Human sentence for badge criteria. */
export function useCriteriaSentence() {
  const { t } = useTranslation()
  const { formatNumber } = useFormat()
  return (c) =>
    c?.metric
      ? t('gamification.badges.criteriaSentence', {
          metric: t(`gamification.metrics.${c.metric}`, { defaultValue: c.metric }).toLowerCase(),
          operator: t(`gamification.operators.${c.operator || 'gte'}`),
          value: formatNumber(c.value ?? 0),
          period: t(`gamification.criteriaPeriods.${c.period || 'all_time'}`),
        })
      : '—'
}

const toDefaults = (row) => ({
  slug: row?.slug || '',
  name: translationsOf(row, 'name'),
  description: translationsOf(row, 'description'),
  icon: row?.icon || 'military_tech',
  color: row?.color || '',
  tier: row?.tier || 'bronze',
  points_reward: row?.points_reward ?? 0,
  is_secret: Boolean(row?.is_secret),
  is_active: row ? Boolean(row.is_active) : true,
  criteria: { metric: row?.criteria?.metric || 'workouts_completed', operator: row?.criteria?.operator || 'gte', value: row?.criteria?.value ?? 1, period: row?.criteria?.period || 'all_time' },
})
const toPayload = (v) => ({
  slug: v.slug.trim(),
  name: cleanTranslatable(v.name),
  description: cleanTranslatable(v.description),
  icon: v.icon || null,
  color: v.color || null,
  tier: v.tier,
  points_reward: v.points_reward ?? 0,
  is_secret: v.is_secret,
  is_active: v.is_active,
  criteria: v.criteria,
})

function Preview() {
  const { t, i18n } = useTranslation()
  const theme = useTheme()
  const sentence = useCriteriaSentence()
  const v = useWatch()
  const name = v.name?.[i18n.language] || v.name?.en || '—'
  return (
    <Box sx={{ p: 2.5, borderRadius: 4, textAlign: 'center', border: `1px solid ${alpha(tierColor(v.tier), 0.35)}`, background: `radial-gradient(100% 80% at 50% 0%, ${alpha(v.color || tierColor(v.tier), 0.18)} 0%, transparent 70%), ${theme.fc.surface.sunken}` }}>
      <Typography variant="eyebrow" color="text.secondary">{t('gamification.badges.preview')}</Typography>
      <Stack alignItems="center" spacing={1} sx={{ mt: 1.5 }}>
        <BadgeMedal badge={{ icon: v.icon, color: v.color, tier: v.tier }} size={96} />
        <Typography variant="h5">{name}</Typography>
        <Typography variant="caption" sx={{ fontWeight: 700, color: tierColor(v.tier) }}>{t(`gamification.tiers.${v.tier}`)}</Typography>
        <Typography variant="body2" color="text.secondary">{sentence(v.criteria)}</Typography>
      </Stack>
    </Box>
  )
}

function BadgeForm({ control }) {
  const { t } = useTranslation()
  const opt = (list, prefix) => list.map((x) => ({ value: x, label: t(`${prefix}.${x}`) }))
  return (
    <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: 'minmax(0,3fr) minmax(0,2fr)' } }}>
      <Stack spacing={2}>
        <FormTranslatableField name="name" control={control} label={t('gamification.badges.fields.name')} />
        <FormTextField name="slug" control={control} required label={t('gamification.badges.fields.slug')} helperText={t('gamification.badges.slugHelp')} rules={{ pattern: { value: /^[a-z0-9_-]+$/i, message: t('gamification.badges.slugHelp') } }} />
        <FormTranslatableField name="description" control={control} label={t('gamification.badges.fields.description')} multiline rows={2} requiredLocales={[]} />
        <Box sx={{ p: 2, borderRadius: 3, border: 1, borderColor: 'divider' }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5 }}>{t('gamification.badges.criteria')}</Typography>
          <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', sm: '2fr 1fr' } }}>
            <FormSelect name="criteria.metric" control={control} required label={t('gamification.badges.fields.metric')} options={opt(BADGE_METRICS, 'gamification.metrics')} />
            <FormSelect name="criteria.operator" control={control} label={t('gamification.badges.fields.operator')} options={opt(OPERATORS, 'gamification.operators')} />
            <FormNumberField name="criteria.value" control={control} required min={0} label={t('gamification.badges.fields.value')} />
            <FormSelect name="criteria.period" control={control} label={t('gamification.badges.fields.period')} options={opt(CRITERIA_PERIODS, 'gamification.criteriaPeriods')} />
          </Box>
        </Box>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <FormSwitch name="is_active" control={control} label={t('gamification.badges.fields.active')} />
          <FormSwitch name="is_secret" control={control} label={t('gamification.badges.fields.secret')} description={t('gamification.badges.secretHelp')} />
        </Stack>
      </Stack>
      <Stack spacing={2}>
        <Preview />
        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>{t('gamification.badges.appearance')}</Typography>
        <Stack direction="row" spacing={2}>
          <FormSelect name="tier" control={control} label={t('gamification.badges.fields.tier')} options={opt(TIERS, 'gamification.tiers')} />
          <FormNumberField name="points_reward" control={control} min={0} step={1} label={t('gamification.badges.fields.pointsReward')} />
        </Stack>
        <FormColorPicker name="color" control={control} label={t('gamification.badges.fields.color')} />
        <IconPicker name="icon" control={control} label={t('gamification.badges.fields.icon')} />
      </Stack>
    </Box>
  )
}

/** Badges admin tab: table + criteria builder dialog. */
export default function BadgesTab() {
  const { t } = useTranslation()
  const { formatNumber } = useFormat()
  const sentence = useCriteriaSentence()
  const remove = useLibraryRemove({ api: badgesApi, queryKey: QK })
  const [dialog, setDialog] = useState(null)
  const qcRefresh = useLibraryRefresh()
  return (
    <>
      <DataTable
        queryKey={QK}
        urlKey="badges"
        fetcher={badgesApi.list}
        defaultSort="sort_order"
        columns={[
          {
            field: 'name',
            headerName: t('gamification.badges.fields.name'),
            primary: true,
            render: (r) => (
              <Stack direction="row" spacing={1.5} alignItems="center">
                <BadgeMedal badge={r} size={40} locked={!r.is_active} />
                <Box sx={{ minWidth: 0 }}>
                  <Stack direction="row" spacing={0.5} alignItems="center">
                    <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>{r.name}</Typography>
                    {r.is_secret && <VisibilityOffRoundedIcon titleAccess={t('gamification.secret')} sx={{ fontSize: 15, color: 'text.secondary' }} />}
                  </Stack>
                  <Typography variant="caption" color="text.secondary" noWrap>{r.slug}</Typography>
                </Box>
              </Stack>
            ),
          },
          { field: 'tier', headerName: t('gamification.badges.fields.tier'), render: (r) => <Typography variant="body2" sx={{ fontWeight: 700, color: tierColor(r.tier) }}>{t(`gamification.tiers.${r.tier}`, { defaultValue: r.tier })}</Typography> },
          { field: 'criteria', headerName: t('gamification.badges.criteria'), hideOnMobile: true, render: (r) => <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 320 }}>{sentence(r.criteria)}</Typography> },
          { field: 'points_reward', headerName: t('gamification.points'), align: 'right', render: (r) => <span className="fc-num">{formatNumber(r.points_reward)}</span> },
          { field: 'awarded_count', headerName: t('gamification.badges.awarded'), align: 'right', hideOnMobile: true, render: (r) => <span className="fc-num">{r.awarded_count != null ? formatNumber(r.awarded_count) : '—'}</span> },
          { field: 'is_active', headerName: t('common.status'), render: (r) => <StatusChip status={r.is_active ? 'active' : 'inactive'} map={ACTIVE_MAP} /> },
          { field: 'scope', headerName: '', hideOnMobile: true, render: (r) => <ScopeChip row={r} t={t} /> },
        ]}
        filters={[
          { key: 'tier', type: 'select', label: t('gamification.badges.fields.tier'), options: TIERS.map((x) => ({ value: x, label: t(`gamification.tiers.${x}`) })) },
          { key: 'is_active', type: 'boolean', label: t('gamification.badges.fields.active') },
          { key: 'is_secret', type: 'boolean', label: t('gamification.badges.fields.secret') },
        ]}
        toolbarActions={<Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setDialog({})}>{t('gamification.badges.new')}</Button>}
        rowActions={(r) => [
          { key: 'edit', label: t('common.edit'), icon: <EditRoundedIcon fontSize="small" />, onClick: () => setDialog(r), hidden: r.editable === false },
          { key: 'delete', label: t('common.delete'), color: 'error', divider: true, icon: <DeleteOutlineRoundedIcon fontSize="small" />, hidden: r.editable === false, confirm: { destructive: true, description: r.name, consequence: t('gamification.badges.deleteConsequence') }, onClick: () => remove(r) },
        ]}
        onRowClick={(r) => r.editable !== false && setDialog(r)}
        emptyState={{ icon: <MilitaryTechRoundedIcon />, title: t('gamification.badges.empty'), description: t('gamification.badges.emptyText'), action: { label: t('gamification.badges.new'), onClick: () => setDialog({}) } }}
      />
      <CrudDialog
        open={Boolean(dialog)}
        row={dialog?.id ? dialog : null}
        title={dialog?.id ? t('gamification.badges.edit') : t('gamification.badges.new')}
        api={badgesApi}
        toDefaults={toDefaults}
        toPayload={toPayload}
        maxWidth="md"
        onClose={() => setDialog(null)}
        onSaved={() => (setDialog(null), qcRefresh(QK))}
      >
        {(form) => <BadgeForm control={form.control} />}
      </CrudDialog>
    </>
  )
}

