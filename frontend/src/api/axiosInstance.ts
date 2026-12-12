import axios from 'axios'

const api = axios.create({
  baseURL: '/api/v1',         // ide kroz Vite proxy na backend
  withCredentials: true,      // šalje HttpOnly cookie (refresh token)
})

// Request interceptor — dodaje JWT token na svaki zahtev
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Response interceptor — ako dobijemo 401, pokušaj refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    // Auth endpointi sami vracaju 401 za pogresne podatke; to nije istekao token,
    // pa nema refresh-a ni redirecta (inace se stranica osvezi i poruka greske nestane)
    const isAuthEndpoint = /^\/auth\/(login|google|register|refresh|forgot-password|reset-password|verify|resend-verification)/.test(originalRequest?.url ?? '')

    // Ako je 401 i već nismo pokušali refresh
    if (error.response?.status === 401 && !originalRequest._retry && !isAuthEndpoint) {
      originalRequest._retry = true

      try {
        // Refresh token je u HttpOnly cookie — browser ga šalje automatski
        const response = await axios.post('/api/v1/auth/refresh', {}, {
          withCredentials: true
        })

        const newToken = response.data.accessToken
        localStorage.setItem('accessToken', newToken)

        // Ponovi originalni zahtev sa novim tokenom
        originalRequest.headers.Authorization = `Bearer ${newToken}`
        return api(originalRequest)

      } catch {
        // Refresh je pao — obrisi token i redirect na login
        localStorage.removeItem('accessToken')
        window.location.href = '/login'
      }
    }

    return Promise.reject(error)
  }
)

export default api