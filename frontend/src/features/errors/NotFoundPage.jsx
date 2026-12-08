import { Button } from '@mui/material'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { landingPathFor, useAuth } from '../../app/AuthProvider'
import usePageTitle from '../../hooks/usePageTitle'
import ErrorScreen from './ErrorScreen'

/** 404 page. `embedded` renders inside a layout instead of full screen. */
export default function NotFoundPage({ embedded = false }) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const navigate = useNavigate()
  usePageTitle(t('pages.notFound.title'))
  return (
    <ErrorScreen
      embedded={embedded}
      code="404"
      title={t('pages.notFound.title')}
      description={t('pages.notFound.description')}
      actions={
        <>
          <Button variant="outlined" color="inherit" onClick={() => navigate(-1)}>
            {t('pages.goBack')}
          </Button>
          <Button variant="contained" component={RouterLink} to={user ? landingPathFor(user) : '/'}>
            {t('pages.goHome')}
          </Button>
        </>
      }
    />
  )
}
