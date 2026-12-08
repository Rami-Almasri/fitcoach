import { useEffect, useMemo, useRef, useState } from 'react'
import { Box, IconButton, InputBase, Stack, Tooltip, Typography, alpha, useTheme } from '@mui/material'
import AttachFileRoundedIcon from '@mui/icons-material/AttachFileRounded'
import SendRoundedIcon from '@mui/icons-material/SendRounded'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import InsertDriveFileRoundedIcon from '@mui/icons-material/InsertDriveFileRounded'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../app/ToastProvider'
import { flipInRtl } from '../../components/rtl'

const MAX_FILES = 5
const MAX_BYTES = 10 * 1024 * 1024
const ACCEPT = 'image/jpeg,image/png,image/webp,image/gif,application/pdf'

/**
 * Message composer: multiline (Enter sends, Shift+Enter newline), attachments with previews, edit mode.
 * `onSend({ body, files })` is fire-and-forget (the thread handles optimistic state).
 */
export default function Composer({ onSend, editing, onCancelEdit, onSaveEdit, disabled, autoFocusKey }) {
  const { t } = useTranslation()
  const toast = useToast()
  const theme = useTheme()
  const [text, setText] = useState('')
  const [files, setFiles] = useState([])
  const inputRef = useRef(null)
  const fileRef = useRef(null)
  const previews = useMemo(() => files.map((f) => ({ file: f, url: f.type.startsWith('image/') ? URL.createObjectURL(f) : null })), [files])
  useEffect(() => () => previews.forEach((p) => p.url && URL.revokeObjectURL(p.url)), [previews])

  useEffect(() => {
    if (editing) {
      setText(editing.body || '')
      setFiles([])
      inputRef.current?.focus()
    }
  }, [editing])
  useEffect(() => {
    setText('')
    setFiles([])
    if (window.matchMedia('(pointer: fine)').matches) inputRef.current?.focus()
  }, [autoFocusKey])

  const addFiles = (list) => {
    const next = [...files]
    Array.from(list).forEach((f) => {
      if (next.length >= MAX_FILES) return toast.warning(t('messaging.maxAttachments'))
      if (!ACCEPT.split(',').includes(f.type)) return toast.warning(t('messaging.fileType', { name: f.name }))
      if (f.size > MAX_BYTES) return toast.warning(t('messaging.fileTooLarge', { name: f.name }))
      next.push(f)
    })
    setFiles(next)
  }

  const canSend = !disabled && (text.trim().length > 0 || (!editing && files.length > 0))
  const submit = () => {
    if (!canSend) return
    if (editing) onSaveEdit(editing, text.trim())
    else onSend({ body: text.trim(), files })
    setText('')
    setFiles([])
  }
  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      submit()
    }
    if (e.key === 'Escape' && editing) onCancelEdit()
  }

  return (
    <Box sx={{ p: { xs: 1, md: 1.5 }, borderTop: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' }}>
      {editing && (
        <Stack direction="row" alignItems="center" spacing={1} sx={{ px: 1, pb: 0.75, color: 'primary.main' }}>
          <EditRoundedIcon sx={{ fontSize: 16 }} />
          <Typography variant="caption" sx={{ fontWeight: 700, flex: 1 }}>{t('messaging.editing')}</Typography>
          <IconButton size="small" onClick={onCancelEdit} aria-label={t('messaging.cancel')}><CloseRoundedIcon fontSize="small" /></IconButton>
        </Stack>
      )}
      {previews.length > 0 && (
        <Stack direction="row" spacing={1} sx={{ px: 0.5, pb: 1, overflowX: 'auto' }}>
          {previews.map((p, i) => (
            <Box key={i} sx={{ position: 'relative', flexShrink: 0 }}>
              {p.url ? (
                <Box component="img" src={p.url} alt={p.file.name} sx={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 2, border: '1px solid', borderColor: 'divider' }} />
              ) : (
                <Stack alignItems="center" justifyContent="center" sx={{ width: 64, height: 64, borderRadius: 2, border: '1px solid', borderColor: 'divider', bgcolor: 'action.hover', p: 0.5 }}>
                  <InsertDriveFileRoundedIcon />
                  <Typography noWrap sx={{ fontSize: 9, maxWidth: 56 }}>{p.file.name}</Typography>
                </Stack>
              )}
              <IconButton size="small" aria-label={t('messaging.discard')} onClick={() => setFiles(files.filter((_, j) => j !== i))} sx={{ position: 'absolute', top: -6, insetInlineEnd: -6, bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider', p: 0.25, '&:hover': { bgcolor: 'background.paper' } }}>
                <CloseRoundedIcon sx={{ fontSize: 14 }} />
              </IconButton>
            </Box>
          ))}
        </Stack>
      )}
      <Stack direction="row" alignItems="flex-end" spacing={0.5}>
        {!editing && (
          <>
            <input ref={fileRef} type="file" hidden multiple accept={ACCEPT} onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} />
            <Tooltip title={t('messaging.attach')}>
              <span>
                <IconButton onClick={() => fileRef.current?.click()} disabled={disabled || files.length >= MAX_FILES} aria-label={t('messaging.attach')}>
                  <AttachFileRoundedIcon />
                </IconButton>
              </span>
            </Tooltip>
          </>
        )}
        <InputBase
          inputRef={inputRef}
          multiline
          maxRows={6}
          fullWidth
          value={text}
          disabled={disabled}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={t('messaging.typeMessage')}
          inputProps={{ 'aria-label': t('messaging.typeMessage'), maxLength: 5000, enterKeyHint: 'send' }}
          sx={{ px: 1.75, py: 1, borderRadius: 5, bgcolor: theme.palette.mode === 'dark' ? alpha('#fff', 0.06) : alpha('#0A0C0F', 0.05), fontSize: 15, lineHeight: 1.45 }}
        />
        <Tooltip title={t('messaging.send')}>
          <span>
            <IconButton
              onClick={submit}
              disabled={!canSend}
              aria-label={t('messaging.send')}
              sx={{ bgcolor: 'primary.main', color: theme.fc.brand.primaryContrast, width: 40, height: 40, '&:hover': { bgcolor: 'primary.dark' }, '&.Mui-disabled': { bgcolor: 'action.disabledBackground' } }}
            >
              <SendRoundedIcon fontSize="small" sx={flipInRtl} />
            </IconButton>
          </span>
        </Tooltip>
      </Stack>
    </Box>
  )
}
