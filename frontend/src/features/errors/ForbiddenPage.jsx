import { Button } from '@mui/material'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { landingPathFor, useAuth } from '../../app/AuthProvider'
import usePageTitle from '../../hooks/usePageTitle'
import ErrorScreen from './ErrorScreen'

/**
 * 403 page. `variant="feature"` explains the module is disabled for this gym.
 * @param {{ variant?: 'permission'|'feature', embedded?: boolean }} props
 */
export default function ForbiddenPage({ variant = 'permission', embedded = true }) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const navigate = useNavigate()
  const feature = variant === 'feature'
  usePageTitle(feature ? t('pages.featureDisabled.title') : t('pages.forbidden.title'))
  return (
    <ErrorScreen
      embedded={embedded}
      code="403"
      title={feature ? t('pages.featureDisabled.title') : t('pages.forbidden.title')}
      description={feature ? t('pages.featureDisabled.description') : t('pages.forbidden.description')}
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
