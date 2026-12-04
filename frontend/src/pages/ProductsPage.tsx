import { getErrorMessage } from '../utils/errors'
import { useState, useEffect } from 'react'
import { getProducts, getCategories } from '../api/productApi'
import { addToCart } from '../api/cartApi'
import type { ProductDTO, CategoryDTO } from '../types'
import { useAuth } from '../context/AuthContext'
import { Link } from 'react-router-dom'

export default function ProductsPage() {
  const { isAuthenticated } = useAuth()

  const [products, setProducts] = useState<ProductDTO[]>([])
  const [categories, setCategories] = useState<CategoryDTO[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<number | undefined>()
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const [addingToCart, setAddingToCart] = useState<number | null>(null)
  const [cartSuccess, setCartSuccess] = useState<number | null>(null)
  const [loginPromptFor, setLoginPromptFor] = useState<number | null>(null)
  const [cartError, setCartError] = useState<{ id: number; message: string } | null>(null)

  useEffect(() => {
    getCategories().then(setCategories).catch(() => {})
  }, [])

  useEffect(() => {
    fetchProducts()
    // namerno samo page i selectedCategory: pretraga i cena se salju dugmetom Search
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, selectedCategory])

  const fetchProducts = async () => {
    setIsLoading(true)
    try {
      const response = await getProducts({
        name: search || undefined,
        categoryId: selectedCategory,
        minPrice: minPrice ? Number(minPrice) : undefined,
        maxPrice: maxPrice ? Number(maxPrice) : undefined,
        page,
        size: 12
      })
      setProducts(response.content)
      setTotalPages(response.totalPages)
      setTotalElements(response.totalElements)
    } catch {
      setError('Failed to load products')
    } finally {
      setIsLoading(false)
    }
  }

  const handleAddToCart = async (productId: number) => {
    if (!isAuthenticated) {
      setLoginPromptFor(productId)
      return
    }
    setLoginPromptFor(null)
    setCartError(null)
    setAddingToCart(productId)
    try {
      await addToCart(productId, 1)
      setCartSuccess(productId)
      setTimeout(() => setCartSuccess(null), 2000)
    } catch (err) {
      setCartError({ id: productId, message: getErrorMessage(err, 'Failed to add to cart') })
      setTimeout(() => setCartError(null), 4000)
    } finally {
      setAddingToCart(null)
    }
  }

  return (
    <div className="page" style={{ backgroundColor: '#0f1318', minHeight: '100vh' }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>

        <div style={{ marginBottom: '24px', display: 'flex', alignItems: 'baseline', gap: '12px' }}>
          <h1 style={{ color: '#e6edf3', fontSize: '24px', fontWeight: '600', margin: 0 }}>
            Products
          </h1>
          <span style={{ color: '#7d8590', fontSize: '14px' }}>
            {totalElements} items
          </span>
        </div>

        <div className="filters-grid" style={{ backgroundColor: '#161b22', border: '1px solid #21262d', borderRadius: '10px', padding: '16px', marginBottom: '24px', gap: '10px', alignItems: 'end' }}>
          <div>
            <label style={{ display: 'block', color: '#7d8590', fontSize: '12px', marginBottom: '5px' }}>Search</label>
            <input
              type="text"
              placeholder="Search products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { setPage(0); fetchProducts() } }}
              onFocus={e => (e.target.style.borderColor = '#3b82f6')}
              onBlur={e => (e.target.style.borderColor = '#21262d')}
              style={{ width: '100%', padding: '7px 12px', backgroundColor: '#0d1117', border: '1px solid #21262d', borderRadius: '6px', color: '#e6edf3', fontSize: '13px', outline: 'none' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', color: '#7d8590', fontSize: '12px', marginBottom: '5px' }}>Category</label>
            <select
              value={selectedCategory ?? ''}
              onChange={(e) => { setSelectedCategory(e.target.value ? Number(e.target.value) : undefined); setPage(0) }}
              style={{ width: '100%', padding: '7px 12px', backgroundColor: '#0d1117', border: '1px solid #21262d', borderRadius: '6px', color: '#e6edf3', fontSize: '13px', outline: 'none', cursor: 'pointer' }}
            >
              <option value="">All</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', color: '#7d8590', fontSize: '12px', marginBottom: '5px' }}>Min $</label>
            <input
              type="number"
              placeholder="0"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              onFocus={e => (e.target.style.borderColor = '#3b82f6')}
              onBlur={e => (e.target.style.borderColor = '#21262d')}
              style={{ width: '100%', padding: '7px 12px', backgroundColor: '#0d1117', border: '1px solid #21262d', borderRadius: '6px', color: '#e6edf3', fontSize: '13px', outline: 'none' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', color: '#7d8590', fontSize: '12px', marginBottom: '5px' }}>Max $</label>
            <input
              type="number"
              placeholder="any"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              onFocus={e => (e.target.style.borderColor = '#3b82f6')}
              onBlur={e => (e.target.style.borderColor = '#21262d')}
              style={{ width: '100%', padding: '7px 12px', backgroundColor: '#0d1117', border: '1px solid #21262d', borderRadius: '6px', color: '#e6edf3', fontSize: '13px', outline: 'none' }}
            />
          </div>

          <button
            onClick={() => { setPage(0); fetchProducts() }}
            style={{ padding: '7px 16px', backgroundColor: '#1f6feb', border: '1px solid #388bfd', borderRadius: '6px', color: '#e6edf3', fontSize: '13px', fontWeight: '500', cursor: 'pointer', whiteSpace: 'nowrap' }}
          >
            Search
          </button>
        </div>

        {error && (
          <div style={{ backgroundColor: '#1f1117', border: '1px solid #6e2c2c', borderRadius: '6px', padding: '12px 16px', marginBottom: '16px', color: '#f85149', fontSize: '13px' }}>
            {error}
          </div>
        )}

        {isLoading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '16px' }}>
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} style={{ backgroundColor: '#161b22', borderRadius: '10px', height: '280px', border: '1px solid #21262d' }} />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '80px 0', color: '#7d8590' }}>
            <div style={{ fontSize: '48px', marginBottom: '12px' }}>📦</div>
            <p style={{ fontSize: '16px', margin: '0 0 4px', color: '#e6edf3' }}>No products found</p>
            <p style={{ fontSize: '13px', margin: 0 }}>Try adjusting your filters</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '16px' }}>
            {products.map(product => (
              <div
                key={product.id}
                style={{ backgroundColor: '#161b22', border: '1px solid #21262d', borderRadius: '10px', overflow: 'hidden', transition: 'border-color 0.15s, transform 0.15s' }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = '#30363d'; e.currentTarget.style.transform = 'translateY(-2px)' }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = '#21262d'; e.currentTarget.style.transform = 'translateY(0)' }}
              >
                <div style={{ height: '160px', backgroundColor: '#0d1117', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                  {product.imageUrl ? (
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
                    />
                  ) : (
                    <span style={{ fontSize: '40px', opacity: 0.3 }}>📦</span>
                  )}
                </div>

                <div style={{ padding: '14px' }}>
                  <span style={{ display: 'inline-block', padding: '2px 8px', backgroundColor: '#0d2137', border: '1px solid #1c3d5e', borderRadius: '4px', color: '#58a6ff', fontSize: '11px', fontWeight: '500', marginBottom: '8px' }}>
                    {product.categoryName}
                  </span>

                  <h3 style={{ color: '#e6edf3', fontSize: '14px', fontWeight: '500', margin: '0 0 6px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {product.name}
                  </h3>

                  <p style={{ color: '#7d8590', fontSize: '12px', margin: '0 0 12px', lineHeight: '1.5', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {product.description}
                  </p>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <span style={{ color: '#e6edf3', fontSize: '16px', fontWeight: '600' }}>
                      ${product.price.toFixed(2)}
                    </span>
                    <span style={{ color: product.stock > 0 ? '#3fb950' : '#f85149', fontSize: '12px' }}>
                      {product.stock > 0 ? 'In stock' : 'Out of stock'}
                    </span>
                  </div>

                  <button
                    onClick={() => handleAddToCart(product.id)}
                    disabled={product.stock === 0 || addingToCart === product.id}
                    style={{
                      width: '100%',
                      padding: '7px',
                      borderRadius: '6px',
                      fontSize: '13px',
                      fontWeight: '500',
                      cursor: product.stock === 0 ? 'not-allowed' : 'pointer',
                      transition: 'all 0.15s',
                      border: cartSuccess === product.id ? '1px solid #2ea043' : product.stock === 0 ? '1px solid #21262d' : '1px solid #388bfd',
                      backgroundColor: cartSuccess === product.id ? '#122118' : product.stock === 0 ? '#161b22' : '#1f6feb',
                      color: cartSuccess === product.id ? '#3fb950' : product.stock === 0 ? '#484f58' : '#e6edf3'
                    }}
                  >
                    {cartSuccess === product.id ? '✓ Added to cart' : addingToCart === product.id ? 'Adding...' : 'Add to cart'}
                  </button>
                  {cartError?.id === product.id && (
                    <p style={{ margin: '8px 0 0', fontSize: '12px', color: '#f85149', textAlign: 'center' }}>
                      {cartError.message}
                    </p>
                  )}

                  {loginPromptFor === product.id && (
                    <p style={{ margin: '8px 0 0', fontSize: '12px', color: '#7d8590', textAlign: 'center' }}>
                      <Link to="/login" style={{ color: '#3b82f6', textDecoration: 'none' }}>Sign in</Link> to add items to your cart
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', marginTop: '32px' }}>
            <button
              onClick={() => setPage(p => p - 1)}
              disabled={page === 0}
              style={{ padding: '6px 14px', backgroundColor: '#161b22', border: '1px solid #21262d', borderRadius: '6px', color: page === 0 ? '#484f58' : '#e6edf3', cursor: page === 0 ? 'not-allowed' : 'pointer', fontSize: '13px' }}
            >
              ← Previous
            </button>
            <span style={{ color: '#7d8590', fontSize: '13px' }}>
              Page {page + 1} of {totalPages}
            </span>
            <button
              onClick={() => setPage(p => p + 1)}
              disabled={page >= totalPages - 1}
              style={{ padding: '6px 14px', backgroundColor: '#161b22', border: '1px solid #21262d', borderRadius: '6px', color: page >= totalPages - 1 ? '#484f58' : '#e6edf3', cursor: page >= totalPages - 1 ? 'not-allowed' : 'pointer', fontSize: '13px' }}
            >
              Next →
            </button>
          </div>
        )}

      </div>
    </div>
  )
}