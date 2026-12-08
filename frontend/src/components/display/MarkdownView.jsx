import { Fragment } from 'react'
import { Box, Link, Typography } from '@mui/material'

const SAFE_URL = /^(https?:\/\/|mailto:|\/)/i

/** Inline markdown: **bold**, *italic*, `code`, [text](url). Produces React nodes — never raw HTML. */
function inline(text, keyPrefix = '') {
  const out = []
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\))/g
  let last = 0
  let m
  let i = 0
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index))
    const tok = m[0]
    const k = `${keyPrefix}-${i++}`
    if (tok.startsWith('**')) out.push(<strong key={k}>{tok.slice(2, -2)}</strong>)
    else if (tok.startsWith('`')) out.push(<Box component="code" key={k} sx={{ px: 0.5, borderRadius: 1, bgcolor: 'action.selected', fontSize: '0.85em' }}>{tok.slice(1, -1)}</Box>)
    else if (tok.startsWith('[')) {
      const [, label, url] = tok.match(/\[([^\]]+)\]\(([^)\s]+)\)/) || []
      out.push(SAFE_URL.test(url) ? <Link key={k} href={url} target={url.startsWith('/') ? undefined : '_blank'} rel="noopener noreferrer">{label}</Link> : label)
    } else out.push(<em key={k}>{tok.slice(1, -1)}</em>)
    last = m.index + tok.length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

/**
 * Safe minimal markdown renderer (headings #/##/###, paragraphs, - / 1. lists, > quotes, inline styles, links).
 * Everything is rendered as React elements; HTML in the source is shown as text.
 * @param {{ source: string }} props
 */
export default function MarkdownView({ source = '', sx }) {
  const lines = String(source).replace(/\r\n/g, '\n').split('\n')
  const blocks = []
  let list = null
  const flush = () => {
    if (list) blocks.push(list)
    list = null
  }
  lines.forEach((raw) => {
    const line = raw.trimEnd()
    const ul = line.match(/^\s*[-*]\s+(.*)/)
    const ol = line.match(/^\s*\d+[.)]\s+(.*)/)
    if (ul || ol) {
      const type = ul ? 'ul' : 'ol'
      if (!list || list.type !== type) {
        flush()
        list = { type, items: [] }
      }
      list.items.push((ul || ol)[1])
      return
    }
    flush()
    if (!line.trim()) return
    const h = line.match(/^(#{1,3})\s+(.*)/)
    if (h) blocks.push({ type: `h${h[1].length}`, text: h[2] })
    else if (line.startsWith('>')) blocks.push({ type: 'quote', text: line.replace(/^>\s?/, '') })
    else {
      const prev = blocks[blocks.length - 1]
      if (prev?.type === 'p') prev.text += ` ${line.trim()}`
      else blocks.push({ type: 'p', text: line.trim() })
    }
  })
  flush()

  return (
    <Box sx={{ '& > * + *': { mt: 1.25 }, wordBreak: 'break-word', ...sx }}>
      {blocks.map((b, i) => {
        if (b.type === 'ul' || b.type === 'ol')
          return (
            <Box key={i} component={b.type} sx={{ m: 0, paddingInlineStart: 3 }}>
              {b.items.map((it, j) => (
                <Typography key={j} component="li" variant="body2" sx={{ py: 0.25 }}>
                  {inline(it, `${i}-${j}`)}
                </Typography>
              ))}
            </Box>
          )
        if (b.type === 'quote')
          return (
            <Typography key={i} variant="body2" sx={{ borderInlineStart: 3, borderColor: 'primary.main', paddingInlineStart: 1.5, color: 'text.secondary' }}>
              {inline(b.text, i)}
            </Typography>
          )
        if (b.type.startsWith('h')) {
          const variant = { h1: 'h4', h2: 'h5', h3: 'h6' }[b.type]
          return (
            <Typography key={i} variant={variant} component={b.type}>
              {inline(b.text, i)}
            </Typography>
          )
        }
        return (
          <Typography key={i} variant="body2" component="p" sx={{ m: 0 }}>
            <Fragment>{inline(b.text, i)}</Fragment>
          </Typography>
        )
      })}
    </Box>
  )
}
