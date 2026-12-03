// ─── Auth ────────────────────────────────────────────────────────────────────

export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest {
  email: string
  password: string
  firstName: string
  lastName: string
}

export interface AuthResponse {
  accessToken: string
}

// ─── User ────────────────────────────────────────────────────────────────────

export interface UserDTO {
  id: number
  email: string
  firstName: string
  lastName: string
  roles: string[]
  enabled: boolean
  createdAt: string
}

// ─── Product ─────────────────────────────────────────────────────────────────

export interface ProductDTO {
  id: number
  name: string
  description: string
  price: number
  stock: number
  imageUrl: string
  active: boolean
  categoryId: number
  categoryName: string
  createdAt: string
}

export interface CreateProductRequest {
  name: string
  description: string
  price: number
  stock: number
  imageUrl: string
  categoryId: number
}

// ─── Category ────────────────────────────────────────────────────────────────

export interface CategoryDTO {
  id: number
  name: string
  description: string
  active: boolean
}

export interface CreateCategoryRequest {
  name: string
  description: string
}

// ─── Cart ────────────────────────────────────────────────────────────────────

export interface CartItemDTO {
  id: number
  productId: number
  productName: string
  productImageUrl: string
  unitPrice: number
  quantity: number
  stock: number
  subtotal: number
}

export interface CartDTO {
  id: number
  items: CartItemDTO[]
  totalPrice: number
  totalItems: number
  updatedAt: string
}

// ─── Order ───────────────────────────────────────────────────────────────────

export type OrderStatus = 'PENDING' | 'PAID' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED'

export interface OrderItemDTO {
  id: number
  productId: number
  productName: string
  unitPrice: number
  quantity: number
  subtotal: number
}

export interface OrderDTO {
  id: number
  status: OrderStatus
  totalPrice: number
  items: OrderItemDTO[]
  paidAt?: string | null
  createdAt: string
  updatedAt: string
}

// ─── Pagination ───────────────────────────────────────────────────────────────

export interface PagedResponse<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  last: boolean
}