import api from './axiosInstance'
import type{ ProductDTO, CategoryDTO, PagedResponse,
         CreateProductRequest, CreateCategoryRequest } from '../types'

export const getProducts = async (params?: {
  name?: string
  categoryId?: number
  minPrice?: number
  maxPrice?: number
  page?: number
  size?: number
  sortBy?: string
  sortDirection?: string
}): Promise<PagedResponse<ProductDTO>> => {
  const response = await api.get<PagedResponse<ProductDTO>>('/products', { params })
  return response.data
}

export const getProduct = async (id: number): Promise<ProductDTO> => {
  const response = await api.get<ProductDTO>(`/products/${id}`)
  return response.data
}

export const getCategories = async (): Promise<CategoryDTO[]> => {
  const response = await api.get<CategoryDTO[]>('/categories')
  return response.data
}

// Admin
export const createProduct = async (data: CreateProductRequest): Promise<ProductDTO> => {
  const response = await api.post<ProductDTO>('/admin/products', data)
  return response.data
}

export const updateProduct = async (id: number, data: CreateProductRequest): Promise<ProductDTO> => {
  const response = await api.put<ProductDTO>(`/admin/products/${id}`, data)
  return response.data
}

export const deleteProduct = async (id: number): Promise<void> => {
  await api.delete(`/admin/products/${id}`)
}

export const createCategory = async (data: CreateCategoryRequest): Promise<CategoryDTO> => {
  const response = await api.post<CategoryDTO>('/admin/categories', data)
  return response.data
}