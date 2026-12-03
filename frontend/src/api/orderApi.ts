import api from './axiosInstance'
import type { OrderDTO, OrderStatus, PagedResponse } from '../types'

export const createOrder = async (): Promise<OrderDTO> => {
  const response = await api.post<OrderDTO>('/orders')
  return response.data
}

export const getMyOrders = async (): Promise<OrderDTO[]> => {
  const response = await api.get<OrderDTO[]>('/orders')
  return response.data
}

export const payOrder = async (id: number): Promise<OrderDTO> => {
  const response = await api.post<OrderDTO>(`/orders/${id}/pay`)
  return response.data
}

export const getMyOrder = async (id: number): Promise<OrderDTO> => {
  const response = await api.get<OrderDTO>(`/orders/${id}`)
  return response.data
}

// Admin
export const getAllOrders = async (page = 0, size = 20): Promise<PagedResponse<OrderDTO>> => {
  const response = await api.get<PagedResponse<OrderDTO>>('/admin/orders', {
    params: { page, size }
  })
  return response.data
}

export const updateOrderStatus = async (id: number, status: OrderStatus): Promise<OrderDTO> => {
  const response = await api.patch<OrderDTO>(`/admin/orders/${id}/status`, null, {
    params: { status }
  })
  return response.data
}