export interface PublicConfig {
  demoMode: boolean
}

let cached: Promise<PublicConfig> | null = null

// Jedan zahtev po ucitavanju stranice; ako padne, demo rezim je iskljucen.
export function getPublicConfig(): Promise<PublicConfig> {
  if (!cached) {
    cached = fetch('/api/v1/config')
      .then(r => (r.ok ? r.json() : { demoMode: false }))
      .catch(() => ({ demoMode: false }))
  }
  return cached
}