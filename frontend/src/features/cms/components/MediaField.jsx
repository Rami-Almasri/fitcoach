import { useRef, useState } from 'react'
import { Box, Button, CircularProgress, FormHelperText, Stack, Typography, alpha, useTheme } from '@mui/material'
import { Controller } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import CloudUploadRoundedIcon from '@mui/icons-material/CloudUploadRounded'
import ImageRoundedIcon from '@mui/icons-material/ImageRounded'
import { useToast } from '../../../app/ToastProvider'
import { uploadMedia } from '../api'

const isVideo = (url, kind) => kind === 'video' || /\.(mp4|webm|mov|m4v)(\?|$)/i.test(url || '')

/**
 * Media picker bound to a media id: uploads to `POST /media` (public, collection `cms`) and stores the returned id.
 * @param {{ name: string, label?: string, previewUrl?: string|null, accept?: string, required?: boolean, aspect?: string }} props
 */
export default function MediaField({ name, control, label, previewUrl, accept = 'image/*', required, aspect = '16 / 9', onUploaded }) {
  const theme = useTheme()
  const { t } = useTranslation()
  const toast = useToast()
  const input = useRef(null)
  const [busy, setBusy] = useState(false)
  const [local, setLocal] = useState(null)
  return (
    <Controller
      name={name}
      control={control}
      rules={required ? { required: t('form.required', { defaultValue: 'Required' }) } : undefined}
      render={({ field, fieldState }) => {
        const url = local?.id === field.value ? local.url : field.value ? previewUrl : null
        const pick = async (file) => {
          if (!file) return
          setBusy(true)
          try {
            const media = await uploadMedia(file)
            setLocal({ id: media.id, url: media.thumbnail_url || media.url, kind: media.kind })
            field.onChange(media.id)
            onUploaded?.(media)
          } catch (e) {
            toast.error(e)
          } finally {
            setBusy(false)
            if (input.current) input.current.value = ''
          }
        }
        return (
          <Box>
            {label && (
              <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.75 }}>
                {label}
                {required && ' *'}
              </Typography>
            )}
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }}>
              <Box
                sx={{
                  position: 'relative',
                  width: { xs: '100%', sm: 168 },
                  aspectRatio: aspect,
                  borderRadius: 2,
                  overflow: 'hidden',
                  flexShrink: 0,
                  display: 'grid',
                  placeItems: 'center',
                  border: `1px dashed ${fieldState.error ? theme.palette.error.main : theme.fc.borderStrong}`,
                  bgcolor: alpha(theme.palette.text.primary, 0.04),
                  color: 'text.secondary',
                }}
              >
                {busy ? (
                  <CircularProgress size={24} />
                ) : url ? (
                  isVideo(url, local?.kind) ? <Box component="video" src={url} muted sx={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <Box component="img" src={url} alt="" sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : field.value ? (
                  <Typography variant="caption" sx={{ fontWeight: 700 }}>
                    {t('cms.media.current', { id: field.value })}
                  </Typography>
                ) : (
                  <ImageRoundedIcon />
                )}
              </Box>
              <Stack direction="row" spacing={1}>
                <Button size="small" variant="outlined" startIcon={<CloudUploadRoundedIcon />} disabled={busy} onClick={() => input.current?.click()}>
                  {busy ? t('cms.media.uploading') : field.value ? t('cms.media.replace') : t('cms.media.upload')}
                </Button>
                {field.value ? (
                  <Button size="small" color="error" disabled={busy} onClick={() => field.onChange('')}>
                    {t('cms.media.remove')}
                  </Button>
                ) : null}
              </Stack>
              <input ref={input} type="file" hidden accept={accept} onChange={(e) => pick(e.target.files?.[0])} aria-label={label} />
            </Stack>
            {fieldState.error && <FormHelperText error>{fieldState.error.message}</FormHelperText>}
          </Box>
        )
      }}
    />
  )
}
