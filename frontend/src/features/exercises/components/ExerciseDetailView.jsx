import { useMemo, useState } from 'react'
import { Box, Button, Chip, Grid2 as Grid, Stack, Tab, Tabs, Typography, alpha, useTheme } from '@mui/material'
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded'
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded'
import SwapHorizRoundedIcon from '@mui/icons-material/SwapHorizRounded'
import { Link as RouterLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { MetricTile, SectionCard } from '../../../components'
import useFormat from '../../../hooks/useFormat'
import { BodyMap } from '../bodymap'
import { AlternativesRow, Callout, MediaHero, MuscleActivationList, ProgressionLadder, StepList } from './DetailParts'
import { CategoryIcon, DIFFICULTY_COLOR, DifficultyMeter, MetaPill, TrackingIcon, parseSteps } from './meta'

const TABS = [
  ['instructions', 'instructions'],
  ['setup', 'setup_instructions'],
  ['execution', 'execution_instructions'],
  ['breathing', 'breathing_instructions'],
]

function PersonalSection({ personal, exercise, historyPath }) {
  const { t } = useTranslation()
  const { formatWeight, formatDate, formatNumber } = useFormat()
  if (!personal) return null
  const has = personal.total_sessions > 0 || personal.best_e1rm || personal.last_session || personal.personal_records?.length
  if (!has) return null
  const last = personal.last_session
  return (
    <SectionCard
      variant="accent"
      title={t('exercises.detail.personal')}
      icon={<EmojiEventsRoundedIcon fontSize="small" />}
      action={
        historyPath && (
          <Button size="small" startIcon={<HistoryRoundedIcon />} component={RouterLink} to={historyPath}>
            {t('exercises.detail.myHistory')}
          </Button>
        )
      }
    >
      <Grid container spacing={1.5}>
        {exercise.tracks_weight && personal.best_e1rm && (
          <Grid size={{ xs: 6 }}>
            <MetricTile label={t('exercises.detail.bestE1rm')} value={formatWeight(personal.best_e1rm.value)} />
          </Grid>
        )}
        {exercise.tracks_weight && personal.best_weight && (
          <Grid size={{ xs: 6 }}>
            <MetricTile label={t('exercises.detail.bestWeight')} value={`${formatWeight(personal.best_weight.value)}${personal.best_weight.reps ? ` × ${personal.best_weight.reps}` : ''}`} />
          </Grid>
        )}
        <Grid size={{ xs: 6 }}>
          <MetricTile label={t('exercises.detail.sessions')} value={formatNumber(personal.total_sessions || 0)} />
        </Grid>
        {last && (
          <Grid size={{ xs: 6 }}>
            <MetricTile label={t('exercises.detail.lastSession')} value={last.date ? formatDate(last.date) : '—'} />
          </Grid>
        )}
      </Grid>
      {personal.personal_records?.length > 0 && (
        <Box sx={{ mt: 2 }}>
          <Typography variant="overline" color="text.secondary">
            {t('exercises.detail.prs')}
          </Typography>
          <Stack direction="row" spacing={0.75} useFlexGap flexWrap="wrap" sx={{ mt: 0.75 }}>
            {personal.personal_records.map((r) => (
              <Chip key={r.id} icon={<EmojiEventsRoundedIcon />} label={`${t(`training.pr.${r.type}`, { defaultValue: String(r.type).replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()) })} · ${formatNumber(r.value)}${r.unit ? ` ${r.unit}` : ''}`} />
            ))}
          </Stack>
        </Box>
      )}
    </SectionCard>
  )
}

/**
 * Full exercise detail layout (player / coach / public / admin).
 * @param {{ exercise: object, linkFor: (item) => string, historyPath?: string, actions?: React.ReactNode, isPublic?: boolean, eyebrow?: React.ReactNode }} props
 */
export default function ExerciseDetailView({ exercise, linkFor, historyPath, actions, isPublic = false, banner }) {
  const theme = useTheme()
  const { t } = useTranslation()
  const available = TABS.filter(([, field]) => parseSteps(exercise[field]).length)
  const [tab, setTab] = useState(available[0]?.[0] || 'instructions')
  const activeTab = available.find(([k]) => k === tab) || available[0]

  const highlight = useMemo(
    () => ({ primary: (exercise.primary_muscles || []).map((m) => m.id), secondary: (exercise.secondary_muscles || []).map((m) => m.id) }),
    [exercise],
  )
  const diffColor = theme.palette[DIFFICULTY_COLOR[exercise.difficulty] || 'primary'].main
  const hasLadder = (exercise.progressions?.length || 0) + (exercise.regressions?.length || 0) > 0

  return (
    <Box>
      {banner}
      {/* Hero */}
      <SectionCard variant="hero" padding={{ xs: 2, md: 3 }} sx={{ mb: { xs: 2, md: 3 } }}>
        <Grid container spacing={{ xs: 2.5, md: 4 }} alignItems="center">
          <Grid size={{ xs: 12, md: 7 }}>
            <MediaHero exercise={exercise} />
          </Grid>
          <Grid size={{ xs: 12, md: 5 }}>
            {exercise.movement_pattern?.name && (
              <Typography variant="eyebrow" sx={{ color: theme.palette.mode === 'dark' ? theme.fc.brand.primary : 'primary.main' }}>
                {exercise.movement_pattern.name}
              </Typography>
            )}
            <Typography variant="display2" component="h1" sx={{ mt: 1, wordBreak: 'break-word' }}>
              {exercise.name}
            </Typography>
            <Stack direction="row" spacing={0.75} useFlexGap flexWrap="wrap" sx={{ mt: 2 }}>
              {exercise.difficulty && <MetaPill color={diffColor} icon={<DifficultyMeter value={exercise.difficulty} showLabel={false} />} label={t(`exercises.difficulty.${exercise.difficulty}`)} />}
              <MetaPill icon={<TrackingIcon type={exercise.tracking_type} />} label={t(`exercises.tracking.${exercise.tracking_type}`)} tooltip={t(`exercises.trackingHelp.${exercise.tracking_type}`)} />
              {exercise.mechanic && <MetaPill label={t(`exercises.mechanic.${exercise.mechanic}`)} />}
              {exercise.laterality && <MetaPill label={t(`exercises.laterality.${exercise.laterality}`)} />}
              {exercise.force && <MetaPill label={t(`exercises.force.${exercise.force}`)} />}
              {exercise.can_substitute && !isPublic && <MetaPill icon={<SwapHorizRoundedIcon />} label={t('exercises.detail.substitutable')} />}
            </Stack>
            {exercise.description && (
              <Typography variant="body1" color="text.secondary" sx={{ mt: 2 }}>
                {exercise.description}
              </Typography>
            )}
            <Box sx={{ mt: 2.5 }}>
              <Typography variant="overline" color="text.secondary">
                {t('exercises.detail.equipment')}
              </Typography>
              <Stack direction="row" spacing={0.75} useFlexGap flexWrap="wrap" sx={{ mt: 0.5 }}>
                {exercise.equipment?.length ? (
                  exercise.equipment.map((e) => <Chip key={e.id} label={e.is_optional ? `${e.name} · ${t('exercises.optional')}` : e.name} variant={e.is_optional ? 'outlined' : 'filled'} />)
                ) : (
                  <Typography variant="body2">{t('exercises.detail.noEquipment')}</Typography>
                )}
              </Stack>
            </Box>
            {exercise.categories?.length > 0 && (
              <Stack direction="row" spacing={0.75} useFlexGap flexWrap="wrap" sx={{ mt: 1.5 }}>
                {exercise.categories.map((c) => (
                  <MetaPill key={c.id} color={c.color} icon={<CategoryIcon icon={c.icon} />} label={c.name} />
                ))}
              </Stack>
            )}
            {exercise.log_fields?.length > 0 && !isPublic && (
              <Box sx={{ mt: 2 }}>
                <Typography variant="overline" color="text.secondary">
                  {t('exercises.detail.youLog')}
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {exercise.log_fields.map((f) => t(`exercises.logFields.${f}`, { defaultValue: f })).join(' · ')}
                </Typography>
              </Box>
            )}
            {actions && (
              <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mt: 2.5 }}>
                {actions}
              </Stack>
            )}
          </Grid>
        </Grid>
      </SectionCard>

      <Grid container spacing={{ xs: 2, md: 3 }}>
        <Grid size={{ xs: 12, md: 7, lg: 8 }}>
          <Stack spacing={{ xs: 2, md: 3 }}>
            <SectionCard title={t('exercises.detail.howTo')}>
              {available.length ? (
                <>
                  {available.length > 1 && (
                    <Tabs value={activeTab[0]} onChange={(_, v) => setTab(v)} variant="scrollable" allowScrollButtonsMobile sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}>
                      {available.map(([k]) => (
                        <Tab key={k} value={k} label={t(`exercises.detail.${k}`)} />
                      ))}
                    </Tabs>
                  )}
                  <StepList key={activeTab[0]} text={exercise[activeTab[1]]} />
                </>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  {t('exercises.detail.noInstructions')}
                </Typography>
              )}
            </SectionCard>

            {(exercise.common_mistakes || exercise.safety_notes) && (
              <Grid container spacing={2}>
                {exercise.common_mistakes && (
                  <Grid size={{ xs: 12, lg: exercise.safety_notes ? 6 : 12 }}>
                    <Callout tone="warning" title={t('exercises.detail.mistakes')} text={exercise.common_mistakes} />
                  </Grid>
                )}
                {exercise.safety_notes && (
                  <Grid size={{ xs: 12, lg: exercise.common_mistakes ? 6 : 12 }}>
                    <Callout tone="info" title={t('exercises.detail.safety')} text={exercise.safety_notes} />
                  </Grid>
                )}
              </Grid>
            )}

            {hasLadder && (
              <SectionCard title={t('exercises.detail.ladder')} subtitle={t('exercises.detail.ladderText')}>
                <ProgressionLadder exercise={exercise} linkFor={linkFor} />
              </SectionCard>
            )}
            {exercise.alternatives?.length > 0 && (
              <SectionCard title={t('exercises.detail.alternatives')} subtitle={t('exercises.detail.alternativesText')}>
                <AlternativesRow items={exercise.alternatives} linkFor={linkFor} />
              </SectionCard>
            )}
          </Stack>
        </Grid>

        <Grid size={{ xs: 12, md: 5, lg: 4 }}>
          <Stack spacing={{ xs: 2, md: 3 }} sx={{ position: { md: 'sticky' }, top: { md: 88 } }}>
            {!isPublic && <PersonalSection personal={exercise.personal} exercise={exercise} historyPath={historyPath} />}
            <SectionCard title={t('exercises.detail.targetMuscles')}>
              <Box sx={{ maxWidth: 240, mx: 'auto', mb: 2.5 }}>
                <BodyMap mode="display" public={isPublic} highlight={highlight} />
              </Box>
              <Stack direction="row" spacing={2} justifyContent="center" sx={{ mb: 2 }}>
                {[
                  [t('exercises.detail.primary'), theme.fc.brand.primary],
                  [t('exercises.detail.secondary'), alpha(theme.fc.brand.primary, 0.4)],
                ].map(([label, c]) => (
                  <Stack key={label} direction="row" spacing={0.75} alignItems="center">
                    <Box sx={{ width: 10, height: 10, borderRadius: 1, bgcolor: c }} />
                    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                      {label}
                    </Typography>
                  </Stack>
                ))}
              </Stack>
              <Stack spacing={2}>
                <MuscleActivationList title={t('exercises.detail.primary')} muscles={exercise.primary_muscles} strong />
                <MuscleActivationList title={t('exercises.detail.secondary')} muscles={exercise.secondary_muscles} />
                <MuscleActivationList title={t('exercises.detail.stabilizers')} muscles={exercise.stabilizer_muscles} />
              </Stack>
            </SectionCard>
          </Stack>
        </Grid>
      </Grid>
    </Box>
  )
}
