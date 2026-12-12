import { useEffect, useRef } from 'react'

interface GoogleId {
  initialize: (cfg: { client_id: string; callback: (r: { credential: string }) => void }) => void
  renderButton: (el: HTMLElement, opts: Record<string, string | number>) => void
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } }
  }
}

const SRC = 'https://accounts.google.com/gsi/client?hl=en'

function loadScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) {
      resolve()
      return
    }
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${SRC}"]`)
    const script = existing ?? document.createElement('script')
    script.addEventListener('load', () => resolve())
    script.addEventListener('error', () => reject(new Error('Google script failed to load')))
    if (!existing) {
      script.src = SRC
      script.async = true
      document.head.appendChild(script)
    }
  })
}

interface Props {
  clientId: string
  onCredential: (credential: string) => void
}

export default function GoogleButton({ clientId, onCredential }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const callback = useRef(onCredential)

  useEffect(() => {
    callback.current = onCredential
  }, [onCredential])

  useEffect(() => {
    let active = true
    loadScript()
      .then(() => {
        if (!active || !container.current || !window.google) return
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: r => callback.current(r.credential),
        })
        window.google.accounts.id.renderButton(container.current, {
          theme: 'filled_black',
          size: 'large',
          text: 'signin_with',
          width: 300,
          locale: 'en',
        })
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [clientId])

  return <div ref={container} style={{ display: 'flex', justifyContent: 'center' }} />
}