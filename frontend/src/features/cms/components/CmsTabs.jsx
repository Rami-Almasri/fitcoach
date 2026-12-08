import { Tab, Tabs } from '@mui/material'
import { Link as RouterLink, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useFeature } from '../../../app/AuthProvider'

/** Section switcher shown under the CMS page headers (pages · blog · FAQ · messages · marketplace). */
export default function CmsTabs() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const marketplace = useFeature('marketplace')
  const tabs = [
    { to: '/admin/pages', label: t('cms.tabs.pages') },
    { to: '/admin/blog', label: t('cms.tabs.blog') },
    { to: '/admin/faq', label: t('cms.tabs.faq') },
    { to: '/admin/contact-messages', label: t('cms.tabs.messages') },
    marketplace && { to: '/admin/marketplace-moderation', label: t('cms.tabs.marketplace') },
  ].filter(Boolean)
  const current = tabs.find((tab) => pathname === tab.to || pathname.startsWith(`${tab.to}/`))?.to || false
  return (
    <Tabs value={current} variant="scrollable" allowScrollButtonsMobile sx={{ mt: 1, minHeight: 40, '& .MuiTab-root': { minHeight: 40 } }}>
      {tabs.map((tab) => (
        <Tab key={tab.to} value={tab.to} label={tab.label} component={RouterLink} to={tab.to} />
      ))}
    </Tabs>
  )
}
