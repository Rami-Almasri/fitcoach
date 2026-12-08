import { useEffect } from 'react'
import { Button } from '@mui/material'
import ReplayRoundedIcon from '@mui/icons-material/ReplayRounded'
import { useTranslation } from 'react-i18next'
import ErrorScreen from './ErrorScreen'

/**
 * 500 page. Router-independent (used by the top-level ErrorBoundary too).
 * @param {{ onRetry?: () => void, embedded?: boolean }} props
 */
export default function ServerErrorPage({ onRetry, embedded = false }) {
  const { t } = useTranslation()
  useEffect(() => {
    document.title = t('pages.serverError.title')
  }, [t])
  return (
    <ErrorScreen
      embedded={embedded}
      code="500"
      title={t('pages.serverError.title')}
      description={t('pages.serverError.description')}
      actions={
        <>
          <Button variant="outlined" color="inherit" href="/">
            {t('pages.goHome')}
          </Button>
          <Button variant="contained" startIcon={<ReplayRoundedIcon />} onClick={onRetry || (() => window.location.reload())}>
            {t('common.retry')}
          </Button>
        </>
      }
    />
  )
}
