import { useEffect, useMemo, useRef, useState } from 'react'
import { Box, Button, FormHelperText, IconButton, Stack, Tooltip, Typography, alpha, useTheme } from '@mui/material'
import AddPhotoAlternateRoundedIcon from '@mui/icons-material/AddPhotoAlternateRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import UploadFileRoundedIcon from '@mui/icons-material/UploadFileRounded'
import InsertDriveFileRoundedIcon from '@mui/icons-material/InsertDriveFileRounded'
import { Controller } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { formatBytes, isFileLike, matchesAccept } from '../../utils/files'
import { useFieldControl, useRules } from './shared'

function useObjectUrl(value) {
  const url = useMemo(() => (isFileLike(value) ? URL.createObjectURL(value) : null), [value])
  useEffect(() => () => url && URL.revokeObjectURL(url), [url])
  return url
}

function DropZone({ accept, maxSize, onFile, onError, children, label, sx }) {
  const { t, i18n } = useTranslation()
  const theme = useTheme()
  const inputRef = useRef(null)
  const [over, setOver] = useState(false)
  const handle = (file) => {
    if (!file) return
    if (!matchesAccept(file, accept)) return onError(t('form.fileTypeInvalid'))
    if (maxSize && file.size > maxSize) return onError(t('form.fileTooLarge', { size: formatBytes(maxSize, i18n.language) }))
    onError(null)
    onFile(file)
  }
  return (
    <Box
      role="button"
      tabIndex={0}
      aria-label={label}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), inputRef.current?.click())}
      onDragOver={(e) => {
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        handle(e.dataTransfer.files?.[0])
      }}
      sx={{
        cursor: 'pointer',
        borderRadius: 3,
        border: `1.5px dashed ${over ? theme.fc.brand.primary : theme.fc.borderStrong}`,
        bgcolor: over ? alpha(theme.fc.brand.primary, 0.06) : theme.fc.surface.sunken,
        transition: 'all .15s',
        '&:hover': { borderColor: theme.palette.text.secondary },
        '&:focus-visible': { outline: 'none', boxShadow: theme.fc.focusRing },
        ...sx,
      }}
    >
      <input ref={inputRef} type="file" hidden accept={Array.isArray(accept) ? accept.join(',') : accept} onChange={(e) => (handle(e.target.files?.[0]), (e.target.value = ''))} />
      {children}
    </Box>
  )
}

/**
 * RHF-bound image upload with preview, drag & drop and client-side MIME/size checks.
 * Value: a `File` (new upload), a URL string (existing image) or null (removed).
 * The resource factory sends multipart automatically when the payload contains a File.
 *
 * @param {{ name: string, control?: object, label?: React.ReactNode, accept?: string, maxSize?: number (bytes, default 5MB),
 *   aspect?: string (CSS aspect-ratio, e.g. '1 / 1', '16 / 9'), shape?: 'rounded'|'circle', helperText?: React.ReactNode, required?: boolean, rules?: object }} props
 */
export default function FormImageUpload({ name, control, label, accept = 'image/png,image/jpeg,image/webp,image/svg+xml', maxSize = 5 * 1024 * 1024, aspect = '16 / 9', shape = 'rounded', helperText, required, rules }) {
  const c = useFieldControl(control)
  const r = useRules(rules, required)
  return <Controller name={name} control={c} rules={r} render={({ field, fieldState }) => <ImageUploadInner field={field} fieldState={fieldState} label={label} accept={accept} maxSize={maxSize} aspect={aspect} shape={shape} helperText={helperText} />} />
}

function ImageUploadInner({ field, fieldState, label, accept, maxSize, aspect, shape, helperText }) {
  const { t, i18n } = useTranslation()
  const [err, setErr] = useState(null)
  const objectUrl = useObjectUrl(field.value)
  const src = objectUrl || (typeof field.value === 'string' && field.value ? field.value : null)
  const circle = shape === 'circle'
  return (
    <Box>
      {label && (
        <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>
          {label}
        </Typography>
      )}
      <Stack direction={circle ? 'row' : 'column'} spacing={2} alignItems={circle ? 'center' : 'stretch'}>
        <DropZone accept={accept} maxSize={maxSize} onFile={field.onChange} onError={setErr} label={t('form.dropImage')} sx={{ aspectRatio: circle ? '1 / 1' : aspect, width: circle ? 112 : '100%', maxWidth: circle ? 112 : 520, borderRadius: circle ? '50%' : 3, overflow: 'hidden', position: 'relative', flexShrink: 0 }}>
          {src ? (
            <Box component="img" src={src} alt="" sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
          ) : (
            <Stack alignItems="center" justifyContent="center" spacing={0.75} sx={{ height: '100%', p: 2, textAlign: 'center', color: 'text.secondary' }}>
              <AddPhotoAlternateRoundedIcon />
              {!circle && (
                <>
                  <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary' }}>
                    {t('form.dropImage')}
                  </Typography>
                  <Typography variant="caption">{t('form.maxSize', { size: formatBytes(maxSize, i18n.language) })}</Typography>
                </>
              )}
            </Stack>
          )}
        </DropZone>
        {(src || circle) && (
          <Stack direction="row" spacing={1} alignItems="center">
            {circle && (
              <Typography variant="caption" color="text.secondary" sx={{ maxWidth: 200 }}>
                {t('form.maxSize', { size: formatBytes(maxSize, i18n.language) })}
              </Typography>
            )}
            {src && (
              <Tooltip title={t('common.remove')}>
                <IconButton size="small" color="error" onClick={() => field.onChange(null)} aria-label={t('common.remove')}>
                  <DeleteOutlineRoundedIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
          </Stack>
        )}
      </Stack>
      {(err || fieldState.error || helperText) && <FormHelperText error={Boolean(err || fieldState.error)}>{err || fieldState.error?.message || helperText}</FormHelperText>}
    </Box>
  )
}

/**
 * RHF-bound generic file upload (single file). Value: File | existing `{ name, url, size }` | null.
 * @param {{ name: string, control?: object, label?: React.ReactNode, accept?: string, maxSize?: number, helperText?: React.ReactNode, required?: boolean, rules?: object }} props
 */
export function FormFileUpload({ name, control, label, accept, maxSize = 10 * 1024 * 1024, helperText, required, rules }) {
  const c = useFieldControl(control)
  const r = useRules(rules, required)
  const { t, i18n } = useTranslation()
  const [err, setErr] = useState(null)
  return (
    <Controller
      name={name}
      control={c}
      rules={r}
      render={({ field, fieldState }) => {
        const v = field.value
        const fileName = isFileLike(v) ? v.name : v?.name || (typeof v === 'string' ? v.split('/').pop() : null)
        const size = isFileLike(v) ? v.size : v?.size
        return (
          <Box>
            {label && (
              <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>
                {label}
              </Typography>
            )}
            {fileName ? (
              <Stack direction="row" alignItems="center" spacing={1.5} sx={{ p: 1.5, borderRadius: 3, border: 1, borderColor: 'divider' }}>
                <InsertDriveFileRoundedIcon color="primary" />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                    {fileName}
                  </Typography>
                  {size ? <Typography variant="caption" color="text.secondary">{formatBytes(size, i18n.language)}</Typography> : null}
                </Box>
                <IconButton size="small" color="error" onClick={() => field.onChange(null)} aria-label={t('common.remove')}>
                  <DeleteOutlineRoundedIcon fontSize="small" />
                </IconButton>
              </Stack>
            ) : (
              <DropZone accept={accept} maxSize={maxSize} onFile={field.onChange} onError={setErr} label={t('form.dropFile')} sx={{ p: 2.5 }}>
                <Stack direction="row" spacing={1.5} alignItems="center">
                  <UploadFileRoundedIcon sx={{ color: 'text.secondary' }} />
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {t('form.dropFile')}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {t('form.maxSize', { size: formatBytes(maxSize, i18n.language) })}
                    </Typography>
                  </Box>
                  <Button size="small" variant="outlined" color="inherit" tabIndex={-1}>
                    {t('form.browse')}
                  </Button>
                </Stack>
              </DropZone>
            )}
            {(err || fieldState.error || helperText) && <FormHelperText error={Boolean(err || fieldState.error)}>{err || fieldState.error?.message || helperText}</FormHelperText>}
          </Box>
        )
      }}
    />
  )
}
