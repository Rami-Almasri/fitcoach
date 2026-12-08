import { Box, Chip, Tooltip, alpha, useTheme } from '@mui/material'
import PublicRoundedIcon from '@mui/icons-material/PublicRounded'
import StorefrontRoundedIcon from '@mui/icons-material/StorefrontRounded'
import LockRoundedIcon from '@mui/icons-material/LockRounded'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { authedLibrary } from '../lib/api'
import '../i18n'

/** Language-aware key prefix for admin library queries. */
export function useAdminKey() {
  const { i18n } = useTranslation()
  return ['exlib', 'auth', i18n.resolvedLanguage || i18n.language]
}

/** Filter facets (muscles tree, equipment, categories, patterns, enums) for admin pickers. */
export function useFacets() {
  const key = useAdminKey()
  return useQuery({ queryKey: [...key, 'filters'], queryFn: ({ signal }) => authedLibrary.filters({ signal }), staleTime: 5 * 60 * 1000 })
}

/** Flattened muscle options with indentation for children. */
export function muscleOptions(tree = [], depth = 0, out = []) {
  tree.forEach((m) => {
    out.push({ value: m.id, label: `${depth ? '— '.repeat(depth) : ''}${m.name}`, raw: m })
    if (m.children?.length) muscleOptions(m.children, depth + 1, out)
  })
  return out
}

/** Global / gym scope badge plus read-only lock for rows the user can't edit. */
export function ScopeBadge({ row, compact = false }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const global = row.is_global
  const c = global ? theme.palette.info.main : theme.fc.brand.secondary
  return (
    <Box component="span" sx={{ display: 'inline-flex', gap: 0.5, alignItems: 'center' }}>
      <Chip
        size="small"
        icon={global ? <PublicRoundedIcon /> : <StorefrontRoundedIcon />}
        label={compact ? undefined : global ? t('exercises.global') : t('exercises.gym')}
        sx={{ color: c, bgcolor: alpha(c, 0.12), border: `1px solid ${alpha(c, 0.25)}`, '& .MuiChip-icon': { color: c, fontSize: 14, ...(compact && { m: 0 }) }, ...(compact && { '& .MuiChip-label': { display: 'none' }, width: 24, px: 0 }) }}
      />
      {row.can_edit === false && (
        <Tooltip title={t('exercises.globalHint')}>
          <LockRoundedIcon sx={{ fontSize: 14, color: 'text.disabled' }} aria-label={t('exercises.admin.readOnly')} />
        </Tooltip>
      )}
    </Box>
  )
}

/** Colour swatch. */
export function Swatch({ color, size = 18 }) {
  return <Box component="span" sx={{ display: 'inline-block', width: size, height: size, borderRadius: 1.25, bgcolor: color || 'transparent', border: 1, borderColor: 'divider', flexShrink: 0, backgroundImage: color ? 'none' : 'repeating-conic-gradient(#8884 0 25%, transparent 0 50%)', backgroundSize: '6px 6px' }} />
}

/** Builds a `{ en, ar }` translation object from an admin show payload. */
export function tr(row, field) {
  const v = row?.translations?.[field]
  if (v && typeof v === 'object') return { en: v.en || '', ar: v.ar || '' }
  return { en: row?.[field] || '', ar: '' }
}
