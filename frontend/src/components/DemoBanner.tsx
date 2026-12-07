import { usePublicConfig } from '../hooks/usePublicConfig'

export default function DemoBanner() {
  const { demoBanner } = usePublicConfig()
  if (!demoBanner) return null

  return (
    <div style={{
      backgroundColor: '#272115',
      borderBottom: '1px solid #9e6a03',
      color: '#d29922',
      textAlign: 'center',
      fontSize: '13px',
      padding: '6px 16px'
    }}>
      Demo store: no real payments.
    </div>
  )
}