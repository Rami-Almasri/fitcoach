import { isRouteErrorResponse, useRouteError } from 'react-router-dom'
import NotFoundPage from './NotFoundPage'
import ForbiddenPage from './ForbiddenPage'
import ServerErrorPage from './ServerErrorPage'

/** Router `errorElement`: maps thrown responses/errors (incl. failed lazy chunk loads) to branded pages. */
export default function RouteErrorPage() {
  const error = useRouteError()
  const status = isRouteErrorResponse(error) ? error.status : error?.status
  if (status === 404) return <NotFoundPage />
  if (status === 403) return <ForbiddenPage embedded={false} />
  // A full reload also recovers from stale lazy chunks after a deploy.
  return <ServerErrorPage onRetry={() => window.location.reload()} />
}
