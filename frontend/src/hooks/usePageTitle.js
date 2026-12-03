import { useEffect } from 'react'
import { useBranding } from '../app/theme/ThemeProvider'

/**
 * Sets `document.title` to "<title> · <app name>" (app name from tenant branding).
 * @param {string} [title]
 */
export default function usePageTitle(title) {
  const { appName } = useBranding()
  useEffect(() => {
    document.title = title ? `${title} · ${appName}` : appName
  }, [title, appName])
}
