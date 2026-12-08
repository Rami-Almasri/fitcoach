// Adds every body-map region's and muscle's exercise list to the demo fixtures, so tapping any muscle in the
// static demo shows real exercises (the recorder only captures regions that were clicked while recording).
// Usage (backend running on :8000):  node scripts/augment-bodymap-fixtures.cjs
const fs = require('fs')
const path = require('path')

const API = process.env.API || 'http://127.0.0.1:8000/api/v1'
const DIR = path.join(__dirname, '..', 'src', 'demo', 'fixtures')
const ACCOUNTS = { player: 'player@ironhouse.test', coach: 'coach@ironhouse.test', owner: 'owner@ironhouse.test' }

async function get(url, token, lang = 'en') {
  const res = await fetch(url, { headers: { Accept: 'application/json', 'Accept-Language': lang, ...(token ? { Authorization: `Bearer ${token}` } : {}) } })
  return { status: res.status, body: await res.json() }
}

;(async () => {
  for (const role of ['player', 'coach', 'owner', 'public']) {
    const file = path.join(DIR, `${role}.json`)
    const fx = JSON.parse(fs.readFileSync(file, 'utf8'))
    let token = null
    if (ACCOUNTS[role]) {
      const r = await fetch(`${API}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ email: ACCOUNTS[role], password: 'password' }) })
      token = (await r.json()).data.token
    }
    const prefix = role === 'public' ? '/public' : ''
    const q = role === 'public' ? '?gym=iron-house' : ''
    let added = 0
    // Drop earlier body-map entries so re-runs stay small; Arabic lists only where the demo shows Arabic.
    for (const k of Object.keys(fx)) if (/GET (\/public)?\/(body-map\/regions|muscles)\/\d+\/exercises$/.test(k.replace(/^ar\|/, ''))) delete fx[k]
    for (const lang of (role === 'player' || role === 'public') ? ['en', 'ar'] : ['en']) {
      const lp = lang === 'ar' ? 'ar|' : ''
      for (const view of ['front', 'back']) {
        const map = await get(`${API}${prefix}/body-map?view=${view}${role === 'public' ? '&gym=iron-house' : ''}`, token, lang)
        const regions = map.body?.data?.regions || []
        for (const region of regions) {
          const key = `GET ${prefix}/body-map/regions/${region.id}/exercises`
          const res = await get(`${API}${prefix}/body-map/regions/${region.id}/exercises${q}${q ? '&' : '?'}per_page=12`, token, lang)
          if (res.status === 200) { fx[lp + key] = res; added++ }
          for (const m of region.muscles || []) {
            const mk = `GET ${prefix}/muscles/${m.id}/exercises`
            if (fx[lp + mk]) continue
            const mr = await get(`${API}${prefix}/muscles/${m.id}/exercises${q}${q ? '&' : '?'}per_page=12`, token, lang)
            if (mr.status === 200) { fx[lp + mk] = mr; added++ }
          }
        }
      }
    }
    let s = JSON.stringify(fx).split('http://127.0.0.1:8000').join('').replace(/"token":"\d+\|[A-Za-z0-9]+"/g, `"token":"demo:${role}"`)
    fs.writeFileSync(file, s)
    console.log(role, '+', added, 'responses,', (s.length / 1024).toFixed(0) + 'KB')
  }
})().catch((e) => { console.error(e); process.exit(1) })
