import { Grid2 as Grid, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'
import SectionCard from '../../../../components/display/SectionCard'
import KeyValueList from '../../../../components/display/KeyValueList'
import useFormat from '../../../../hooks/useFormat'
import { TagList, humanizeStat } from '../../shared/ui'
import { useUnits } from '../usePlayerPortal'

export default function PersonalTab({ player: p }) {
  const { t } = useTranslation()
  const { formatDate, formatDateTime, formatWeight } = useFormat()
  const units = useUnits()
  const prefs = Object.entries(p.preferences || {})
  return (
    <Grid container spacing={2.5}>
      <Grid size={{ xs: 12, md: 6 }}>
        <SectionCard title={t('admin.players.sections.personal')}>
          <KeyValueList
            items={[
              { label: t('account.firstName'), value: p.first_name },
              { label: t('account.lastName'), value: p.last_name },
              { label: t('auth.email'), value: p.email },
              { label: t('account.phone'), value: p.phone },
              { label: t('admin.players.gender'), value: p.gender ? t(`admin.genders.${p.gender}`) : null },
              { label: t('admin.players.dob'), value: p.date_of_birth ? formatDate(p.date_of_birth) : null },
              { label: t('language.label'), value: p.locale?.toUpperCase() },
              { label: t('account.timezone'), value: p.timezone },
            ]}
          />
        </SectionCard>
      </Grid>
      <Grid size={{ xs: 12, md: 6 }}>
        <SectionCard title={t('admin.players.sections.body')}>
          <KeyValueList items={[{ label: t('admin.players.height'), value: units.formatHeight(p.height_cm) }, { label: t('admin.players.weight'), value: p.weight_kg != null ? formatWeight(p.weight_kg) : null }]} />
        </SectionCard>
        <SectionCard title={t('admin.players.sections.emergency')} sx={{ mt: 2.5 }}>
          <KeyValueList items={[{ label: t('common.name'), value: p.emergency_contact?.name }, { label: t('account.phone'), value: p.emergency_contact?.phone }]} />
        </SectionCard>
      </Grid>
      <Grid size={{ xs: 12, md: 6 }}>
        <SectionCard title={t('admin.players.account')}>
          <KeyValueList
            items={[
              { label: t('admin.players.emailVerified'), value: p.email_verified ? t('common.yes') : t('common.no') },
              { label: t('admin.players.lastLogin'), value: p.last_login_at ? formatDateTime(p.last_login_at) : null },
              { label: t('admin.players.onboarded'), value: p.onboarded_at ? formatDate(p.onboarded_at) : null },
              { label: t('admin.players.consented'), value: p.consented_at ? formatDate(p.consented_at) : null },
              { label: t('common.createdAt'), value: formatDate(p.created_at) },
              { label: t('admin.players.tags'), value: <TagList tags={p.tags} max={10} /> },
            ]}
          />
        </SectionCard>
      </Grid>
      <Grid size={{ xs: 12, md: 6 }}>
        <SectionCard title={t('admin.players.sections.preferences')}>
          {prefs.length ? (
            <KeyValueList items={prefs.map(([k, v]) => ({ label: humanizeStat(t, k), value: typeof v === 'object' ? JSON.stringify(v) : String(v) }))} />
          ) : (
            <Typography variant="body2" color="text.secondary">—</Typography>
          )}
          {p.notes && (
            <>
              <Typography variant="eyebrow" color="text.secondary" sx={{ display: 'block', mt: 2 }}>{t('admin.players.notes')}</Typography>
              <Typography variant="body2" sx={{ whiteSpace: 'pre-line', mt: 0.5 }}>{p.notes}</Typography>
            </>
          )}
        </SectionCard>
      </Grid>
    </Grid>
  )
}
