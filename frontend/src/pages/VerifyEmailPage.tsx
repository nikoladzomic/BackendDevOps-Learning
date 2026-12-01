import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api from '../api/axiosInstance'
import { getErrorMessage } from '../utils/errors'

type Status = 'loading' | 'success' | 'error'

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')
  const [status, setStatus] = useState<Status>(token ? 'loading' : 'error')
  const [message, setMessage] = useState(token ? '' : 'Verification token is missing.')
  const called = useRef(false)

  useEffect(() => {
    if (!token || called.current) return
    called.current = true
    api.get('/auth/verify', { params: { token } })
      .then(() => setStatus('success'))
      .catch((err) => {
        setStatus('error')
        setMessage(getErrorMessage(err, 'Verification failed.'))
      })
  }, [token])

  const title = status === 'loading' ? 'Verifying your email...'
    : status === 'success' ? 'Email verified' : 'Verification failed'
  const text = status === 'loading' ? 'Please wait a moment.'
    : status === 'success' ? 'Your account is now active. You can sign in.' : message

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#0d1117', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
      <div style={{ backgroundColor: '#161b22', border: '1px solid #21262d', borderRadius: '12px', padding: '48px 32px', textAlign: 'center', maxWidth: '400px', width: '100%' }}>
        <h2 style={{ color: '#e6edf3', fontSize: '20px', fontWeight: '600', margin: '0 0 8px' }}>{title}</h2>
        <p style={{ color: status === 'error' ? '#f85149' : '#7d8590', fontSize: '14px', lineHeight: '1.6', margin: '0 0 24px' }}>{text}</p>
        {status !== 'loading' && (
          <Link to="/login" style={{ display: 'inline-block', padding: '8px 20px', backgroundColor: '#1f6feb', border: '1px solid #388bfd', borderRadius: '6px', color: '#e6edf3', textDecoration: 'none', fontSize: '14px', fontWeight: '500' }}>
            Go to sign in
          </Link>
        )}
      </div>
    </div>
  )
}