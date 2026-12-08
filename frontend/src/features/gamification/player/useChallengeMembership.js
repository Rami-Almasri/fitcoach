import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useConfirm } from '../../../app/ConfirmProvider'
import { useToast } from '../../../app/ToastProvider'
import { playerGamificationApi } from '../api'

/** Join / leave mutations for player challenges (leave is confirmed). */
export default function useChallengeMembership() {
  const { t } = useTranslation()
  const toast = useToast()
  const confirm = useConfirm()
  const qc = useQueryClient()
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['player', 'challenges'] })
    qc.invalidateQueries({ queryKey: ['player', 'gamification'] })
  }
  const join = useMutation({
    mutationFn: (id) => playerGamificationApi.join(id),
    onSuccess: () => (toast.success(t('gamification.challenges.joinedToast')), refresh()),
    onError: (e) => toast.error(e),
  })
  const leaveM = useMutation({
    mutationFn: (id) => playerGamificationApi.leave(id),
    onSuccess: () => (toast.info(t('gamification.challenges.leftToast')), refresh()),
    onError: (e) => toast.error(e),
  })
  const leave = async (challenge) => {
    const ok = await confirm({
      title: t('gamification.challenges.leaveTitle'),
      description: challenge.name,
      consequence: t('gamification.challenges.leaveConsequence'),
      destructive: true,
      confirmText: t('gamification.challenges.leave'),
    })
    if (ok) leaveM.mutate(challenge.id)
  }
  return { join, leave, leaving: leaveM }
}
