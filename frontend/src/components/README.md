# FitCoach frontend — feature module guide

Read this before you add a feature module. Each component has JSDoc on its props, so check the source for the details.

## 1. Add a page

```
src/features/gyms/
  gymsApi.js          // export const gymsApi = createResource('/admin/gyms')
  GymsListPage.jsx    // default export
  GymFormPage.jsx
  GymDetailPage.jsx
```

Every page starts with `<PageHeader title subtitle actions />`. It renders the breadcrumbs from the route `handle.crumb` and sets `document.title`. For pages without a header, call `usePageTitle(title)` yourself.

## 2. Register a route

Add an entry to `src/routes/adminRoutes.jsx` (or `coachRoutes.jsx` / `playerRoutes.jsx` / `publicRoutes.jsx`). Paths are relative to the portal:

```js
{ path: 'gyms', permission: 'gyms.view', handle: { crumb: 'nav.gyms' },
  element: lazyPage(() => import('../features/gyms/GymsListPage')) },
{ path: 'gyms/new', permission: 'gyms.create', handle: { crumb: 'common.create' }, element: lazyPage(() => import('../features/gyms/GymFormPage')) },
{ path: 'gyms/:id', permission: 'gyms.view', feature: 'payments' /* optional */, element: lazyPage(() => import('../features/gyms/GymDetailPage')) },
```

- If the user lacks `permission` (a string, or an array where ANY match passes), they see the 403 page. If `feature` is disabled, they see a "module not enabled" page.
- `lazyPage()` code-splits the page. While the chunk loads, it shows a top progress bar and a skeleton.
- Unknown paths inside a portal show the embedded 404 page.

## 3. Nav items (already planned)

`src/routes/nav/adminNav.js`, `coachNav.js` and `playerNav.js` already list the full planned structure: `{ titleKey, items: [{ key, labelKey, path, icon, permission?, feature?, mobile? }] }`.

**An item only appears once a route with the same full path is registered** (`routes/registry.js → isRouteRegistered`). It is also filtered by `useCan(permission)` and `useFeature(feature)`. In most cases registering the route is all you need to do. Add a nav item only for genuinely new sections. In `playerNav`, `mobile: true` puts the item in the mobile bottom bar (maximum 5).

## 4. API layer

```js
import { createResource } from '../../api/resource'
export const gymsApi = createResource('/admin/gyms')

gymsApi.list({ page, per_page, sort: '-created_at', search, filter: { status: 'active' } }) // → { data, meta }
gymsApi.get(id) / create(data) / update(id, data) / remove(id) / restore(id)
gymsApi.action(id, 'suspend', payload)        // POST /admin/gyms/{id}/suspend
gymsApi.collectionAction('bulk-delete', { ids })
```

- Query params are serialised Laravel-style: `filter[status]=x`, `filter[created_at][from]=…`, `filter[ids][]=1`. Empty values are dropped.
- If a payload contains a `File`/`Blob`, the factory sends multipart (bracket notation). Updates go as `POST` + `_method=PUT`.
- Every rejected request is an `ApiError { status, message, errors, data }`. A 401 clears the session, and the guards redirect to `/login`.
- For one-off calls, use `api` from `api/client.js` (with `unwrap` / `unwrapList`).
- After a mutation, invalidate the same `queryKey` you gave the DataTable: `queryClient.invalidateQueries({ queryKey: ['admin','gyms'] })`.

## 5. DataTable

```jsx
<DataTable
  queryKey={['admin', 'gyms']}
  fetcher={gymsApi.list}
  defaultSort="-created_at"
  columns={[
    { field: 'name', headerName: t('common.name'), sortable: true, primary: true,
      render: (r) => <UserAvatar name={r.name} src={r.logo_url} showName subtitle={r.slug} /> },
    { field: 'status', headerName: t('common.status'), render: (r) => <StatusChip status={r.status} map={GYM_STATUS} /> },
    { field: 'created_at', headerName: t('common.createdAt'), sortable: true, hideOnMobile: true, render: (r) => formatDate(r.created_at) },
  ]}
  filters={[
    { key: 'status', type: 'select', label: t('common.status'), options: [{ value: 'active', label: t('status.active') }] },
    { key: 'created_at', type: 'dateRange', label: t('common.createdAt') },            // filter[created_at][from|to]
    { key: 'coach_id', type: 'asyncSelect', label: 'Coach', fetcher: (s) => coachesApi.list({ search: s, per_page: 20 }) },
    // also: 'multiselect', 'boolean', 'text'; custom mapping: toParams: (value) => ({ ... })
  ]}
  bulkActions={[{ key: 'delete', label: t('common.delete'), color: 'error', onAction: (ids) => gymsApi.collectionAction('bulk-delete', { ids }) }]}
  rowActions={(row) => [
    { key: 'edit', label: t('common.edit'), icon: <EditRoundedIcon fontSize="small" />, onClick: () => navigate(`${row.id}/edit`), hidden: !canEdit },
    { key: 'delete', label: t('common.delete'), color: 'error', divider: true, confirm: { destructive: true, description: row.name }, onClick: () => remove(row.id) },
  ]}
  onRowClick={(row) => navigate(String(row.id))}
  toolbarActions={can && <Button variant="contained" startIcon={<AddRoundedIcon />} component={RouterLink} to="new">{t('common.create')}</Button>}
  emptyState={{ title: '…', description: '…', action: { label: '…', onClick } }}
/>
```

- The DataTable handles server pagination, sorting, debounced search, a collapsible filter bar, row selection with confirmed bulk actions, a row action menu, column visibility and density (saved per table), skeleton, empty and error states, and a card layout on mobile (`renderMobileCard` lets you override the card).
- State is synced to the URL (`?page=&per_page=&sort=&search=&f_status=`). If a page has two tables, pass `urlKey`. Use `extraParams` for fixed params such as `{ trashed: 1 }`.
- `bulkActions[].onAction(ids, rowsOnCurrentPage)`: `ids` includes selections from other pages.
- `useServerTable(options)` gives you the same state headlessly. It returns `params` ready for `resource.list(params)`, and you can pass the result as `table={…}`.

## 6. Forms (`components/form`)

```jsx
const { control, handleSubmit, setError, formState } = useForm({ defaultValues })
const onServerError = useServerErrors(setError)          // maps 422 errors onto fields, otherwise shows a toast
useUnsavedChangesGuard(formState.isDirty && !mutation.isSuccess)
const mutation = useMutation({ mutationFn: (v) => gymsApi.create(v), onError: onServerError, onSuccess: … })

<form onSubmit={handleSubmit((v) => mutation.mutate(v))} noValidate>
  <FormSection title="Basics" description="…">
    <FormTranslatableField name="name" control={control} label="Name" />          {/* value { en, ar } */}
    <FormNumberField name="weight" control={control} unit="kg" min={0} />
    <FormAsyncSelect name="coach" control={control} fetcher={(s) => coachesApi.list({ search: s, per_page: 20 })} />
  </FormSection>
  <FormActions loading={mutation.isPending} onCancel={() => navigate(-1)} />
</form>
```

Every field takes `name`, `control` (or sits inside a `<FormProvider>`), `label`, `required`, `rules` and `helperText`:

- **Text and number:** `FormTextField`, `FormPasswordField` (has `showStrength`), `FormNumberField` (has `unit`, `min`, `max`, `step`).
- **Static selects:** `FormSelect` and `FormMultiSelect` (`options: [{ value, label }]`). Use these only for small fixed lists.
- **Server lists:** `FormAsyncSelect`. It runs a debounced server search and never loads the whole list. Its value is `{ value, label }`; set `valueAsId` and `initialOptions` to store ids instead.
- **Switch:** `FormSwitch` (has `description`).
- **Dates:** `FormDatePicker` stores `YYYY-MM-DD`, or ISO when `withTime` is set. `FormDateRange` stores `{ from, to }`.
- **Colour:** `FormColorPicker` (hex).
- **Files:** `FormImageUpload` (`accept`, `maxSize`, `aspect`, `shape='circle'`) and `FormFileUpload`. The value is a `File`, an existing URL, or `null`.
- **Translations:** `FormTranslatableField` (`multiline`, `requiredLocales`).
- **Repeating groups:** `FormRepeater` (`renderItem({ index, name })`, `defaultItem`, `min`, `max`).
- **Rich text:** `FormRichText`. It is a markdown editor with a preview and does not render HTML. Display the saved text with `<MarkdownView source>`.
- **Backend-defined fields:** `FormDynamicField definition={{ key, type, label, options, required }} namePrefix="answers"`. Use it for custom fields and check-in questions.

## 7. Display components (`components`)

- **Page structure:** `PageHeader`, `SectionCard` (variants `default | hero | glass | accent | sunken | plain`, plus `interactive` and `flush`).
- **Numbers and progress:** `StatCard` (`variant="hero"`, `delta`, `sparkline`), `MetricTile`, `RingProgress` / `RingProgressCard`, `DeltaChip`, `Sparkline`.
- **Lists and details:** `KeyValueList`, `Timeline`, `ListCard`, `StatusChip` (colours come from your `map` prop), `UserAvatar`, `BrandMark`.
- **Feedback:** `EmptyState`, `ErrorState` (`error`, `onRetry`), `LoadingState`, `TableSkeleton`, `CardsSkeleton`, `DetailSkeleton`, `PageSkeleton`, `ConfirmDialog`.
- **Charts** (`components/charts`): `LineChartCard`, `AreaChartCard`, `BarChartCard`, `DonutChartCard`. They take `data`, `xKey` and `series=[{ key, label, color? }]`, and support loading, error and empty states. In RTL the axis is reversed.

## 8. App hooks

- `useAuth()` returns `{ user, logout, refreshUser, updateUser, portals }`.
- `useCan(perm | [perms], { all })` and `useFeature(key)` return booleans. `usePortal()` gives portal information.
- `useToast().success | error | info | warning(msgOrError)` shows toasts.
- `await useConfirm()({ title, description, destructive, consequence, typeToConfirm })` resolves to `true` or `false`.
- `useFormat()` gives `formatDate`, `formatDateTime`, `formatRelative`, `formatNumber`, `formatCurrency` (uses the gym currency), `formatWeight` (uses the gym units) and `formatDuration`. They follow the active locale and the gym's timezone.
- `useThemeMode()` and `useBranding()` expose the theme mode and tenant branding.
- `useList(key, fetcher, params)` runs a simple paginated query.

## 9. i18n

- Keys are namespaced by area: `common.*`, `nav.*`, `table.*`, `form.*`. Use `gyms.*` and similar for your module.
- Add every key to **both** `src/i18n/locales/en.json` and `ar.json`, with a real Arabic translation.
- Labels only. Content from the API is already localised through `Accept-Language`.
- Use the logical spacing props (`marginInlineStart`, `paddingInlineEnd`, `insetInlineStart`). For arrows and chevrons, add `sx={flipInRtl}`.
- Don't set the CSS `direction` property, because the RTL plugin flips it. Use the `dir` attribute instead.

## 10. Gating checklist

1. Put `permission` and `feature` on the route entry. This drives both the guard and nav visibility.
2. Hide action buttons with `useCan('x.create')`.
3. The backend still enforces everything. The UI gating is for UX only.
