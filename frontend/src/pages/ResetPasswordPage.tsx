import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api from '../api/axiosInstance'
import { getErrorMessage } from '../utils/errors'

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState(token ? '' : 'Reset token is missing.')
  const [done, setDone] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }
    setIsLoading(true)
    try {
      await api.post('/auth/reset-password', { token, newPassword: password })
      setDone(true)
    } catch (err) {
      setError(getErrorMessage(err, 'Reset failed. The link may be invalid or expired.'))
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
    outline: 'none',
    marginBottom: '16px'
  }
  const labelStyle = { display: 'block', color: '#7d8590', fontSize: '13px', marginBottom: '6px', fontWeight: '500' }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#0d1117', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
      <div style={{ width: '100%', maxWidth: '400px' }}>
        <h1 style={{ color: '#e6edf3', fontSize: '22px', fontWeight: '600', margin: '0 0 24px', textAlign: 'center' }}>
          Choose a new password
        </h1>

        <div style={{ backgroundColor: '#161b22', border: '1px solid #21262d', borderRadius: '12px', padding: '24px' }}>
          {done ? (
            <div style={{ textAlign: 'center' }}>
              <p style={{ color: '#e6edf3', fontSize: '14px', margin: '0 0 16px' }}>
                Your password has been changed. You can sign in with the new password.
              </p>
              <Link to="/login" style={{ display: 'inline-block', padding: '8px 20px', backgroundColor: '#1f6feb', border: '1px solid #388bfd', borderRadius: '6px', color: '#e6edf3', textDecoration: 'none', fontSize: '14px', fontWeight: '500' }}>
                Go to sign in
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              {error && (
                <div style={{ backgroundColor: '#1f1117', border: '1px solid #6e2c2c', borderRadius: '6px', padding: '10px 14px', marginBottom: '16px', color: '#f85149', fontSize: '13px' }}>
                  {error}
                </div>
              )}
              <label style={labelStyle}>New password</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} style={inputStyle} placeholder="At least 8 characters" required />
              <label style={labelStyle}>Confirm password</label>
              <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} style={inputStyle} placeholder="Repeat the password" required />
              <button
                type="submit"
                disabled={isLoading || !token}
                style={{ width: '100%', padding: '9px', backgroundColor: isLoading || !token ? '#1c3050' : '#1f6feb', border: '1px solid #388bfd', borderRadius: '6px', color: '#e6edf3', fontSize: '14px', fontWeight: '500', cursor: isLoading || !token ? 'not-allowed' : 'pointer' }}>
                {isLoading ? 'Saving...' : 'Reset password'}
              </button>
            </form>
          )}
        </div>

        {!done && (
          <div style={{ marginTop: '16px', textAlign: 'center', fontSize: '13px' }}>
            <Link to="/login" style={{ color: '#3b82f6', textDecoration: 'none' }}>Back to sign in</Link>
          </div>
        )}
      </div>
    </div>
  )
}