import { useEffect, useState } from 'react'
import { getPublicConfig } from '../api/configApi'
import type { PublicConfig } from '../api/configApi'

const DEFAULT_CONFIG: PublicConfig = { demoMode: false, demoBanner: false, chatEnabled: false, googleClientId: '' }

export function usePublicConfig(): PublicConfig {
  const [config, setConfig] = useState<PublicConfig>(DEFAULT_CONFIG)

  useEffect(() => {
    let active = true
    getPublicConfig().then(c => {
      if (active) setConfig(c)
    })
    return () => {
      active = false
    }
  }, [])

  return config
}