import { getErrorMessage } from '../utils/errors'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { register } from '../api/authApi'
import { useDemoMode } from '../hooks/useDemoMode'

export default function RegisterPage() {
  const demoMode = useDemoMode()
  const [form, setForm] = useState({ email: '', password: '', firstName: '', lastName: '' })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)
    try {
      await register(form)
      setSuccess(true)
    } catch (err) {
      setError(getErrorMessage(err, 'Registration failed'))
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
    transition: 'border-color 0.15s',
    boxSizing: 'border-box' as const
  }

  if (success) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: '#0d1117', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
        <div style={{
          backgroundColor: '#161b22',
          border: '1px solid #21262d',
          borderRadius: '12px',
          padding: '48px 32px',
          textAlign: 'center',
          maxWidth: '400px',
          width: '100%'
        }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>📬</div>
          <h2 style={{ color: '#e6edf3', fontSize: '20px', fontWeight: '600', margin: '0 0 8px' }}>
            {demoMode ? 'Account created' : 'Check your email'}
          </h2>
          <p style={{ color: '#7d8590', fontSize: '14px', lineHeight: '1.6', margin: '0 0 24px' }}>
            {demoMode ? 'Your account is ready, you can sign in now:' : 'We sent a verification link to'}<br />
            <span style={{ color: '#3b82f6' }}>{form.email}</span>
          </p>
          <Link to="/login" style={{
            display: 'inline-block',
            padding: '8px 20px',
            backgroundColor: '#1f6feb',
            border: '1px solid #388bfd',
            borderRadius: '6px',
            color: '#e6edf3',
            textDecoration: 'none',
            fontSize: '14px',
            fontWeight: '500'
          }}>
            Back to sign in
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#0d1117', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
      <div style={{ width: '100%', maxWidth: '400px' }}>

        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{
            width: '48px', height: '48px',
            backgroundColor: '#161b22',
            border: '1px solid #21262d',
            borderRadius: '12px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 16px',
            fontSize: '22px'
          }}>
            🛒
          </div>
          <h1 style={{ color: '#e6edf3', fontSize: '22px', fontWeight: '600', margin: '0 0 8px' }}>
            Create your account
          </h1>
          <p style={{ color: '#7d8590', fontSize: '14px', margin: 0 }}>
            Join TechGear today
          </p>
        </div>

        <div style={{
          backgroundColor: '#161b22',
          border: '1px solid #21262d',
          borderRadius: '12px',
          padding: '24px'
        }}>
          {error && (
            <div style={{
              backgroundColor: '#1f1117',
              border: '1px solid #6e2c2c',
              borderRadius: '6px',
              padding: '10px 14px',
              marginBottom: '16px',
              color: '#f85149',
              fontSize: '13px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <span>⚠</span> {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
              <div>
                <label style={{ display: 'block', color: '#7d8590', fontSize: '13px', marginBottom: '6px', fontWeight: '500' }}>
                  First name
                </label>
                <input type="text" name="firstName" value={form.firstName}
                  onChange={handleChange} style={inputStyle} required
                  onFocus={e => (e.target.style.borderColor = '#3b82f6')}
                  onBlur={e => (e.target.style.borderColor = '#21262d')} />
              </div>
              <div>
                <label style={{ display: 'block', color: '#7d8590', fontSize: '13px', marginBottom: '6px', fontWeight: '500' }}>
                  Last name
                </label>
                <input type="text" name="lastName" value={form.lastName}
                  onChange={handleChange} style={inputStyle} required
                  onFocus={e => (e.target.style.borderColor = '#3b82f6')}
                  onBlur={e => (e.target.style.borderColor = '#21262d')} />
              </div>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', color: '#7d8590', fontSize: '13px', marginBottom: '6px', fontWeight: '500' }}>
                Email address
              </label>
              <input type="email" name="email" value={form.email}
                onChange={handleChange} style={inputStyle}
                placeholder="you@example.com" required
                onFocus={e => (e.target.style.borderColor = '#3b82f6')}
                onBlur={e => (e.target.style.borderColor = '#21262d')} />
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', color: '#7d8590', fontSize: '13px', marginBottom: '6px', fontWeight: '500' }}>
                Password
              </label>
              <input type="password" name="password" value={form.password}
                onChange={handleChange} style={inputStyle}
                placeholder="Minimum 8 characters" required minLength={8}
                onFocus={e => (e.target.style.borderColor = '#3b82f6')}
                onBlur={e => (e.target.style.borderColor = '#21262d')} />
            </div>

            <button type="submit" disabled={isLoading}
              style={{
                width: '100%',
                padding: '9px',
                backgroundColor: isLoading ? '#1a3d1a' : '#238636',
                border: '1px solid #2ea043',
                borderRadius: '6px',
                color: '#e6edf3',
                fontSize: '14px',
                fontWeight: '500',
                cursor: isLoading ? 'not-allowed' : 'pointer',
                transition: 'background-color 0.15s'
              }}
              onMouseEnter={e => { if (!isLoading) (e.target as HTMLElement).style.backgroundColor = '#2ea043' }}
              onMouseLeave={e => { if (!isLoading) (e.target as HTMLElement).style.backgroundColor = '#238636' }}>
              {isLoading ? 'Creating account...' : 'Create account'}
            </button>
          </form>
        </div>

        <div style={{
          marginTop: '16px',
          padding: '16px',
          border: '1px solid #21262d',
          borderRadius: '8px',
          textAlign: 'center',
          fontSize: '13px',
          color: '#7d8590'
        }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: '#3b82f6', textDecoration: 'none' }}>
            Sign in
          </Link>
        </div>
      </div>
    </div>
  )
}