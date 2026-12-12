export interface PublicConfig {
  demoMode: boolean
  demoBanner: boolean
  chatEnabled: boolean
  googleClientId: string
}

const FALLBACK: PublicConfig = { demoMode: false, demoBanner: false, chatEnabled: false, googleClientId: '' }

let cached: Promise<PublicConfig> | null = null

// Jedan zahtev po ucitavanju stranice; ako padne, sve je iskljuceno.
export function getPublicConfig(): Promise<PublicConfig> {
  if (!cached) {
    cached = fetch('/api/v1/config')
      .then(r => (r.ok ? r.json() : FALLBACK))
      .then(c => ({ ...FALLBACK, ...c }))
      .catch(() => FALLBACK)
  }
  return cached
}