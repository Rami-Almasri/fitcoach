import { Box, Button, Chip, Stack, Typography, alpha, useTheme } from '@mui/material'
import LaptopMacRoundedIcon from '@mui/icons-material/LaptopMacRounded'
import PhoneIphoneRoundedIcon from '@mui/icons-material/PhoneIphoneRounded'
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { authApi } from '../../api/auth'
import { useConfirm } from '../../app/ConfirmProvider'
import { useToast } from '../../app/ToastProvider'
import SectionCard from '../../components/display/SectionCard'
import EmptyState from '../../components/feedback/EmptyState'
import ErrorState from '../../components/feedback/ErrorState'
import { TableSkeleton } from '../../components/feedback/LoadingState'
import useFormat from '../../hooks/useFormat'

const isMobileUA = (ua = '') => /mobile|android|iphone|ipad/i.test(ua)

function describeUA(ua = '') {
  const browser = /edg\//i.test(ua) ? 'Edge' : /chrome\//i.test(ua) ? 'Chrome' : /firefox\//i.test(ua) ? 'Firefox' : /safari\//i.test(ua) ? 'Safari' : null
  const os = /windows/i.test(ua) ? 'Windows' : /android/i.test(ua) ? 'Android' : /iphone|ipad|ios/i.test(ua) ? 'iOS' : /mac os/i.test(ua) ? 'macOS' : /linux/i.test(ua) ? 'Linux' : null
  return [browser, os].filter(Boolean).join(' · ')
}

const KEY = ['auth', 'sessions']

export default function SessionsTab() {
  const { t } = useTranslation()
  const theme = useTheme()
  const confirm = useConfirm()
  const toast = useToast()
  const qc = useQueryClient()
  const { formatRelative } = useFormat()
  const q = useQuery({ queryKey: KEY, queryFn: () => authApi.sessions({ per_page: 50 }) })

  const revoke = useMutation({
    mutationFn: authApi.revokeSession,
    onSuccess: () => {
      toast.success(t('account.sessionRevoked'))
      qc.invalidateQueries({ queryKey: KEY })
    },
    onError: (e) => toast.error(e),
  })
  const revokeOthers = useMutation({
    mutationFn: authApi.revokeOtherSessions,
    onSuccess: () => {
      toast.success(t('account.otherSessionsRevoked'))
      qc.invalidateQueries({ queryKey: KEY })
    },
    onError: (e) => toast.error(e),
  })

  const sessions = q.data?.data || []
  const others = sessions.filter((s) => !s.is_current)

  return (
    <SectionCard
      title={t('account.sessions')}
      subtitle={t('account.sessionsHint')}
      action={
        others.length > 0 && (
          <Button
            size="small"
            variant="soft"
            color="error"
            startIcon={<LogoutRoundedIcon fontSize="small" />}
            disabled={revokeOthers.isPending}
            onClick={async () => (await confirm({ title: t('account.revokeOthersTitle'), description: t('account.revokeOthersText'), destructive: true, confirmText: t('account.revokeAll') })) && revokeOthers.mutate()}
          >
            {t('account.revokeAll')}
          </Button>
        )
      }
    >
      {q.isLoading && <TableSkeleton rows={3} columns={3} />}
      {q.isError && <ErrorState error={q.error} onRetry={() => q.refetch()} compact />}
      {q.isSuccess && sessions.length === 0 && <EmptyState compact title={t('account.noSessions')} />}
      <Stack spacing={1.25}>
        {sessions.map((s) => {
          const ua = s.user_agent || s.name || ''
          const Icon = isMobileUA(ua) ? PhoneIphoneRoundedIcon : LaptopMacRoundedIcon
          return (
            <Stack key={s.id} direction="row" alignItems="center" spacing={1.75} sx={{ p: 1.75, borderRadius: 3, border: `1px solid ${s.is_current ? alpha(theme.fc.brand.primary, 0.35) : theme.fc.border}`, bgcolor: s.is_current ? alpha(theme.fc.brand.primary, 0.05) : 'transparent' }}>
              <Box sx={{ width: 40, height: 40, borderRadius: 2.5, display: 'grid', placeItems: 'center', bgcolor: 'action.selected', flexShrink: 0 }}>
                <Icon fontSize="small" />
              </Box>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                    {describeUA(ua) || s.name || t('account.unknownDevice')}
                  </Typography>
                  {s.is_current && <Chip size="small" color="primary" label={t('account.thisDevice')} />}
                </Stack>
                <Typography variant="caption" color="text.secondary" component="div" noWrap>
                  {[s.ip_address, s.last_used_at ? t('account.lastActive', { when: formatRelative(s.last_used_at) }) : null].filter(Boolean).join(' · ')}
                </Typography>
              </Box>
              {!s.is_current && (
                <Button
                  size="small"
                  color="error"
                  disabled={revoke.isPending}
                  onClick={async () => (await confirm({ title: t('account.revokeTitle'), description: t('account.revokeText'), destructive: true, confirmText: t('account.revoke') })) && revoke.mutate(s.id)}
                >
                  {t('account.revoke')}
                </Button>
              )}
            </Stack>
          )
        })}
      </Stack>
    </SectionCard>
  )
}
