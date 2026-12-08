# FitCoach — Frontend

React 18 + Vite SPA (MUI 6, React Router 6 data router, TanStack Query 5, react-hook-form, i18next EN/AR with RTL, recharts).

## Run

```bash
cp .env.example .env      # VITE_API_URL=http://127.0.0.1:8000/api/v1
npm install
npm run dev               # http://127.0.0.1:5173
npm run build             # production build → dist/
```

`VITE_GYM_SLUG` (optional) picks the gym whose public branding is loaded for guests. `?gym=<slug>` in any URL overrides it (and is remembered).

## Structure

```
src/
  api/          client.js (axios + error normalisation), resource.js (REST factory), params.js, auth.js, shell.js, <domain>.js
  app/          providers: Auth, Bootstrap (public branding), Theme (branding/mode/RTL), Toast, Confirm, QueryClient, ErrorBoundary
  components/   design system (see components/README.md) — form/, table/, charts/, display/, feedback/, inputs/
  features/     <domain>/ pages & domain components (auth, account, dashboard, errors, public, …)
  hooks/        usePageTitle, useFormat, useList, useDebounce
  i18n/         i18next setup + locales/en.json, ar.json (UI chrome only)
  layouts/      AuthLayout, PublicLayout, AdminLayout, CoachLayout, PlayerLayout, shell/ (AppShell, Sidebar, top bar)
  routes/       index.jsx (router), admin|coach|player|publicRoutes.jsx, nav/*.js, registry.js, guards/
  utils/        format.js (Intl formatting), color.js, files.js, storage.js
```

**How to add pages, routes and nav items, and how to use the DataTable, forms and API:** see [`src/components/README.md`](src/components/README.md).

## Conventions

- Check permissions with `useCan('players.create')` and features with `useFeature('nutrition')`. Never check role names.
- Business data and its translations come from the API. `en.json` / `ar.json` hold UI labels only, and every key must exist in both files.
- Every page has a loading skeleton, an error state with retry, an empty state with a CTA, and a responsive layout.
- Don't leave `console.log` calls or mock data arrays in the code.
