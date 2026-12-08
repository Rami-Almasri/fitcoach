/** Builds localized alert text from `message_key` + data (alerts.<type> → progress.alerts.msg.<type>). */
export function alertText(t, alert) {
  const type = alert?.type || String(alert?.message_key || '').replace('alerts.', '')
  const data = { ...(alert?.data || {}), name: alert?.player?.name || '' }
  let key = type
  if (type === 'inactive' && (data.days === null || data.days === undefined)) key = 'inactiveUnknown'
  const full = `progress.alerts.msg.${key}`
  return t(full, { defaultValue: t('progress.alerts.msg.generic', { name: data.name }), ...data })
}

export const SEVERITY_COLOR = { critical: 'error', warning: 'warning', info: 'info' }
export const ALERT_TYPES = ['inactive', 'missed_workouts', 'overdue_checkins', 'low_compliance', 'weight_change', 'membership_expiring', 'new_prs']
export const ALERT_SEVERITIES = ['critical', 'warning', 'info']
