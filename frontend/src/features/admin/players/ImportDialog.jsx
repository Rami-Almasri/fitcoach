import { useRef, useState } from 'react'
import {
  Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, LinearProgress, Stack, Switch, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Typography, alpha, useTheme,
} from '@mui/material'
import UploadFileRoundedIcon from '@mui/icons-material/UploadFileRounded'
import DownloadRoundedIcon from '@mui/icons-material/DownloadRounded'
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded'
import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../../app/ToastProvider'
import { formatBytes } from '../../../utils/files'
import { playersApi, saveBlobResponse } from '../api'

function Summary({ label, value, color }) {
  const theme = useTheme()
  const c = theme.palette[color].main
  return (
    <Box sx={{ flex: 1, p: 1.5, borderRadius: 3, bgcolor: alpha(c, 0.08), border: `1px solid ${alpha(c, 0.25)}` }}>
      <Typography variant="eyebrow" sx={{ color: c }}>{label}</Typography>
      <Typography variant="stat" className="fc-num" sx={{ display: 'block', fontSize: '2rem' }}>{value}</Typography>
    </Box>
  )
}

/** CSV import: template download, upload, dry-run toggle and a results report. */
export default function ImportDialog({ open, onClose }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const toast = useToast()
  const qc = useQueryClient()
  const input = useRef(null)
  const [file, setFile] = useState(null)
  const [dryRun, setDryRun] = useState(true)
  const [invites, setInvites] = useState(false)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  const reset = () => {
    setFile(null)
    setResult(null)
    setError(null)
    setDryRun(true)
    setInvites(false)
  }
  const template = async () => {
    try {
      saveBlobResponse(await playersApi.template(), 'players-import-template.csv')
    } catch (e) {
      toast.error(e)
    }
  }
  const run = async (dry = dryRun) => {
    setBusy(true)
    setError(null)
    try {
      const form = new FormData()
      form.append('file', file)
      form.append('dry_run', dry ? '1' : '0')
      form.append('send_invites', invites && !dry ? '1' : '0')
      const res = await playersApi.importCsv(form)
      setResult(res)
      if (!res?.dry_run) {
        qc.invalidateQueries({ queryKey: ['admin', 'players'] })
        toast.success(t('admin.import.done', { count: res?.created ?? 0 }))
      }
    } catch (e) {
      setError(e?.errors?.file?.[0] || e?.message)
    } finally {
      setBusy(false)
    }
  }
  const failed = result?.failed || []
  const skipped = result?.skipped_rows || []

  return (
    <Dialog open={open} onClose={busy ? undefined : onClose} fullWidth maxWidth="md" TransitionProps={{ onExited: reset }}>
      <DialogTitle>{t('admin.import.title')}</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2.5}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }} sx={{ p: 2, borderRadius: 3, bgcolor: theme.fc.surface.sunken }}>
            <Box sx={{ flex: 1 }}>
              <Typography variant="subtitle2">{t('admin.import.step1')}</Typography>
              <Typography variant="body2" color="text.secondary">{t('admin.import.step1Hint')}</Typography>
            </Box>
            <Button variant="outlined" color="inherit" startIcon={<DownloadRoundedIcon />} onClick={template}>{t('admin.import.template')}</Button>
          </Stack>
          <Box
            role="button"
            tabIndex={0}
            onClick={() => input.current?.click()}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && input.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              const f = e.dataTransfer.files?.[0]
              if (f) {
                setFile(f)
                setResult(null)
              }
            }}
            sx={{ p: 3, textAlign: 'center', borderRadius: 3, cursor: 'pointer', border: `2px dashed ${file ? theme.palette.primary.main : theme.fc.borderStrong}`, bgcolor: file ? alpha(theme.palette.primary.main, 0.05) : 'transparent', '&:focus-visible': { boxShadow: theme.fc.focusRing, outline: 'none' } }}
          >
            <UploadFileRoundedIcon sx={{ fontSize: 36, color: file ? 'primary.main' : 'text.secondary' }} />
            <Typography variant="subtitle2" sx={{ mt: 1 }}>{file ? file.name : t('admin.import.drop')}</Typography>
            <Typography variant="caption" color="text.secondary">{file ? formatBytes(file.size) : t('admin.import.dropHint')}</Typography>
            <input ref={input} type="file" accept=".csv,text/csv" hidden onChange={(e) => { setFile(e.target.files?.[0] || null); setResult(null); e.target.value = '' }} />
          </Box>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <FormControlLabel control={<Switch checked={dryRun} onChange={(e) => setDryRun(e.target.checked)} />} label={<Box><Typography variant="body2" sx={{ fontWeight: 600 }}>{t('admin.import.dryRun')}</Typography><Typography variant="caption" color="text.secondary">{t('admin.import.dryRunHint')}</Typography></Box>} />
            <FormControlLabel control={<Switch checked={invites} onChange={(e) => setInvites(e.target.checked)} disabled={dryRun} />} label={<Box><Typography variant="body2" sx={{ fontWeight: 600 }}>{t('admin.import.sendInvites')}</Typography><Typography variant="caption" color="text.secondary">{t('admin.import.sendInvitesHint')}</Typography></Box>} />
          </Stack>
          {busy && <LinearProgress />}
          {error && <Alert severity="error">{error}</Alert>}
          {result && (
            <Stack spacing={2}>
              <Alert severity={failed.length ? 'warning' : 'success'} icon={failed.length ? undefined : <CheckCircleRoundedIcon />}>
                {result.dry_run ? t('admin.import.dryRunResult') : t('admin.import.realResult')}
              </Alert>
              <Stack direction="row" spacing={1.5}>
                <Summary label={result.dry_run ? t('admin.import.wouldCreate') : t('admin.import.created')} value={result.created ?? 0} color="success" />
                <Summary label={t('admin.import.failed')} value={failed.length} color="error" />
                <Summary label={t('admin.import.skipped')} value={result.skipped ?? skipped.length} color="warning" />
              </Stack>
              {(failed.length > 0 || skipped.length > 0) && (
                <TableContainer sx={{ maxHeight: 280, border: `1px solid ${theme.fc.border}`, borderRadius: 2 }}>
                  <Table size="small" stickyHeader>
                    <TableHead>
                      <TableRow>
                        <TableCell>{t('admin.import.row')}</TableCell>
                        <TableCell>{t('common.status')}</TableCell>
                        <TableCell>{t('admin.import.details')}</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {failed.map((f) => (
                        <TableRow key={`f-${f.row}`}>
                          <TableCell className="fc-num">{f.row}</TableCell>
                          <TableCell><Chip size="small" color="error" label={t('admin.import.failed')} /></TableCell>
                          <TableCell>
                            {Object.entries(f.errors || {}).map(([k, msgs]) => (
                              <Typography key={k} variant="caption" sx={{ display: 'block' }}><b>{k}</b>: {(Array.isArray(msgs) ? msgs : [msgs]).join(' ')}</Typography>
                            ))}
                          </TableCell>
                        </TableRow>
                      ))}
                      {skipped.map((s) => (
                        <TableRow key={`s-${s.row}`}>
                          <TableCell className="fc-num">{s.row}</TableCell>
                          <TableCell><Chip size="small" color="warning" label={t('admin.import.skipped')} /></TableCell>
                          <TableCell><Typography variant="caption">{t(`admin.import.reasons.${s.reason}`, { defaultValue: s.reason })}</Typography></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Stack>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={onClose} disabled={busy}>{result && !result.dry_run ? t('common.close') : t('common.cancel')}</Button>
        {result?.dry_run && !failed.length ? (
          <Button variant="contained" disabled={busy || !file} onClick={() => { setDryRun(false); run(false) }}>{t('admin.import.runForReal')}</Button>
        ) : (
          <Button variant="contained" disabled={busy || !file} onClick={() => run()} startIcon={<UploadFileRoundedIcon />}>{dryRun ? t('admin.import.validate') : t('admin.import.import')}</Button>
        )}
      </DialogActions>
    </Dialog>
  )
}
