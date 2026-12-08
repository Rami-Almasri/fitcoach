import { useEffect, useRef, useState } from 'react'
import { Box, Button, CircularProgress, IconButton, InputAdornment, Stack, TextField, Tooltip, Typography, alpha, useTheme } from '@mui/material'
import LocalOfferRoundedIcon from '@mui/icons-material/LocalOfferRounded'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded'
import { useTranslation } from 'react-i18next'
import useFormat from '../../../hooks/useFormat'
import { couponValidateApi } from '../api'

/**
 * Coupon input with live server validation (`POST /coupons/validate`).
 * Re-validates automatically when the plan changes.
 *
 * @param {{ planId?: number|null, playerId?: number|null, value: object|null, onChange: (result: object|null) => void, disabled?: boolean, size?: 'small'|'medium' }} props
 *   `value` is the validate response `{ valid, code, discount, total, ... }` or null.
 */
export default function CouponField({ planId, playerId, value, onChange, disabled, size = 'medium' }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const { formatCurrency } = useFormat()
  const [code, setCode] = useState(value?.code || '')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const seq = useRef(0)

  const validate = async (c = code) => {
    const trimmed = c.trim().toUpperCase()
    if (!trimmed) return
    if (!planId) {
      setError(t('billing.couponField.pickPlan'))
      return
    }
    const my = ++seq.current
    setLoading(true)
    setError('')
    try {
      const res = await couponValidateApi({ code: trimmed, plan_id: planId, ...(playerId ? { player_id: playerId } : {}) })
      if (my !== seq.current) return
      onChange(res?.valid === false ? null : res)
      setCode(res?.code || trimmed)
    } catch (err) {
      if (my !== seq.current) return
      onChange(null)
      const first = err?.errors && Object.values(err.errors)[0]
      setError((Array.isArray(first) ? first[0] : first) || err?.message || '')
    } finally {
      if (my === seq.current) setLoading(false)
    }
  }

  // Plan or player changed → re-check the applied code against the new plan.
  useEffect(() => {
    if (value?.code && planId && Number(value.plan_id) !== Number(planId)) validate(value.code)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planId, playerId])

  const clear = () => {
    seq.current++
    setCode('')
    setError('')
    setLoading(false)
    onChange(null)
  }

  if (value?.code) {
    return (
      <Stack
        direction="row"
        alignItems="center"
        spacing={1.25}
        role="status"
        sx={{ px: 1.5, py: 1.1, borderRadius: 2.5, border: `1px solid ${alpha(theme.palette.success.main, 0.35)}`, bgcolor: alpha(theme.palette.success.main, 0.08) }}
      >
        <CheckCircleRoundedIcon sx={{ color: 'success.main' }} fontSize="small" />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {t('billing.couponField.valid', { code: value.code, discount: formatCurrency(value.discount, value.currency) })}
          </Typography>
        </Box>
        {!disabled && (
          <Tooltip title={t('billing.couponField.remove')}>
            <IconButton size="small" onClick={clear} aria-label={t('billing.couponField.remove')}>
              <CloseRoundedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        )}
      </Stack>
    )
  }

  return (
    <TextField
      fullWidth
      size={size}
      label={t('billing.couponField.label')}
      value={code}
      disabled={disabled}
      onChange={(e) => {
        setCode(e.target.value.toUpperCase().replace(/\s/g, ''))
        setError('')
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault()
          validate()
        }
      }}
      error={Boolean(error)}
      helperText={error || ' '}
      slotProps={{
        htmlInput: { maxLength: 40, autoCapitalize: 'characters', spellCheck: false, dir: 'ltr' },
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <LocalOfferRoundedIcon fontSize="small" sx={{ color: 'text.secondary' }} />
            </InputAdornment>
          ),
          endAdornment: (
            <InputAdornment position="end">
              <Button size="small" onClick={() => validate()} disabled={!code.trim() || loading || disabled} sx={{ minWidth: 72 }}>
                {loading ? <CircularProgress size={16} color="inherit" aria-label={t('billing.couponField.checking')} /> : t('billing.couponField.apply')}
              </Button>
            </InputAdornment>
          ),
        },
      }}
    />
  )
}
