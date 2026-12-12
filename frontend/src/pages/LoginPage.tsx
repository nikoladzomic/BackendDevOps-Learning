import { getErrorMessage } from '../utils/errors'
import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useNavigate, Link } from 'react-router-dom'
import { usePublicConfig } from '../hooks/usePublicConfig'
import GoogleButton from '../components/GoogleButton'

export default function LoginPage() {
  const { login, loginWithGoogle } = useAuth()
  const { googleClientId } = usePublicConfig()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)
    try {
      await login(email, password)
      navigate('/products')
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid email or password'))
    } finally {
      setIsLoading(false)
    }
  }

  const handleGoogle = async (credential: string) => {
    setError('')
    try {
      await loginWithGoogle(credential)
      navigate('/products')
    } catch (err) {
      setError(getErrorMessage(err, 'Google sign-in failed'))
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
    transition: 'border-color 0.15s'
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#0d1117', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
      <div style={{ width: '100%', maxWidth: '400px' }}>

        {/* Logo */}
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
            Sign in to TechGear
          </h1>
          <p style={{ color: '#7d8590', fontSize: '14px', margin: 0 }}>
            Welcome back
          </p>
        </div>

        {/* Card */}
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
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', color: '#7d8590', fontSize: '13px', marginBottom: '6px', fontWeight: '500' }}>
                Email address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={inputStyle}
                onFocus={e => (e.target.style.borderColor = '#3b82f6')}
                onBlur={e => (e.target.style.borderColor = '#21262d')}
                placeholder="you@example.com"
                required
              />
            </div>

            <div style={{ marginBottom: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                <label style={{ color: '#7d8590', fontSize: '13px', fontWeight: '500' }}>
                  Password
                </label>
                <Link to="/forgot-password" style={{ color: '#3b82f6', fontSize: '12px', textDecoration: 'none' }}>
                  Forgot password?
                </Link>
              </div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={inputStyle}
                onFocus={e => (e.target.style.borderColor = '#3b82f6')}
                onBlur={e => (e.target.style.borderColor = '#21262d')}
                placeholder="Your password"
                required
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              style={{
                width: '100%',
                padding: '9px',
                backgroundColor: isLoading ? '#1c3050' : '#1f6feb',
                border: '1px solid #388bfd',
                borderRadius: '6px',
                color: '#e6edf3',
                fontSize: '14px',
                fontWeight: '500',
                cursor: isLoading ? 'not-allowed' : 'pointer',
                transition: 'background-color 0.15s'
              }}
              onMouseEnter={e => { if (!isLoading) (e.target as HTMLElement).style.backgroundColor = '#388bfd' }}
              onMouseLeave={e => { if (!isLoading) (e.target as HTMLElement).style.backgroundColor = '#1f6feb' }}>
              {isLoading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          {googleClientId && (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: '16px 0', color: '#7d8590', fontSize: '12px' }}>
                <div style={{ flex: 1, height: '1px', backgroundColor: '#21262d' }} />
                or
                <div style={{ flex: 1, height: '1px', backgroundColor: '#21262d' }} />
              </div>
              <GoogleButton clientId={googleClientId} onCredential={handleGoogle} />
            </>
          )}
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
          New to TechGear?{' '}
          <Link to="/register" style={{ color: '#3b82f6', textDecoration: 'none' }}>
            Create an account
          </Link>
        </div>
      </div>
    </div>
  )
}