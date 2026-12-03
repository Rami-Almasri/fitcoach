import { useMemo, useState } from 'react'
import {
  Box, Button, Card, Checkbox, Collapse, Divider, IconButton, ListItemIcon, ListItemText, Menu, MenuItem, Stack, Table, TableBody,
  TableCell, TableContainer, TableHead, TablePagination, TableRow, TableSortLabel, Tooltip, Typography, alpha, useMediaQuery, useTheme,
  Badge, Checkbox as MenuCheckbox,
} from '@mui/material'
import MoreVertRoundedIcon from '@mui/icons-material/MoreVertRounded'
import ViewColumnRoundedIcon from '@mui/icons-material/ViewColumnRounded'
import DensityMediumRoundedIcon from '@mui/icons-material/DensityMediumRounded'
import DensitySmallRoundedIcon from '@mui/icons-material/DensitySmallRounded'
import TuneRoundedIcon from '@mui/icons-material/TuneRounded'
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import useServerTable from './useServerTable'
import FilterBar, { SearchInput } from './FilterBar'
import { TableSkeleton } from '../feedback/LoadingState'
import EmptyState from '../feedback/EmptyState'
import ErrorState from '../feedback/ErrorState'
import { useConfirm } from '../../app/ConfirmProvider'
import { useToast } from '../../app/ToastProvider'
import { STORAGE_KEYS, storageGet, storageSet } from '../../utils/storage'

const colKey = (c) => c.key || c.field

function RowActionsMenu({ row, actions }) {
  const { t } = useTranslation()
  const confirm = useConfirm()
  const toast = useToast()
  const [anchor, setAnchor] = useState(null)
  const list = (actions || []).filter((a) => a && !a.hidden)
  if (!list.length) return null
  const run = async (a) => {
    setAnchor(null)
    if (a.confirm) {
      const opts = typeof a.confirm === 'object' ? a.confirm : { destructive: a.color === 'error' }
      if (!(await confirm(opts))) return
    }
    try {
      await a.onClick?.(row)
    } catch (err) {
      toast.error(err)
    }
  }
  return (
    <>
      <IconButton
        size="small"
        aria-label={t('table.rowActions')}
        aria-haspopup="menu"
        onClick={(e) => {
          e.stopPropagation()
          setAnchor(e.currentTarget)
        }}
      >
        <MoreVertRoundedIcon fontSize="small" />
      </IconButton>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)} onClick={(e) => e.stopPropagation()} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
        {list.map((a, i) => [
          a.divider && i > 0 ? <Divider key={`d-${a.key || i}`} /> : null,
          <MenuItem key={a.key || i} onClick={() => run(a)} disabled={a.disabled} sx={a.color === 'error' ? { color: 'error.main' } : undefined}>
            {a.icon && <ListItemIcon sx={{ color: 'inherit' }}>{a.icon}</ListItemIcon>}
            <ListItemText>{a.label}</ListItemText>
          </MenuItem>,
        ])}
      </Menu>
    </>
  )
}

/**
 * Server-side data table.
 *
 * @param {object} props
 * @param {unknown[]} props.queryKey                 React Query key prefix, e.g. ['admin','gyms'] (invalidate it after mutations).
 * @param {(params: object, ctx: {signal}) => Promise<{data: any[], meta: {total, current_page, last_page, per_page}}>} props.fetcher
 *   Usually `gymsApi.list`. Receives `{ page, per_page, sort, search, filter: {...}, ...extraParams }`.
 * @param {{ field: string, key?: string, headerName: React.ReactNode, sortable?: boolean, sortField?: string,
 *   render?: (row) => React.ReactNode, hideOnMobile?: boolean, width?: number|string, align?: 'left'|'right'|'center',
 *   hideable?: boolean, defaultHidden?: boolean, primary?: boolean }[]} props.columns
 *   `primary: true` marks the column used as card title on mobile (defaults to the first column).
 * @param {object[]} [props.filters]                 Filter configs — see FilterControl / README.
 * @param {{ key: string, label: string, icon?: React.ReactNode, color?: string,
 *   confirm?: boolean|object, onAction: (ids: any[], rows: object[]) => Promise<any> }[]} [props.bulkActions]
 * @param {(row) => { key: string, label: string, icon?, onClick: (row) => any, color?: 'error', hidden?, disabled?, confirm?, divider? }[]} [props.rowActions]
 * @param {(row) => void} [props.onRowClick]
 * @param {React.ReactNode} [props.toolbarActions]   Buttons at the end of the toolbar (e.g. "New gym").
 * @param {string} [props.title]
 * @param {boolean} [props.searchable=true]
 * @param {string} [props.searchPlaceholder]
 * @param {string} [props.defaultSort]               e.g. '-created_at'
 * @param {number} [props.defaultPerPage=20]
 * @param {number[]} [props.perPageOptions]
 * @param {(row) => any} [props.getRowId]            Defaults to row.id.
 * @param {{ title?, description?, action?, icon? }} [props.emptyState]
 * @param {boolean} [props.syncUrl=true]
 * @param {string} [props.urlKey]
 * @param {object} [props.extraParams]
 * @param {(row) => React.ReactNode} [props.renderMobileCard]  Custom xs card.
 * @param {object} [props.table]                     Pass an external `useServerTable()` result to control state.
 */
export default function DataTable({
  queryKey,
  fetcher,
  columns,
  filters = [],
  bulkActions = [],
  rowActions,
  onRowClick,
  toolbarActions,
  title,
  searchable = true,
  searchPlaceholder,
  defaultSort = '',
  defaultPerPage = 20,
  perPageOptions = [10, 20, 50, 100],
  getRowId = (r) => r.id,
  emptyState,
  syncUrl = true,
  urlKey,
  extraParams,
  renderMobileCard,
  table: externalTable,
  sx,
}) {
  const { t } = useTranslation()
  const theme = useTheme()
  const isXs = useMediaQuery(theme.breakpoints.down('sm'))
  const confirm = useConfirm()
  const toast = useToast()
  const qc = useQueryClient()
  const internalTable = useServerTable({ filters, defaultSort, defaultPerPage, syncUrl, urlKey, extraParams })
  const tbl = externalTable || internalTable

  const prefKey = `fc_table_${(queryKey || []).join('_')}`
  const [hidden, setHidden] = useState(() => {
    try {
      const saved = JSON.parse(storageGet(`${prefKey}_cols`) || 'null')
      if (Array.isArray(saved)) return saved
    } catch {
      /* ignore */
    }
    return columns.filter((c) => c.defaultHidden).map(colKey)
  })
  const [dense, setDense] = useState(() => storageGet(`${prefKey}_dense`) === '1')
  const [selected, setSelected] = useState([])
  const [colAnchor, setColAnchor] = useState(null)
  const [showFilters, setShowFilters] = useState(() => tbl.activeFilterCount > 0)
  const [bulkBusy, setBulkBusy] = useState(false)

  const query = useQuery({
    queryKey: [...queryKey, 'list', tbl.params],
    queryFn: ({ signal }) => fetcher(tbl.params, { signal }),
    placeholderData: keepPreviousData,
  })

  const rows = query.data?.data || []
  const meta = query.data?.meta || {}
  const total = Number(meta.total ?? rows.length)
  const visibleCols = columns.filter((c) => !hidden.includes(colKey(c)))
  const selectable = bulkActions.length > 0
  const hasRowActions = typeof rowActions === 'function'
  const pageIds = rows.map(getRowId)
  const allOnPage = pageIds.length > 0 && pageIds.every((id) => selected.includes(id))
  const someOnPage = pageIds.some((id) => selected.includes(id))
  const selectedRows = useMemo(() => rows.filter((r) => selected.includes(getRowId(r))), [rows, selected, getRowId])

  const toggleCol = (key) => {
    const next = hidden.includes(key) ? hidden.filter((k) => k !== key) : [...hidden, key]
    setHidden(next)
    storageSet(`${prefKey}_cols`, JSON.stringify(next))
  }
  const toggleDense = () => {
    storageSet(`${prefKey}_dense`, dense ? null : '1')
    setDense(!dense)
  }
  const toggleRow = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  const toggleAll = () => setSelected((s) => (allOnPage ? s.filter((id) => !pageIds.includes(id)) : Array.from(new Set([...s, ...pageIds]))))

  const runBulk = async (action) => {
    const ok = action.confirm === false ? true : await confirm({
      title: t('table.bulkConfirmTitle', { action: action.label }),
      description: t('table.bulkConfirmMessage', { count: selected.length }),
      destructive: action.color === 'error',
      confirmText: action.label,
      ...(typeof action.confirm === 'object' ? action.confirm : {}),
    })
    if (!ok) return
    setBulkBusy(true)
    try {
      await action.onAction(selected, selectedRows)
      setSelected([])
      toast.success(t('table.bulkDone'))
      qc.invalidateQueries({ queryKey })
    } catch (err) {
      toast.error(err)
    } finally {
      setBulkBusy(false)
    }
  }

  const renderCell = (col, row) => (col.render ? col.render(row) : (row[col.field] ?? '—'))
  const primaryCol = columns.find((c) => c.primary) || columns[0]
  const isEmpty = !query.isLoading && !query.isError && rows.length === 0
  const filtered = tbl.activeFilterCount > 0 || Boolean(tbl.search)

  const toolbar = (
    <Box sx={{ p: { xs: 1.5, sm: 2 }, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ xs: 'stretch', sm: 'center' }}>
        {title && (
          <Typography variant="h5" component="h2" sx={{ marginInlineEnd: 1 }}>
            {title}
          </Typography>
        )}
        {searchable && <SearchInput value={tbl.search} onChange={tbl.setSearch} placeholder={searchPlaceholder} />}
        <Stack direction="row" spacing={0.5} alignItems="center" sx={{ marginInlineStart: { sm: 'auto' } }}>
          {filters.length > 0 && (
            <Tooltip title={t('common.filters')}>
              <IconButton onClick={() => setShowFilters((v) => !v)} aria-label={t('common.filters')} aria-expanded={showFilters} color={showFilters ? 'primary' : 'default'}>
                <Badge badgeContent={tbl.activeFilterCount} color="primary">
                  <TuneRoundedIcon fontSize="small" />
                </Badge>
              </IconButton>
            </Tooltip>
          )}
          <Tooltip title={t('common.refresh')}>
            <IconButton onClick={() => query.refetch()} aria-label={t('common.refresh')}>
              <RefreshRoundedIcon fontSize="small" sx={query.isFetching ? { animation: 'spin 0.9s linear infinite', '@keyframes spin': { to: { transform: 'rotate(360deg)' } } } : undefined} />
            </IconButton>
          </Tooltip>
          {!isXs && (
            <>
              <Tooltip title={t('table.density')}>
                <IconButton onClick={toggleDense} aria-label={t('table.density')}>
                  {dense ? <DensityMediumRoundedIcon fontSize="small" /> : <DensitySmallRoundedIcon fontSize="small" />}
                </IconButton>
              </Tooltip>
              <Tooltip title={t('table.columns')}>
                <IconButton onClick={(e) => setColAnchor(e.currentTarget)} aria-label={t('table.columns')} aria-haspopup="menu">
                  <ViewColumnRoundedIcon fontSize="small" />
                </IconButton>
              </Tooltip>
              <Menu anchorEl={colAnchor} open={Boolean(colAnchor)} onClose={() => setColAnchor(null)}>
                {columns
                  .filter((c) => c.hideable !== false)
                  .map((c) => (
                    <MenuItem key={colKey(c)} onClick={() => toggleCol(colKey(c))} dense>
                      <MenuCheckbox size="small" checked={!hidden.includes(colKey(c))} sx={{ p: 0.5 }} />
                      <ListItemText>{c.headerName}</ListItemText>
                    </MenuItem>
                  ))}
              </Menu>
            </>
          )}
          {toolbarActions && <Box sx={{ display: 'flex', gap: 1, marginInlineStart: 1 }}>{toolbarActions}</Box>}
        </Stack>
      </Stack>
      {filters.length > 0 && (
        <Collapse in={showFilters} unmountOnExit>
          <FilterBar filters={filters} values={tbl.filters} onChange={tbl.setFilter} onReset={tbl.resetFilters} activeCount={tbl.activeFilterCount} />
        </Collapse>
      )}
    </Box>
  )

  const bulkBar = selectable && selected.length > 0 && (
    <Stack
      direction="row"
      alignItems="center"
      spacing={1}
      flexWrap="wrap"
      useFlexGap
      sx={{ px: 2, py: 1, bgcolor: alpha(theme.fc.brand.primary, 0.08), borderBlock: `1px solid ${alpha(theme.fc.brand.primary, 0.2)}` }}
      role="region"
      aria-label={t('table.bulkActions')}
    >
      <Typography variant="body2" sx={{ fontWeight: 600, marginInlineEnd: 1 }}>
        {t('table.selectedCount', { count: selected.length })}
      </Typography>
      {bulkActions.map((a) => (
        <Button key={a.key} size="small" variant="soft" color={a.color === 'error' ? 'error' : 'primary'} startIcon={a.icon} disabled={bulkBusy} onClick={() => runBulk(a)}>
          {a.label}
        </Button>
      ))}
      <Button size="small" color="inherit" onClick={() => setSelected([])} startIcon={<CloseRoundedIcon fontSize="small" />} sx={{ marginInlineStart: 'auto', color: 'text.secondary' }}>
        {t('table.clearSelection')}
      </Button>
    </Stack>
  )

  let body
  if (query.isLoading) {
    body = <TableSkeleton rows={Math.min(tbl.perPage, 8)} columns={Math.min(visibleCols.length || 4, 6)} />
  } else if (query.isError) {
    body = <ErrorState error={query.error} onRetry={() => query.refetch()} compact />
  } else if (isEmpty) {
    body = filtered ? (
      <EmptyState compact title={t('table.noResults')} description={t('table.noResultsHint')} secondaryAction={<Button variant="outlined" color="inherit" onClick={tbl.resetFilters}>{t('common.clearFilters')}</Button>} />
    ) : (
      <EmptyState compact title={emptyState?.title || t('table.empty')} description={emptyState?.description} action={emptyState?.action} icon={emptyState?.icon} />
    )
  } else if (isXs) {
    body = (
      <Stack spacing={1} sx={{ p: 1.5 }}>
        {rows.map((row) => {
          const id = getRowId(row)
          if (renderMobileCard) return <Box key={id} onClick={onRowClick ? () => onRowClick(row) : undefined}>{renderMobileCard(row)}</Box>
          return (
            <Box
              key={id}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              sx={{ p: 1.75, borderRadius: 3, border: `1px solid ${theme.fc.border}`, bgcolor: selected.includes(id) ? alpha(theme.fc.brand.primary, 0.06) : theme.fc.surface.raised, cursor: onRowClick ? 'pointer' : 'default' }}
            >
              <Stack direction="row" alignItems="center" spacing={1}>
                {selectable && <Checkbox size="small" checked={selected.includes(id)} onClick={(e) => e.stopPropagation()} onChange={() => toggleRow(id)} inputProps={{ 'aria-label': t('table.selectRow') }} sx={{ p: 0.5 }} />}
                <Box sx={{ flex: 1, minWidth: 0, fontWeight: 600 }}>{renderCell(primaryCol, row)}</Box>
                {hasRowActions && <RowActionsMenu row={row} actions={rowActions(row)} />}
              </Stack>
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.25, mt: 1.25 }}>
                {visibleCols
                  .filter((c) => c !== primaryCol && !c.hideOnMobile)
                  .map((c) => (
                    <Box key={colKey(c)} sx={{ minWidth: 0 }}>
                      <Typography variant="caption" color="text.secondary" component="div" noWrap>
                        {c.headerName}
                      </Typography>
                      <Box sx={{ fontSize: '0.8125rem', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis' }}>{renderCell(c, row)}</Box>
                    </Box>
                  ))}
              </Box>
            </Box>
          )
        })}
      </Stack>
    )
  } else {
    body = (
      <TableContainer sx={{ overflowX: 'auto' }}>
        <Table size={dense ? 'small' : 'medium'} stickyHeader>
          <TableHead>
            <TableRow>
              {selectable && (
                <TableCell padding="checkbox">
                  <Checkbox size="small" checked={allOnPage} indeterminate={!allOnPage && someOnPage} onChange={toggleAll} inputProps={{ 'aria-label': t('table.selectAll') }} />
                </TableCell>
              )}
              {visibleCols.map((c) => {
                const sf = c.sortField || c.field
                const active = tbl.sort === sf || tbl.sort === `-${sf}`
                return (
                  <TableCell key={colKey(c)} align={c.align} sx={{ width: c.width }} sortDirection={active ? (tbl.sort.startsWith('-') ? 'desc' : 'asc') : false}>
                    {c.sortable ? (
                      <TableSortLabel active={active} direction={active && tbl.sort.startsWith('-') ? 'desc' : 'asc'} onClick={() => tbl.toggleSort(sf)}>
                        {c.headerName}
                      </TableSortLabel>
                    ) : (
                      c.headerName
                    )}
                  </TableCell>
                )
              })}
              {hasRowActions && <TableCell align="right" sx={{ width: 56 }} aria-label={t('common.actions')} />}
            </TableRow>
          </TableHead>
          <TableBody sx={{ opacity: query.isFetching && query.isPlaceholderData ? 0.55 : 1, transition: 'opacity .2s' }}>
            {rows.map((row) => {
              const id = getRowId(row)
              const isSel = selected.includes(id)
              return (
                <TableRow
                  key={id}
                  hover
                  selected={isSel}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  onKeyDown={onRowClick ? (e) => e.key === 'Enter' && e.target === e.currentTarget && onRowClick(row) : undefined}
                  tabIndex={onRowClick ? 0 : undefined}
                  sx={{ cursor: onRowClick ? 'pointer' : 'default', '&:last-child td': { borderBottom: 0 }, '&:focus-visible': { outline: 'none', boxShadow: `inset ${theme.fc.focusRing}` }, '&.Mui-selected': { bgcolor: alpha(theme.fc.brand.primary, 0.06) } }}
                >
                  {selectable && (
                    <TableCell padding="checkbox" onClick={(e) => e.stopPropagation()}>
                      <Checkbox size="small" checked={isSel} onChange={() => toggleRow(id)} inputProps={{ 'aria-label': t('table.selectRow') }} />
                    </TableCell>
                  )}
                  {visibleCols.map((c) => (
                    <TableCell key={colKey(c)} align={c.align}>
                      {renderCell(c, row)}
                    </TableCell>
                  ))}
                  {hasRowActions && (
                    <TableCell align="right" onClick={(e) => e.stopPropagation()}>
                      <RowActionsMenu row={row} actions={rowActions(row)} />
                    </TableCell>
                  )}
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </TableContainer>
    )
  }

  return (
    <Card sx={{ overflow: 'hidden', ...sx }}>
      {toolbar}
      {bulkBar}
      <Divider />
      {body}
      {!query.isError && total > 0 && (
        <>
          <Divider />
          <TablePagination
            component="div"
            count={total}
            page={Math.max(0, tbl.page - 1)}
            onPageChange={(_, p) => tbl.setPage(p + 1)}
            rowsPerPage={tbl.perPage}
            onRowsPerPageChange={(e) => tbl.setPerPage(Number(e.target.value))}
            rowsPerPageOptions={isXs ? [] : perPageOptions}
            labelRowsPerPage={t('table.rowsPerPage')}
            labelDisplayedRows={({ from, to, count }) => t('table.displayedRows', { from, to, count })}
            getItemAriaLabel={(type) => t(`table.page_${type}`)}
          />
        </>
      )}
    </Card>
  )
}
