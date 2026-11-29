import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useState } from 'react'

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  const handleLogout = async () => {
    setIsLoggingOut(true)
    await logout()
    navigate('/login')
    setIsLoggingOut(false)
  }

  const isActive = (path: string) => location.pathname === path

  const linkStyle = (path: string) => ({
    color: isActive(path) ? '#e6edf3' : '#7d8590',
    fontWeight: isActive(path) ? '500' : '400',
    borderBottom: isActive(path) ? '2px solid #3b82f6' : '2px solid transparent',
    paddingBottom: '2px',
    transition: 'color 0.15s'
  })

  return (
    <nav style={{
      backgroundColor: '#161b22',
      borderBottom: '1px solid #21262d',
      position: 'sticky',
      top: 0,
      zIndex: 100
    }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 24px' }}
        className="flex items-center justify-between h-14">

        <div className="flex items-center gap-8">
          <Link to="/products" style={{ textDecoration: 'none' }}>
            <span style={{ color: '#e6edf3', fontWeight: '700', fontSize: '16px', letterSpacing: '-0.3px' }}>
              TechGear
            </span>
          </Link>

          <div className="flex items-center gap-6" style={{ fontSize: '14px' }}>
            <Link to="/products" style={{ ...linkStyle('/products'), textDecoration: 'none' }}>
              Products
            </Link>
            {isAuthenticated && (
              <>
                <Link to="/cart" style={{ ...linkStyle('/cart'), textDecoration: 'none' }}>
                  Cart
                </Link>
                <Link to="/orders" style={{ ...linkStyle('/orders'), textDecoration: 'none' }}>
                  Orders
                </Link>
              </>
            )}
            {isAdmin && (
              <Link to="/admin" style={{ ...linkStyle('/admin'), textDecoration: 'none', color: isActive('/admin') ? '#3b82f6' : '#3b82f6', opacity: isActive('/admin') ? 1 : 0.7 }}>
                Admin
              </Link>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3" style={{ fontSize: '14px' }}>
          {isAuthenticated ? (
            <>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '4px 10px',
                backgroundColor: '#0d1117',
                border: '1px solid #21262d',
                borderRadius: '6px'
              }}>
                <div style={{
                  width: '20px', height: '20px',
                  borderRadius: '50%',
                  backgroundColor: '#3b82f6',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '11px', fontWeight: '600', color: 'white'
                }}>
                  {user?.firstName?.[0]?.toUpperCase()}
                </div>
                <span style={{ color: '#7d8590' }}>{user?.firstName}</span>
              </div>
              <button onClick={handleLogout} disabled={isLoggingOut}
                style={{
                  backgroundColor: 'transparent',
                  border: '1px solid #21262d',
                  borderRadius: '6px',
                  padding: '5px 12px',
                  color: '#7d8590',
                  cursor: 'pointer',
                  fontSize: '13px',
                  transition: 'all 0.15s'
                }}
                onMouseEnter={e => {
                  (e.target as HTMLElement).style.borderColor = '#f85149'
                  ;(e.target as HTMLElement).style.color = '#f85149'
                }}
                onMouseLeave={e => {
                  (e.target as HTMLElement).style.borderColor = '#21262d'
                  ;(e.target as HTMLElement).style.color = '#7d8590'
                }}>
                {isLoggingOut ? 'Logging out...' : 'Sign out'}
              </button>
            </>
          ) : (
            <>
              <Link to="/login" style={{
                color: '#7d8590', textDecoration: 'none', fontSize: '13px',
                padding: '5px 12px', borderRadius: '6px',
                border: '1px solid transparent', transition: 'all 0.15s'
              }}
              onMouseEnter={e => (e.currentTarget.style.color = '#e6edf3')}
              onMouseLeave={e => (e.currentTarget.style.color = '#7d8590')}>
                Sign in
              </Link>
              <Link to="/register" style={{
                backgroundColor: '#238636',
                color: '#e6edf3',
                textDecoration: 'none',
                fontSize: '13px',
                padding: '5px 14px',
                borderRadius: '6px',
                fontWeight: '500',
                border: '1px solid #2ea043',
                transition: 'background-color 0.15s'
              }}
              onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#2ea043')}
              onMouseLeave={e => (e.currentTarget.style.backgroundColor = '#238636')}>
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  )
}