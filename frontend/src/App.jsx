import { RouterProvider } from 'react-router-dom'
import AppProviders from './app/AppProviders'
import { router } from './routes'

export default function App() {
  return (
    <AppProviders>
      <RouterProvider router={router} future={{ v7_startTransition: true }} />
    </AppProviders>
  )
}
