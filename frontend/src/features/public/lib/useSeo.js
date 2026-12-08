import { useEffect } from 'react'

const MANAGED = 'data-fc-seo'

function upsertMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`)
  if (!content) {
    if (el && el.hasAttribute(MANAGED)) el.remove()
    return
  }
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    el.setAttribute(MANAGED, '')
    document.head.appendChild(el)
  }
  el.setAttribute('content', String(content))
}

function upsertLink(rel, href) {
  let el = document.head.querySelector(`link[rel="${rel}"][${MANAGED}]`)
  if (!href) {
    el?.remove()
    return
  }
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', rel)
    el.setAttribute(MANAGED, '')
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
}

function upsertJsonLd(schema) {
  let el = document.head.querySelector(`script[type="application/ld+json"][${MANAGED}]`)
  if (!schema) {
    el?.remove()
    return
  }
  if (!el) {
    el = document.createElement('script')
    el.setAttribute('type', 'application/ld+json')
    el.setAttribute(MANAGED, '')
    document.head.appendChild(el)
  }
  // JSON.stringify output can't break out of the script tag once "<" is escaped.
  el.textContent = JSON.stringify(schema).replace(/</g, '\\u003c')
}

/** Removes every tag this hook created. */
function clearAll() {
  document.head.querySelectorAll(`[${MANAGED}]`).forEach((el) => el.remove())
}

/**
 * Applies the API `seo` block to document.head: title, description, robots, canonical, Open Graph, Twitter and JSON-LD.
 * Tags are created/updated while mounted and removed on unmount, so pages never leak meta into each other.
 * @param {{ title?: string, description?: string, canonical?: string, robots?: string,
 *   og?: Record<string,string>, twitter?: Record<string,string>, schema?: object } | null} seo
 * @param {{ fallbackTitle?: string, fallbackDescription?: string }} [fallback]
 */
export default function useSeo(seo, fallback = {}) {
  const key = JSON.stringify([seo || null, fallback.fallbackTitle || null, fallback.fallbackDescription || null])
  useEffect(() => {
    const s = seo || {}
    const title = s.title || fallback.fallbackTitle
    const description = s.description || fallback.fallbackDescription
    if (title) document.title = title
    upsertMeta('name', 'description', description)
    upsertMeta('name', 'robots', s.robots)
    upsertLink('canonical', s.canonical)
    const og = s.og || {}
    ;['title', 'description', 'image', 'type', 'url', 'site_name', 'locale'].forEach((k) => upsertMeta('property', `og:${k}`, og[k] || (k === 'title' ? title : k === 'description' ? description : null)))
    const tw = s.twitter || {}
    ;['card', 'title', 'description', 'image'].forEach((k) => upsertMeta('name', `twitter:${k}`, tw[k]))
    upsertJsonLd(s.schema)
    return clearAll
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
}
