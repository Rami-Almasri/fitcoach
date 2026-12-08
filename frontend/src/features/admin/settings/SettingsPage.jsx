import { useEffect, useMemo, useState } from 'react'
import {
  Box, Button, Card, Chip, Grid2 as Grid, IconButton, InputAdornment, MenuItem, Stack, Switch, Tab, Tabs, TextField, Tooltip, Typography, alpha, useMediaQuery, useTheme,
} from '@mui/material'
import SettingsRoundedIcon from '@mui/icons-material/SettingsRounded'
import LanguageRoundedIcon from '@mui/icons-material/LanguageRounded'
import ShieldRoundedIcon from '@mui/icons-material/ShieldRounded'
import FitnessCenterRoundedIcon from '@mui/icons-material/FitnessCenterRounded'
import FactCheckRoundedIcon from '@mui/icons-material/FactCheckRounded'
import BatteryChargingFullRoundedIcon from '@mui/icons-material/BatteryChargingFullRounded'
import RestaurantRoundedIcon from '@mui/icons-material/RestaurantRounded'
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded'
import PrivacyTipRoundedIcon from '@mui/icons-material/PrivacyTipRounded'
import NotificationsRoundedIcon from '@mui/icons-material/NotificationsRounded'
import MailRoundedIcon from '@mui/icons-material/MailRounded'
import PaymentsRoundedIcon from '@mui/icons-material/PaymentsRounded'
import CardMembershipRoundedIcon from '@mui/icons-material/CardMembershipRounded'
import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded'
import TravelExploreRoundedIcon from '@mui/icons-material/TravelExploreRounded'
import StorefrontRoundedIcon from '@mui/icons-material/StorefrontRounded'
import TuneRoundedIcon from '@mui/icons-material/TuneRounded'
import RestartAltRoundedIcon from '@mui/icons-material/RestartAltRounded'
import LockRoundedIcon from '@mui/icons-material/LockRounded'
import FlagRoundedIcon from '@mui/icons-material/FlagRounded'
import BadgeRoundedIcon from '@mui/icons-material/BadgeRounded'
import DynamicFormRoundedIcon from '@mui/icons-material/DynamicFormRounded'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link as RouterLink, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth, useCan } from '../../../app/AuthProvider'
import { useConfirm } from '../../../app/ConfirmProvider'
import { useToast } from '../../../app/ToastProvider'
import { useUnsavedChangesGuard } from '../../../components/form'
import ErrorState from '../../../components/feedback/ErrorState'
import EmptyState from '../../../components/feedback/EmptyState'
import { DetailSkeleton } from '../../../components/feedback/LoadingState'
import { AdminPageHeader, Badge } from '../shared/ui'
import { humanize } from '../shared/constants'
import { settingsApi } from '../api'

/** Presentational icon per known group; unknown groups get a generic icon. */
const GROUP_ICONS = {
  general: SettingsRoundedIcon, localization: LanguageRoundedIcon, security: ShieldRoundedIcon, workout: FitnessCenterRoundedIcon, compliance: FactCheckRoundedIcon,
  recovery: BatteryChargingFullRoundedIcon, nutrition: RestaurantRoundedIcon, gamification: EmojiEventsRoundedIcon, privacy: PrivacyTipRoundedIcon,
  notifications: NotificationsRoundedIcon, email: MailRoundedIcon, payments: PaymentsRoundedIcon, membership: CardMembershipRoundedIcon, calendar: CalendarMonthRoundedIcon,
  seo: TravelExploreRoundedIcon, marketplace: StorefrontRoundedIcon,
}

const toText = (s, v) => (s.type === 'json' ? (v === null || v === undefined ? '' : JSON.stringify(v, null, 2)) : v ?? '')

function parseValue(s, raw) {
  switch (s.type) {
    case 'boolean': return Boolean(raw)
    case 'integer': return raw === '' || raw === null ? null : Number.parseInt(raw, 10)
    case 'float': return raw === '' || raw === null ? null : Number(raw)
    case 'json': return raw === '' ? null : JSON.parse(raw)
    default: return raw === '' ? null : raw
  }
}

function validate(s, raw, t) {
  if (s.type === 'json' && raw) {
    try {
      JSON.parse(raw)
    } catch (e) {
      return t('admin.settings.invalidJson', { message: e.message })
    }
  }
  if (s.type === 'integer' && raw !== '' && raw !== null && !/^-?\d+$/.test(String(raw))) return t('admin.settings.invalidInteger')
  if (s.type === 'float' && raw !== '' && raw !== null && Number.isNaN(Number(raw))) return t('admin.settings.invalidNumber')
  return null
}

function SettingRow({ s, value, onChange, error, dirty, onReset, resetting }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const label = t(`admin.settings.keys.${s.key.replace(/\./g, '_')}`, { defaultValue: humanize(s.key) })
  const help = t(`admin.settings.help.${s.key.replace(/\./g, '_')}`, { defaultValue: '' })
  const defaultText = s.default === null || s.default === undefined ? '—' : typeof s.default === 'object' ? JSON.stringify(s.default) : String(s.default)
  let control
  if (s.type === 'boolean') {
    control = <Switch checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} inputProps={{ 'aria-label': label }} />
  } else if (s.type === 'select' && Array.isArray(s.options)) {
    control = (
      <TextField select size="small" fullWidth value={value ?? ''} onChange={(e) => onChange(e.target.value)} error={Boolean(error)} helperText={error}>
        {s.options.map((o) => {
          const v = typeof o === 'object' ? o.value : o
          const l = typeof o === 'object' ? o.label : t(`admin.settings.options.${String(v)}`, { defaultValue: humanize(String(v)) })
          return <MenuItem key={v} value={v}>{l}</MenuItem>
        })}
      </TextField>
    )
  } else if (s.type === 'json' || s.type === 'text') {
    control = (
      <TextField
        size="small" fullWidth multiline minRows={s.type === 'json' ? 4 : 3} value={value ?? ''} onChange={(e) => onChange(e.target.value)} error={Boolean(error)} helperText={error || (s.type === 'json' ? t('admin.settings.jsonHint') : undefined)}
        slotProps={{ htmlInput: { dir: 'ltr', style: s.type === 'json' ? { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 12.5 } : undefined, spellCheck: false } }}
      />
    )
  } else {
    const numeric = s.type === 'integer' || s.type === 'float'
    control = (
      <TextField
        size="small" fullWidth value={value ?? ''} onChange={(e) => onChange(e.target.value)} error={Boolean(error)} helperText={error}
        type={s.is_secret ? 'password' : 'text'}
        placeholder={s.is_secret && s.has_value ? t('admin.settings.secretPlaceholder') : undefined}
        slotProps={{ htmlInput: { inputMode: numeric ? (s.type === 'integer' ? 'numeric' : 'decimal') : undefined }, input: s.is_secret ? { startAdornment: <InputAdornment position="start"><LockRoundedIcon sx={{ fontSize: 16 }} /></InputAdornment> } : undefined }}
      />
    )
  }
  return (
    <Grid container spacing={2} sx={{ py: 2, borderTop: `1px solid ${theme.fc.border}`, '&:first-of-type': { borderTop: 0 }, bgcolor: dirty ? alpha(theme.palette.primary.main, 0.03) : 'transparent', mx: -2.5, px: 2.5 }}>
      <Grid size={{ xs: 12, md: 5 }}>
        <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap>
          <Typography variant="body2" sx={{ fontWeight: 650 }}>{label}</Typography>
          {dirty && <Box sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: 'primary.main' }} title={t('admin.settings.unsaved')} />}
          {s.is_overridden && <Badge color="info">{t('admin.settings.overridden')}</Badge>}
          {s.is_secret && <Badge color="warning">{t('admin.settings.secret')}</Badge>}
        </Stack>
        {help && <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>{help}</Typography>}
        <Typography variant="caption" color="text.disabled" sx={{ fontFamily: 'ui-monospace, monospace', display: 'block' }}>{s.key}</Typography>
        {!s.is_secret && <Typography variant="caption" color="text.secondary">{t('admin.settings.defaultValue', { value: defaultText })}</Typography>}
      </Grid>
      <Grid size={{ xs: 12, md: 7 }}>
        <Stack direction="row" spacing={1} alignItems="flex-start">
          <Box sx={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', minHeight: 40 }}>{control}</Box>
          <Tooltip title={t('admin.settings.resetKey')}>
            <span>
              <IconButton size="small" onClick={onReset} disabled={resetting || (!s.is_overridden && !s.has_value)} aria-label={t('admin.settings.resetKey')} sx={{ mt: 0.5 }}>
                <RestartAltRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
        </Stack>
      </Grid>
    </Grid>
  )
}

function GroupPanel({ group, onDirtyChange }) {
  const { t } = useTranslation()
  const toast = useToast()
  const confirm = useConfirm()
  const qc = useQueryClient()
  const initial = useMemo(() => Object.fromEntries(group.settings.map((s) => [s.key, s.is_secret ? '' : toText(s, s.value)])), [group])
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [resetting, setResetting] = useState(null)
  useEffect(() => {
    setValues(initial)
    setErrors({})
  }, [initial])
  const dirtyKeys = group.settings.filter((s) => values[s.key] !== initial[s.key] && !(s.is_secret && values[s.key] === '')).map((s) => s.key)
  useEffect(() => onDirtyChange(group.group, dirtyKeys.length), [dirtyKeys.length, group.group, onDirtyChange])

  const save = async () => {
    const errs = {}
    const out = {}
    group.settings.filter((s) => dirtyKeys.includes(s.key)).forEach((s) => {
      const err = validate(s, values[s.key], t)
      if (err) errs[s.key] = err
      else out[s.key] = parseValue(s, values[s.key])
    })
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSaving(true)
    try {
      await settingsApi.update(out)
      toast.success(t('admin.settings.saved'))
      qc.invalidateQueries({ queryKey: ['admin', 'settings'] })
    } catch (e) {
      if (e?.status === 422 && e.errors) {
        const mapped = {}
        Object.entries(e.errors).forEach(([k, v]) => (mapped[k.replace(/^values\./, '')] = Array.isArray(v) ? v[0] : v))
        setErrors(mapped)
      } else toast.error(e)
    } finally {
      setSaving(false)
    }
  }
  const resetKey = async (s) => {
    if (!(await confirm({ title: t('admin.settings.resetTitle'), description: s.key, consequence: t('admin.settings.resetConsequence') }))) return
    setResetting(s.key)
    try {
      await settingsApi.reset([s.key])
      toast.success(t('admin.settings.resetDone'))
      qc.invalidateQueries({ queryKey: ['admin', 'settings'] })
    } catch (e) {
      toast.error(e)
    } finally {
      setResetting(null)
    }
  }
  const Icon = GROUP_ICONS[group.group] || TuneRoundedIcon
  const groupLabel = t(`admin.settings.groups.${group.group}`, { defaultValue: humanize(group.group) })
  return (
    <Card sx={{ p: 2.5 }}>
      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1 }}>
        <Box sx={{ width: 40, height: 40, borderRadius: 2.5, display: 'grid', placeItems: 'center', bgcolor: (th) => alpha(th.palette.primary.main, 0.12), color: 'primary.main' }}><Icon fontSize="small" /></Box>
        <Box sx={{ flex: 1 }}>
          <Typography variant="h4">{groupLabel}</Typography>
          <Typography variant="body2" color="text.secondary">{t('admin.settings.groupHint', { count: group.settings.length })}</Typography>
        </Box>
      </Stack>
      <Box>
        {group.settings.map((s) => (
          <SettingRow
            key={s.key}
            s={s}
            value={values[s.key]}
            dirty={dirtyKeys.includes(s.key)}
            error={errors[s.key]}
            resetting={resetting === s.key}
            onChange={(v) => setValues((x) => ({ ...x, [s.key]: v }))}
            onReset={() => resetKey(s)}
          />
        ))}
      </Box>
      <Stack direction="row" spacing={1} justifyContent="flex-end" alignItems="center" sx={{ position: 'sticky', bottom: 0, pt: 2, mt: 1, borderTop: 1, borderColor: 'divider', bgcolor: 'background.paper' }}>
        {dirtyKeys.length > 0 && <Chip size="small" color="primary" variant="outlined" label={t('admin.settings.changes', { count: dirtyKeys.length })} sx={{ marginInlineEnd: 'auto' }} />}
        <Button color="inherit" variant="outlined" disabled={!dirtyKeys.length || saving} onClick={() => { setValues(initial); setErrors({}) }}>{t('admin.settings.discard')}</Button>
        <Button variant="contained" disabled={!dirtyKeys.length || saving} onClick={save}>{saving ? t('common.saving') : t('admin.settings.saveGroup')}</Button>
      </Stack>
    </Card>
  )
}

export default function SettingsPage() {
  const { t } = useTranslation()
  const theme = useTheme()
  const { user } = useAuth()
  const mdUp = useMediaQuery(theme.breakpoints.up('md'))
  const canLookups = useCan('lookups.manage')
  const canFields = useCan('custom_fields.manage')
  const [params, setParams] = useSearchParams()
  const [dirtyMap, setDirtyMap] = useState({})
  const q = useQuery({ queryKey: ['admin', 'settings'], queryFn: () => settingsApi.get() })
  const groups = q.data?.groups || []
  const active = groups.find((g) => g.group === params.get('group')) || groups[0]
  const onDirtyChange = useMemo(() => (g, n) => setDirtyMap((m) => (m[g] === n ? m : { ...m, [g]: n })), [])
  const totalDirty = Object.values(dirtyMap).reduce((a, b) => a + b, 0)
  useUnsavedChangesGuard(totalDirty > 0)

  return (
    <Box>
      <AdminPageHeader
        eyebrow={q.data?.scope === 'platform' ? t('admin.settings.platformScope') : user?.gym?.name}
        title={t('nav.settings')}
        subtitle={t('admin.settings.subtitle')}
      />
      {q.isLoading && <DetailSkeleton />}
      {q.isError && <ErrorState error={q.error} onRetry={() => q.refetch()} />}
      {q.isSuccess && !groups.length && <Card><EmptyState title={t('admin.settings.emptyTitle')} /></Card>}
      {active && (
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 3 }}>
            <Box sx={{ position: { md: 'sticky' }, top: 88 }}>
              <Tabs
                orientation={mdUp ? 'vertical' : 'horizontal'}
                variant="scrollable"
                value={active.group}
                onChange={(_, v) => setParams({ group: v }, { replace: true })}
                sx={{ '& .MuiTab-root': { justifyContent: 'flex-start', minHeight: 44, borderRadius: 2, textAlign: 'start' } }}
              >
                {groups.map((g) => {
                  const Icon = GROUP_ICONS[g.group] || TuneRoundedIcon
                  return (
                    <Tab
                      key={g.group}
                      value={g.group}
                      iconPosition="start"
                      icon={<Icon fontSize="small" />}
                      label={
                        <Stack direction="row" spacing={1} alignItems="center" sx={{ width: '100%' }}>
                          <span>{t(`admin.settings.groups.${g.group}`, { defaultValue: humanize(g.group) })}</span>
                          {dirtyMap[g.group] > 0 && <Box sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: 'primary.main' }} />}
                        </Stack>
                      }
                    />
                  )
                })}
              </Tabs>
              {(canLookups || canFields) && mdUp && (
                <Card sx={{ p: 1.5, mt: 2 }} variant="outlined">
                  <Typography variant="eyebrow" color="text.secondary" sx={{ px: 1 }}>{t('admin.settings.related')}</Typography>
                  <Stack sx={{ mt: 1 }}>
                    {canLookups && <Button size="small" color="inherit" startIcon={<FlagRoundedIcon />} component={RouterLink} to="/admin/training-goals" sx={{ justifyContent: 'flex-start' }}>{t('admin.lookups.training_goals')}</Button>}
                    {canLookups && <Button size="small" color="inherit" startIcon={<BadgeRoundedIcon />} component={RouterLink} to="/admin/experience-levels" sx={{ justifyContent: 'flex-start' }}>{t('admin.lookups.experience_levels')}</Button>}
                    {canFields && <Button size="small" color="inherit" startIcon={<DynamicFormRoundedIcon />} component={RouterLink} to="/admin/custom-fields" sx={{ justifyContent: 'flex-start' }}>{t('nav.customFields')}</Button>}
                  </Stack>
                </Card>
              )}
            </Box>
          </Grid>
          <Grid size={{ xs: 12, md: 9 }}>
            {groups.map((g) => (
              <Box key={g.group} sx={{ display: g.group === active.group ? 'block' : 'none' }}>
                <GroupPanel group={g} onDirtyChange={onDirtyChange} />
              </Box>
            ))}
          </Grid>
        </Grid>
      )}
    </Box>
  )
}
