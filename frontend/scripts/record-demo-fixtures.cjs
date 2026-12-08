// Records every /api/v1 response the real SPA makes while visiting each portal's screens, per role.
// Output: fixtures/<role>.json  →  { "<METHOD> <path>?<sortedQuery>": { status, body } }
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')
const os = require('os')

const API = 'http://127.0.0.1:8000/api/v1'
const APP = 'http://127.0.0.1:5173'
// Writes straight into src/demo/fixtures (then run scripts/clean-demo-fixtures.js).
const OUT = path.join(__dirname, '..', 'src', 'demo', 'fixtures')
fs.mkdirSync(OUT, { recursive: true })

const ROLES = {
  owner: { email: 'owner@ironhouse.test', paths: ['/admin', '/admin/my-gym', '/admin/branding', '/admin/coaches', '/admin/coaches/1', '/admin/players', '/admin/players/1', '/admin/memberships', '/admin/membership-plans', '/admin/payments', '/admin/invoices', '/admin/coupons', '/admin/reports', '/admin/exercises', '/admin/exercises/1', '/admin/muscle-groups', '/admin/body-regions', '/admin/equipment', '/admin/exercise-categories', '/admin/workout-templates', '/admin/workout-templates/1/edit', '/admin/programs', '/admin/programs/1', '/admin/challenges', '/admin/badges', '/admin/notification-templates', '/admin/announcements', '/admin/pages', '/admin/blog', '/admin/faq', '/admin/foods', '/admin/classes', '/admin/measurement-types', '/admin/training-goals', '/admin/users', '/admin/roles', '/admin/settings', '/admin/custom-fields', '/admin/audit-logs', '/admin/notifications', '/admin/account'] },
  coach: { email: 'coach@ironhouse.test', paths: ['/coach', '/coach/players', '/coach/players/1', '/coach/calendar', '/coach/workouts', '/coach/workouts/1/edit', '/coach/workouts/new', '/coach/programs', '/coach/programs/1', '/coach/programs/1/edit', '/coach/exercises', '/coach/exercises/1', '/coach/exercises/muscles', '/coach/check-ins', '/coach/check-ins/forms', '/coach/habits', '/coach/nutrition', '/coach/messages', '/coach/alerts', '/coach/challenges', '/coach/announcements', '/coach/notifications', '/coach/account'] },
  player: { email: 'player@ironhouse.test', paths: ['/player', '/player/workouts', '/player/workout/16', '/player/history', '/player/prs', '/player/exercises', '/player/exercises/barbell-bench-press', '/player/exercises/1/history', '/player/muscle-map', '/player/progress', '/player/goals', '/player/check-ins', '/player/habits', '/player/recovery', '/player/nutrition', '/player/meal-plans', '/player/messages', '/player/calendar', '/player/classes', '/player/challenges', '/player/leaderboard', '/player/achievements', '/player/membership', '/player/notifications', '/player/account'] },
  public: { email: null, paths: ['/?gym=iron-house', '/coaches', '/coaches/alex-morgan', '/programs', '/blog', '/faq', '/contact', '/exercises', '/exercises/barbell-bench-press', '/muscles', '/about', '/services', '/terms', '/privacy', '/login'] },
}

const keyOf = (method, url) => {
  const u = new URL(url)
  const p = u.pathname.replace(/^\/api\/v1/, '')
  const q = [...u.searchParams.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`).join('&')
  return `${method} ${p}${q ? `?${q}` : ''}`
}

;(async () => {
  const exe = process.env.CHROMIUM_PATH || undefined
  const browser = await chromium.launch(exe ? { executablePath: exe } : {})
  const only = process.argv[2]
  for (const [role, cfg] of Object.entries(ROLES)) {
    if (only && only !== role) continue
    const fixtures = {}
    let token = null
    if (cfg.email) {
      const res = await fetch(`${API}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ email: cfg.email, password: 'password' }) })
      const json = await res.json()
      token = json.data.token
      fixtures['POST /auth/login'] = { status: 200, body: json }
    }
    for (const lang of ['en', 'ar']) {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
      await ctx.addInitScript(([tok, l]) => {
        if (tok) localStorage.setItem('fc_token', tok)
        localStorage.setItem('fc_locale', l)
        localStorage.setItem('fc_gym_slug', 'iron-house')
      }, [token, lang])
      const page = await ctx.newPage()
      page.on('response', async (resp) => {
        const url = resp.url()
        if (!url.startsWith(API)) return
        const req = resp.request()
        const method = req.method()
        if (method === 'OPTIONS') return
        try {
          const ct = resp.headers()['content-type'] || ''
          if (!ct.includes('json')) return
          const body = await resp.json()
          const k = (lang === 'ar' ? 'ar|' : '') + keyOf(method, url)
          if (!fixtures[k] || resp.status() < 300) fixtures[k] = { status: resp.status(), body }
        } catch { /* ignore bodies we can't read */ }
      })
      for (const p of cfg.paths) {
        // Arabic pass only for the main landing screens to keep fixtures small.
        if (lang === 'ar' && cfg.paths.indexOf(p) > 6) break
        await page.goto(APP + p, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {})
        await page.waitForTimeout(+(process.env.WAIT || 3500))
        process.stdout.write(`${role}/${lang} ${p}\n`)
      }
      await ctx.close()
    }
    fs.writeFileSync(path.join(OUT, `${role}.json`), JSON.stringify(fixtures))
    console.log(`== ${role}: ${Object.keys(fixtures).length} responses`)
  }
  await browser.close()
})().catch((e) => { console.error(e); process.exit(1) })
