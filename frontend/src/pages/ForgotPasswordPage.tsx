import { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/axiosInstance'
import { getErrorMessage } from '../utils/errors'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)
    try {
      await api.post('/auth/forgot-password', { email })
      setSent(true)
    } catch (err) {
      setError(getErrorMessage(err, 'Something went wrong. Please try again.'))
    } finally {
      setIsLoading(false)
    }
  }

  const inputStyle = {
    width: '100%',
    padding: '8px 12px',
    backgroundColor: '#0d1117',
    border: '1px solid #21262d',
    borderRadius: '6px',
    color: '#e6edf3',
    fontSize: '14px',
    outline: 'none'
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#0d1117', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
      <div style={{ width: '100%', maxWidth: '400px' }}>
        <h1 style={{ color: '#e6edf3', fontSize: '22px', fontWeight: '600', margin: '0 0 8px', textAlign: 'center' }}>
          Reset your password
        </h1>
        <p style={{ color: '#7d8590', fontSize: '14px', margin: '0 0 24px', textAlign: 'center' }}>
          Enter your email and we will send you a reset link.
        </p>

        <div style={{ backgroundColor: '#161b22', border: '1px solid #21262d', borderRadius: '12px', padding: '24px' }}>
          {sent ? (
            <p style={{ color: '#e6edf3', fontSize: '14px', lineHeight: '1.6', margin: 0 }}>
              If an account with that email exists, a reset link has been sent. The link is valid for a limited time.
            </p>
          ) : (
            <form onSubmit={handleSubmit}>
              {error && (
                <div style={{ backgroundColor: '#1f1117', border: '1px solid #6e2c2c', borderRadius: '6px', padding: '10px 14px', marginBottom: '16px', color: '#f85149', fontSize: '13px' }}>
                  {error}
                </div>
              )}
              <label style={{ display: 'block', color: '#7d8590', fontSize: '13px', marginBottom: '6px', fontWeight: '500' }}>
                Email address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{ ...inputStyle, marginBottom: '20px' }}
                placeholder="you@example.com"
                required
              />
              <button
                type="submit"
                disabled={isLoading}
                style={{ width: '100%', padding: '9px', backgroundColor: isLoading ? '#1c3050' : '#1f6feb', border: '1px solid #388bfd', borderRadius: '6px', color: '#e6edf3', fontSize: '14px', fontWeight: '500', cursor: isLoading ? 'not-allowed' : 'pointer' }}>
                {isLoading ? 'Sending...' : 'Send reset link'}
              </button>
            </form>
          )}
        </div>

        <div style={{ marginTop: '16px', textAlign: 'center', fontSize: '13px' }}>
          <Link to="/login" style={{ color: '#3b82f6', textDecoration: 'none' }}>Back to sign in</Link>
        </div>
      </div>
    </div>
  )
}