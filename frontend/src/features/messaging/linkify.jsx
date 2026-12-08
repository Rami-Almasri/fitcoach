import { Link } from '@mui/material'

const URL_RE = /(https?:\/\/[^\s<>"']+)/gi

/** Renders plain text with clickable URLs. Never injects HTML. */
export default function Linkified({ text }) {
  const parts = String(text ?? '').split(URL_RE)
  return parts.map((part, i) => {
    if (i % 2 === 0) return part
    const m = part.match(/[.,;:!?)\]]+$/)
    const trail = m ? m[0] : ''
    const url = trail ? part.slice(0, -trail.length) : part
    return (
      <span key={i}>
        <Link href={url} target="_blank" rel="noopener noreferrer nofollow" color="inherit" underline="always" sx={{ wordBreak: 'break-all', fontWeight: 500 }}>
          {url}
        </Link>
        {trail}
      </span>
    )
  })
}
