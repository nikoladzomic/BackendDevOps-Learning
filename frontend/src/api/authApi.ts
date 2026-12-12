import api from './axiosInstance'
import type { LoginRequest, RegisterRequest, AuthResponse, UserDTO } from '../types'

export const login = async (data: LoginRequest): Promise<AuthResponse> => {
  const response = await api.post<AuthResponse>('/auth/login', data)
  return response.data
}

export const googleLogin = async (idToken: string): Promise<AuthResponse> => {
  const response = await api.post<AuthResponse>('/auth/google', { idToken })
  return response.data
}

export const register = async (data: RegisterRequest): Promise<void> => {
  await api.post('/auth/register', data)
}

export const logout = async (): Promise<void> => {
  await api.post('/auth/logout')
}

export const getMe = async (): Promise<UserDTO> => {
  const response = await api.get<UserDTO>('/auth/me')
  return response.data
}

export const refreshToken = async (): Promise<AuthResponse> => {
  const response = await api.post<AuthResponse>('/auth/refresh')
  return response.data
}