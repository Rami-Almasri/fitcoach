import { memo, useState } from 'react'
import { Box, ButtonBase, CircularProgress, IconButton, LinearProgress, Menu, MenuItem, Stack, Typography, alpha, useTheme } from '@mui/material'
import MoreHorizRoundedIcon from '@mui/icons-material/MoreHorizRounded'
import DoneAllRoundedIcon from '@mui/icons-material/DoneAllRounded'
import DoneRoundedIcon from '@mui/icons-material/DoneRounded'
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded'
import InsertDriveFileRoundedIcon from '@mui/icons-material/InsertDriveFileRounded'
import BlockRoundedIcon from '@mui/icons-material/BlockRounded'
import { useTranslation } from 'react-i18next'
import UserAvatar from '../../components/display/UserAvatar'
import useFormat from '../../hooks/useFormat'
import Linkified from './linkify'

function formatSize(bytes) {
  if (!bytes) return ''
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

function Attachments({ items, mine }) {
  const { t } = useTranslation()
  if (!items?.length) return null
  const images = items.filter((a) => a.kind === 'image' || a.mime_type?.startsWith('image/') || a.previewUrl)
  const files = items.filter((a) => !images.includes(a))
  return (
    <Stack spacing={0.75} sx={{ mb: 0.5 }}>
      {images.length > 0 && (
        <Box sx={{ display: 'grid', gap: 0.5, gridTemplateColumns: images.length === 1 ? '1fr' : 'repeat(2, 1fr)' }}>
          {images.map((a, i) => (
            <ButtonBase key={a.id ?? i} component="a" href={a.url || a.previewUrl} target="_blank" rel="noopener noreferrer" aria-label={t('messaging.openImage')} sx={{ borderRadius: 2, overflow: 'hidden', display: 'block', lineHeight: 0 }}>
              <Box component="img" src={a.thumbnail_url || a.url || a.previewUrl} alt={a.original_name || ''} loading="lazy" sx={{ width: '100%', maxHeight: images.length === 1 ? 280 : 140, minHeight: 80, objectFit: 'cover', display: 'block', bgcolor: 'action.hover' }} />
            </ButtonBase>
          ))}
        </Box>
      )}
      {files.map((a, i) => (
        <ButtonBase key={a.id ?? i} component="a" href={a.url} target="_blank" rel="noopener noreferrer" sx={{ justifyContent: 'flex-start', gap: 1, p: 1, borderRadius: 2, textAlign: 'start', bgcolor: mine ? 'rgba(255,255,255,.14)' : 'action.hover' }}>
          <InsertDriveFileRoundedIcon fontSize="small" />
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" noWrap sx={{ fontWeight: 600, maxWidth: 200 }}>{a.original_name || t('messaging.file')}</Typography>
            <Typography variant="caption" sx={{ opacity: 0.75 }}>{formatSize(a.size)}</Typography>
          </Box>
        </ButtonBase>
      ))}
    </Stack>
  )
}

/**
 * One message bubble. `first`/`last` describe its position inside a cluster of
 * consecutive messages by the same sender. `receipt` is `'seen'|'sent'|null`.
 */
function MessageBubble({ message, first, last, showSender, receipt, seenLabel, onEdit, onDelete, onRetry, onDiscard, onCopy }) {
  const { t } = useTranslation()
  const { formatTime } = useFormat()
  const theme = useTheme()
  const [anchor, setAnchor] = useState(null)
  const mine = message.is_mine
  const pending = Boolean(message.localId)
  const failed = message.status === 'failed'
  const deleted = message.is_deleted
  const brand = theme.fc.brand
  const bg = mine ? brand.primary : theme.palette.mode === 'dark' ? alpha('#fff', 0.08) : alpha('#0A0C0F', 0.06)
  const color = mine ? brand.primaryContrast : 'text.primary'
  const r = 18
  const small = 6
  // Logical radii: the tail sits on the sender side and flips automatically in RTL.
  const radii = mine
    ? { borderStartStartRadius: r, borderStartEndRadius: first ? r : small, borderEndStartRadius: r, borderEndEndRadius: last ? small : small }
    : { borderStartStartRadius: first ? r : small, borderStartEndRadius: r, borderEndStartRadius: last ? small : small, borderEndEndRadius: r }
  const canAct = mine && !pending && !deleted

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: mine ? 'flex-end' : 'flex-start', mt: first ? 1.5 : 0.25, '&:hover .msg-actions, &:focus-within .msg-actions': { opacity: 1 } }}>
      {showSender && first && !mine && (
        <Typography variant="caption" color="text.secondary" sx={{ mb: 0.25, fontWeight: 600, marginInlineStart: '44px' }}>
          {message.sender?.name}
        </Typography>
      )}
      <Stack direction="row" spacing={1} alignItems="flex-end" sx={{ maxWidth: { xs: '88%', md: '72%' }, flexDirection: mine ? 'row-reverse' : 'row', gap: 1 }}>
        {!mine && (
          <Box sx={{ width: 32, flexShrink: 0 }}>{last && <UserAvatar name={message.sender?.name} src={message.sender?.avatar_url} size={32} />}</Box>
        )}
        <Box
          sx={{
            position: 'relative', minWidth: 0, px: 1.5, py: 1, bgcolor: deleted ? 'transparent' : bg, color,
            border: deleted ? '1px dashed' : 'none', borderColor: 'divider', opacity: pending && !failed ? 0.72 : 1,
            outline: failed ? `1px solid ${theme.palette.error.main}` : 'none', ...radii,
          }}
        >
          {deleted ? (
            <Stack direction="row" spacing={0.75} alignItems="center" sx={{ color: 'text.secondary' }}>
              <BlockRoundedIcon sx={{ fontSize: 16 }} />
              <Typography variant="body2" sx={{ fontStyle: 'italic' }}>{t('messaging.deleted')}</Typography>
            </Stack>
          ) : (
            <>
              <Attachments items={message.attachments} mine={mine} />
              {message.body && (
                <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', lineHeight: 1.5 }}>
                  <Linkified text={message.body} />
                </Typography>
              )}
              {pending && message.progress != null && message.progress < 100 && !failed && (
                <LinearProgress variant="determinate" value={message.progress} sx={{ mt: 0.75, height: 3, borderRadius: 2, bgcolor: 'rgba(255,255,255,.25)', '& .MuiLinearProgress-bar': { bgcolor: 'currentColor' } }} aria-label={t('messaging.uploading', { percent: message.progress })} />
              )}
            </>
          )}
          {last && (
            <Stack direction="row" spacing={0.5} alignItems="center" justifyContent="flex-end" sx={{ mt: 0.25, opacity: 0.75 }}>
              {message.edited_at && !deleted && <Typography sx={{ fontSize: 10.5 }}>{t('messaging.edited')}</Typography>}
              <Typography className="fc-num" sx={{ fontSize: 10.5 }}>{formatTime(message.created_at)}</Typography>
              {mine && !deleted && !pending && (receipt === 'seen' ? <DoneAllRoundedIcon sx={{ fontSize: 14 }} aria-label={t('messaging.seen')} /> : <DoneRoundedIcon sx={{ fontSize: 14 }} aria-label={t('messaging.delivered')} />)}
              {pending && !failed && <CircularProgress size={10} color="inherit" aria-label={t('messaging.sending')} />}
            </Stack>
          )}
        </Box>
        {canAct && (
          <IconButton className="msg-actions" size="small" aria-label={t('common.more', { defaultValue: 'More' })} onClick={(e) => setAnchor(e.currentTarget)} sx={{ opacity: { xs: 0.6, md: 0 }, transition: 'opacity .15s' }}>
            <MoreHorizRoundedIcon fontSize="small" />
          </IconButton>
        )}
      </Stack>
      {failed && (
        <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.5, color: 'error.main' }}>
          <ErrorOutlineRoundedIcon sx={{ fontSize: 16 }} />
          <Typography variant="caption">{t('messaging.failed')}</Typography>
          <ButtonBase onClick={() => onRetry(message)} sx={{ typography: 'caption', fontWeight: 700, textDecoration: 'underline' }}>{t('messaging.retry')}</ButtonBase>
          <ButtonBase onClick={() => onDiscard(message)} sx={{ typography: 'caption', color: 'text.secondary' }}>{t('messaging.discard')}</ButtonBase>
        </Stack>
      )}
      {seenLabel && last && mine && !pending && (
        <Typography variant="caption" color="text.secondary" sx={{ mt: 0.25 }}>{seenLabel}</Typography>
      )}
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
        {message.body && <MenuItem onClick={() => { setAnchor(null); onEdit(message) }}>{t('messaging.edit')}</MenuItem>}
        {message.body && <MenuItem onClick={() => { setAnchor(null); onCopy(message) }}>{t('messaging.copy')}</MenuItem>}
        <MenuItem sx={{ color: 'error.main' }} onClick={() => { setAnchor(null); onDelete(message) }}>{t('messaging.delete')}</MenuItem>
      </Menu>
    </Box>
  )
}

export default memo(MessageBubble)
