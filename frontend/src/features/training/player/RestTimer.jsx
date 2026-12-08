import { useEffect, useRef, useState } from 'react'
import { Box, Button, IconButton, Paper, Slide, Stack, Tooltip, Typography, alpha, useTheme } from '@mui/material'
import { useTranslation } from 'react-i18next'
import PauseRoundedIcon from '@mui/icons-material/PauseRounded'
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded'
import VolumeUpRoundedIcon from '@mui/icons-material/VolumeUpRounded'
import VolumeOffRoundedIcon from '@mui/icons-material/VolumeOffRounded'
import { clock } from '../units'

const SOUND_KEY = 'fc_rest_sound'

function beep() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return
    const ctx = new Ctx()
    ;[0, 0.22, 0.44].forEach((offset, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.frequency.value = i === 2 ? 1046 : 784
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + offset)
      gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + offset + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + offset + 0.18)
      osc.connect(gain).connect(ctx.destination)
      osc.start(ctx.currentTime + offset)
      osc.stop(ctx.currentTime + offset + 0.2)
    })
    setTimeout(() => ctx.close(), 1000)
  } catch {
    /* audio unavailable */
  }
}

/**
 * Floating rest countdown. Uses an absolute end timestamp, so it stays accurate when the tab is throttled.
 * @param {{ seconds: number, startedAt: number }|null} props.timer  null hides the timer
 */
export default function RestTimer({ timer, step = 15, soundDefault = true, onDone, onClose }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const [endAt, setEndAt] = useState(null)
  const [pausedLeft, setPausedLeft] = useState(null)
  const [now, setNow] = useState(Date.now())
  const [total, setTotal] = useState(0)
  const [sound, setSound] = useState(() => {
    try {
      const v = localStorage.getItem(SOUND_KEY)
      return v === null ? soundDefault : v === '1'
    } catch {
      return soundDefault
    }
  })
  const fired = useRef(false)

  useEffect(() => {
    if (!timer) {
      setEndAt(null)
      setPausedLeft(null)
      return
    }
    fired.current = false
    setTotal(timer.seconds)
    setPausedLeft(null)
    setEndAt(timer.startedAt + timer.seconds * 1000)
  }, [timer])

  useEffect(() => {
    if (!endAt || pausedLeft !== null) return undefined
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [endAt, pausedLeft])

  const left = pausedLeft !== null ? pausedLeft : endAt ? Math.max(0, Math.ceil((endAt - now) / 1000)) : 0

  useEffect(() => {
    if (!endAt || pausedLeft !== null || left > 0 || fired.current) return
    fired.current = true
    if (sound) beep()
    try {
      navigator.vibrate?.([200, 100, 200])
    } catch {
      /* ignore */
    }
    onDone?.()
  }, [left, endAt, pausedLeft, sound, onDone])

  const adjust = (delta) => {
    if (pausedLeft !== null) {
      setPausedLeft((p) => Math.max(0, p + delta))
    } else {
      setEndAt((e) => Math.max(Date.now(), e + delta * 1000))
    }
    setTotal((tt) => Math.max(1, tt + delta))
  }
  const togglePause = () => {
    if (pausedLeft !== null) {
      setEndAt(Date.now() + pausedLeft * 1000)
      setPausedLeft(null)
    } else {
      setPausedLeft(left)
    }
  }
  const toggleSound = () => {
    setSound((s) => {
      try {
        localStorage.setItem(SOUND_KEY, s ? '0' : '1')
      } catch {
        /* ignore */
      }
      return !s
    })
  }

  const open = Boolean(timer)
  const pct = total > 0 ? left / total : 0
  const size = 76
  const r = (size - 8) / 2
  const c = 2 * Math.PI * r
  const color = left <= 5 ? theme.palette.warning.main : theme.palette.primary.main

  return (
    <Slide direction="up" in={open} mountOnEnter unmountOnExit>
      <Paper
        elevation={0}
        role="timer"
        aria-live="polite"
        aria-label={`${t('training.rest.title')} ${clock(left)}`}
        sx={{
          position: 'fixed',
          zIndex: (th) => th.zIndex.modal + 2,
          insetInline: 12,
          bottom: 'calc(12px + env(safe-area-inset-bottom))',
          mx: 'auto',
          maxWidth: 560,
          p: 1.5,
          borderRadius: 4,
          border: `1px solid ${alpha(color, 0.35)}`,
          bgcolor: alpha(theme.palette.background.paper, 0.92),
          backdropFilter: 'blur(16px)',
          boxShadow: `0 20px 50px ${alpha('#000', 0.45)}`,
        }}
      >
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Box sx={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
            <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }} aria-hidden>
              <circle cx={size / 2} cy={size / 2} r={r} stroke={alpha(color, 0.15)} strokeWidth={6} fill="none" />
              <circle
                cx={size / 2}
                cy={size / 2}
                r={r}
                stroke={color}
                strokeWidth={6}
                fill="none"
                strokeLinecap="round"
                strokeDasharray={c}
                strokeDashoffset={c * (1 - pct)}
                style={{ transition: 'stroke-dashoffset 0.25s linear' }}
              />
            </svg>
            <Typography variant="stat" dir="ltr" sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontSize: '1.15rem' }}>
              {clock(left)}
            </Typography>
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="eyebrow" color="text.secondary">{left === 0 ? t('training.rest.done') : t('training.rest.title')}</Typography>
            <Stack direction="row" spacing={0.75} sx={{ mt: 0.75 }}>
              <Button size="small" variant="outlined" onClick={() => adjust(-step)} sx={{ minWidth: 0, px: 1.25 }} dir="ltr">−{step}s</Button>
              <Button size="small" variant="outlined" onClick={() => adjust(step)} sx={{ minWidth: 0, px: 1.25 }} dir="ltr">+{step}s</Button>
              <Tooltip title={pausedLeft !== null ? t('training.rest.resume') : t('training.rest.pause')}>
                <IconButton size="small" onClick={togglePause} aria-label={pausedLeft !== null ? t('training.rest.resume') : t('training.rest.pause')}>
                  {pausedLeft !== null ? <PlayArrowRoundedIcon /> : <PauseRoundedIcon />}
                </IconButton>
              </Tooltip>
              <Tooltip title={t('training.rest.sound')}>
                <IconButton size="small" onClick={toggleSound} aria-pressed={sound} aria-label={t('training.rest.sound')}>
                  {sound ? <VolumeUpRoundedIcon fontSize="small" /> : <VolumeOffRoundedIcon fontSize="small" />}
                </IconButton>
              </Tooltip>
            </Stack>
          </Box>
          <Button variant="contained" onClick={onClose} sx={{ borderRadius: 999, fontWeight: 800, flexShrink: 0 }}>
            {t('training.rest.skip')}
          </Button>
        </Stack>
      </Paper>
    </Slide>
  )
}
