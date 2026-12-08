import { Suspense, lazy } from 'react'
import { PageSkeleton } from '../components/feedback/LoadingState'
import TopProgress from '../components/feedback/TopProgress'

function PageFallback() {
  return (
    <>
      <TopProgress />
      <PageSkeleton />
    </>
  )
}

/**
 * Wraps a dynamic import into a lazily-loaded route element with a skeleton + top progress bar fallback.
 * @example { path: 'gyms', element: lazyPage(() => import('../features/gyms/GymsListPage')) }
 * @param {() => Promise<{default: React.ComponentType}>} importer
 * @param {React.ReactNode} [fallback]
 */
export function lazyPage(importer, fallback = <PageFallback />) {
  const Component = lazy(importer)
  return (
    <Suspense fallback={fallback}>
      <Component />
    </Suspense>
  )
}
