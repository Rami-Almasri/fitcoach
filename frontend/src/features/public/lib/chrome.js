import { createContext, useContext, useLayoutEffect } from 'react'

/** Lets a page tell PublicLayout that it starts with a full-bleed dark band (header floats transparent over it). */
export const HeaderOverlayContext = createContext({ setOverlay: () => {} })

/** Call at the top of pages whose first block is a dark full-bleed hero/band. */
export function useHeaderOverlay(enabled = true) {
  const { setOverlay } = useContext(HeaderOverlayContext)
  useLayoutEffect(() => {
    setOverlay(Boolean(enabled))
    return () => setOverlay(false)
  }, [enabled, setOverlay])
}

/** Header height used for spacing (px). */
export const HEADER_HEIGHT = { xs: 64, md: 76 }
