import { createContext, useContext, useState, useEffect } from 'react'
import type { ReactNode } from 'react'
import type { UserDTO } from '../types'
import { getMe, login as loginApi, logout as logoutApi, googleLogin as googleLoginApi } from '../api/authApi'

interface AuthContextType {
  user: UserDTO | null
  isLoading: boolean
  isAuthenticated: boolean
  isAdmin: boolean
  login: (email: string, password: string) => Promise<void>
  loginWithGoogle: (idToken: string) => Promise<void>
  logout: () => Promise<void>
}

// createContext kreira "kanal" kroz koji podaci teku kroz celu aplikaciju
const AuthContext = createContext<AuthContextType | null>(null)

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<UserDTO | null>(null)
  const [isLoading, setIsLoading] = useState(() => !!localStorage.getItem('accessToken'))

  // Proveri da li je korisnik već ulogovan pri pokretanju aplikacije
  useEffect(() => {
    const token = localStorage.getItem('accessToken')
    if (token) {
      getMe()
        .then(setUser)
        .catch(() => localStorage.removeItem('accessToken'))
        .finally(() => setIsLoading(false))
    }
  }, [])

  const login = async (email: string, password: string) => {
    const response = await loginApi({ email, password })
    localStorage.setItem('accessToken', response.accessToken)
    const userData = await getMe()
    setUser(userData)
  }

  const loginWithGoogle = async (idToken: string) => {
    const response = await googleLoginApi(idToken)
    localStorage.setItem('accessToken', response.accessToken)
    const userData = await getMe()
    setUser(userData)
  }

  const logout = async () => {
    await logoutApi()
    localStorage.removeItem('accessToken')
    setUser(null)
  }

  const isAdmin = user?.roles.includes('ROLE_ADMIN') ?? false

  return (
    <AuthContext.Provider value={{
      user,
      isLoading,
      isAuthenticated: !!user,
      isAdmin,
      login,
      loginWithGoogle,
      logout
    }}>
      {children}
    </AuthContext.Provider>
  )
}

// Custom hook — umesto da svuda pišeš useContext(AuthContext)
// Hook i provider su namerno u istom fajlu (Context); fast refresh ogranicenje je svesno prihvaceno
// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}