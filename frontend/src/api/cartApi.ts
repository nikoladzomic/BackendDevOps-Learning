import api from './axiosInstance'
import type { CartDTO } from '../types'

export const getCart = async (): Promise<CartDTO> => {
  const response = await api.get<CartDTO>('/cart')
  return response.data
}

export const addToCart = async (productId: number, quantity: number): Promise<CartDTO> => {
  const response = await api.post<CartDTO>('/cart/items', { productId, quantity })
  return response.data
}

export const updateCartItem = async (itemId: number, quantity: number): Promise<CartDTO> => {
  const response = await api.put<CartDTO>(`/cart/items/${itemId}`, { quantity })
  return response.data
}

export const removeFromCart = async (itemId: number): Promise<CartDTO> => {
  const response = await api.delete<CartDTO>(`/cart/items/${itemId}`)
  return response.data
}

export const clearCart = async (): Promise<void> => {
  await api.delete('/cart')
}