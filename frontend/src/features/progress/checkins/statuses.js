export const CHECKIN_STATUS = {
  pending: { color: 'info', labelKey: 'progress.checkins.status.pending' },
  overdue: { color: 'error', labelKey: 'progress.checkins.status.overdue' },
  submitted: { color: 'warning', labelKey: 'progress.checkins.status.submitted' },
  reviewed: { color: 'success', labelKey: 'progress.checkins.status.reviewed' },
  missed: { color: 'default', labelKey: 'progress.checkins.status.missed' },
}
export const CHECKIN_STATUSES = Object.keys(CHECKIN_STATUS)
