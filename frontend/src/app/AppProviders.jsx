import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from './queryClient'
import { BootstrapProvider } from './BootstrapProvider'
import { AuthProvider } from './AuthProvider'
import { AppThemeProvider } from './theme/ThemeProvider'
import { ToastProvider } from './ToastProvider'
import { ConfirmProvider } from './ConfirmProvider'
import ErrorBoundary from './ErrorBoundary'

/** All global providers in the right order. The router is mounted inside (see App.jsx). */
export default function AppProviders({ children }) {
  return (
    <QueryClientProvider client={queryClient}>
      <BootstrapProvider>
        <AuthProvider>
          <AppThemeProvider>
            <ErrorBoundary>
              <ToastProvider>
                <ConfirmProvider>{children}</ConfirmProvider>
              </ToastProvider>
            </ErrorBoundary>
          </AppThemeProvider>
        </AuthProvider>
      </BootstrapProvider>
    </QueryClientProvider>
  )
}
