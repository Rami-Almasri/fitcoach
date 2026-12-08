import { Container } from '@mui/material'

/** Portal pages already sit in the app shell; public pages need their own container. */
export default function PageFrame({ isPublic, children, maxWidth = 'lg' }) {
  if (!isPublic) return children
  return (
    <Container maxWidth={maxWidth} sx={{ py: { xs: 3, md: 5 } }}>
      {children}
    </Container>
  )
}
