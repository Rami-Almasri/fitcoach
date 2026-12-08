import { useState } from 'react'
import { Button, Stack, Tab, Tabs } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import PageHeader from '../../components/display/PageHeader'
import GoalsPanel from './goals/GoalsPanel'
import MeasurementHistory from './measurements/MeasurementHistory'
import MeasurementOverview from './measurements/MeasurementOverview'
import LogMeasurementDialog from './measurements/LogMeasurementDialog'
import PhotosPanel from './photos/PhotosPanel'
import { measurementsApi } from './api'
import './i18n'

const BASE = '/player'
const api = measurementsApi(BASE)
const TABS = ['overview', 'measurements', 'photos', 'goals']

/** Player progress hub: Overview (charts) · Measurements · Photos · Goals. Tab lives in `?tab=`. */
export default function ProgressHubPage({ initialTab = 'overview' }) {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const tab = TABS.includes(params.get('tab')) ? params.get('tab') : initialTab
  const [logOpen, setLogOpen] = useState(false)
  const setTab = (_, v) => setParams((p) => { const n = new URLSearchParams(p); n.set('tab', v); return n }, { replace: true })

  return (
    <Stack spacing={3}>
      <PageHeader
        title={t('progress.hub.title')} subtitle={t('progress.hub.subtitle')}
        actions={tab === 'overview' && <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setLogOpen(true)}>{t('progress.measurements.log')}</Button>}
      />
      <Tabs value={tab} onChange={setTab} variant="scrollable" scrollButtons="auto" aria-label={t('progress.hub.title')} sx={{ borderBottom: 1, borderColor: 'divider' }}>
        {TABS.map((k) => <Tab key={k} value={k} label={t(`progress.hub.${k}`)} />)}
      </Tabs>
      {tab === 'overview' && <MeasurementOverview base={BASE} onLog={() => setLogOpen(true)} />}
      {tab === 'measurements' && <MeasurementHistory base={BASE} />}
      {tab === 'photos' && <PhotosPanel base={BASE} owner />}
      {tab === 'goals' && <GoalsPanel />}
      <LogMeasurementDialog open={logOpen} onClose={() => setLogOpen(false)} api={api} />
    </Stack>
  )
}
