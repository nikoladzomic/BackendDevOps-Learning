import { useEffect, useState } from 'react'
import { getPublicConfig } from '../api/configApi'

export function useDemoMode(): boolean {
  const [demoMode, setDemoMode] = useState(false)

  useEffect(() => {
    let active = true
    getPublicConfig().then(c => {
      if (active) setDemoMode(c.demoMode)
    })
    return () => {
      active = false
    }
  }, [])

  return demoMode
}