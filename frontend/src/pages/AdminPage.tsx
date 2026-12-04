import { getErrorMessage } from '../utils/errors'
import { useState, useEffect, useCallback } from 'react'
import { getProducts, getCategories, createProduct, updateProduct, deleteProduct, createCategory } from '../api/productApi'
import { getAllOrders, updateOrderStatus } from '../api/orderApi'
import type { ProductDTO, CategoryDTO, CreateProductRequest, OrderDTO, OrderStatus } from '../types'

const statusOptions: OrderStatus[] = ['CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED']

const statusConfig: Record<OrderStatus, { color: string; bg: string; border: string }> = {
  CONFIRMED: { color: '#58a6ff', bg: '#0d1f2d', border: '#1c3d5e' },
  SHIPPED:   { color: '#a371f7', bg: '#1a0f2e', border: '#3d1f6e' },
  DELIVERED: { color: '#3fb950', bg: '#0d1f12', border: '#1a4d2e' },
  CANCELLED: { color: '#f85149', bg: '#1f0d0d', border: '#6e2c2c' }
}

type Tab = 'products' | 'orders' | 'categories'

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<Tab>('products')
  const [products, setProducts] = useState<ProductDTO[]>([])
  const [categories, setCategories] = useState<CategoryDTO[]>([])
  const [orders, setOrders] = useState<OrderDTO[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Product form
  const [showProductForm, setShowProductForm] = useState(false)
  const [editingProduct, setEditingProduct] = useState<ProductDTO | null>(null)
  const [productForm, setProductForm] = useState<CreateProductRequest>({
    name: '', description: '', price: 0, stock: 0, imageUrl: '', categoryId: 0
  })

  // Category form
  const [showCategoryForm, setShowCategoryForm] = useState(false)
  const [categoryForm, setCategoryForm] = useState({ name: '', description: '' })

  const loadData = useCallback(async () => {
    setIsLoading(true)
    setError('')
    try {
      if (activeTab === 'products' || activeTab === 'categories') {
        const [p, c] = await Promise.all([
          getProducts({ size: 100 }),
          getCategories()
        ])
        setProducts(p.content)
        setCategories(c)
      } else if (activeTab === 'orders') {
        const o = await getAllOrders(0, 50)
        setOrders(o.content)
      }
    } catch {
      setError('Failed to load data')
    } finally {
      setIsLoading(false)
    }
  }, [activeTab])

  useEffect(() => {
    loadData()
  }, [loadData])

  const showSuccess = (msg: string) => {
    setSuccess(msg)
    setTimeout(() => setSuccess(''), 3000)
  }

  const handleSaveProduct = async () => {
    try {
      if (editingProduct) {
        await updateProduct(editingProduct.id, productForm)
        showSuccess('Product updated')
      } else {
        await createProduct(productForm)
        showSuccess('Product created')
      }
      setShowProductForm(false)
      setEditingProduct(null)
      setProductForm({ name: '', description: '', price: 0, stock: 0, imageUrl: '', categoryId: 0 })
      loadData()
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save product'))
    }
  }

  const handleDeleteProduct = async (id: number) => {
    if (!confirm('Delete this product?')) return
    try {
      await deleteProduct(id)
      showSuccess('Product deleted')
      loadData()
    } catch {
      setError('Failed to delete product')
    }
  }

  const handleEditProduct = (product: ProductDTO) => {
    setEditingProduct(product)
    setProductForm({
      name: product.name,
      description: product.description,
      price: product.price,
      stock: product.stock,
      imageUrl: product.imageUrl || '',
      categoryId: product.categoryId
    })
    setShowProductForm(true)
  }

  const handleSaveCategory = async () => {
    try {
      await createCategory(categoryForm)
      showSuccess('Category created')
      setShowCategoryForm(false)
      setCategoryForm({ name: '', description: '' })
      loadData()
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save category'))
    }
  }

  const handleUpdateOrderStatus = async (orderId: number, status: OrderStatus) => {
    try {
      await updateOrderStatus(orderId, status)
      showSuccess('Order status updated')
      loadData()
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid status transition'))
    }
  }

  const inputStyle = {
    width: '100%',
    padding: '7px 12px',
    backgroundColor: '#0d1117',
    border: '1px solid #21262d',
    borderRadius: '6px',
    color: '#e6edf3',
    fontSize: '13px',
    outline: 'none',
    boxSizing: 'border-box' as const
  }

  const tabs: { key: Tab; label: string }[] = [
    { key: 'products', label: 'Products' },
    { key: 'orders', label: 'Orders' },
    { key: 'categories', label: 'Categories' }
  ]

  return (
    <div className="page" style={{ backgroundColor: '#0f1318', minHeight: '100vh' }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>

        <h1 style={{ color: '#e6edf3', fontSize: '24px', fontWeight: '600', margin: '0 0 24px' }}>
          Admin Panel
        </h1>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: '4px', backgroundColor: '#161b22', border: '1px solid #21262d', borderRadius: '8px', padding: '4px', marginBottom: '24px', width: 'fit-content' }}>
          {tabs.map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              style={{
                padding: '6px 16px',
                borderRadius: '6px',
                border: 'none',
                backgroundColor: activeTab === tab.key ? '#21262d' : 'transparent',
                color: activeTab === tab.key ? '#e6edf3' : '#7d8590',
                fontSize: '13px',
                fontWeight: activeTab === tab.key ? '500' : '400',
                cursor: 'pointer',
                transition: 'all 0.15s'
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Notifications */}
        {error && (
          <div style={{ backgroundColor: '#1f1117', border: '1px solid #6e2c2c', borderRadius: '6px', padding: '10px 14px', marginBottom: '16px', color: '#f85149', fontSize: '13px' }}>
            {error}
          </div>
        )}
        {success && (
          <div style={{ backgroundColor: '#0d1f12', border: '1px solid #1a4d2e', borderRadius: '6px', padding: '10px 14px', marginBottom: '16px', color: '#3fb950', fontSize: '13px' }}>
            ✓ {success}
          </div>
        )}

        {/* Products Tab */}
        {isLoading && (
          <div style={{ color: '#7d8590', fontSize: '14px', marginBottom: '16px' }}>Loading...</div>
        )}

        {activeTab === 'products' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <span style={{ color: '#7d8590', fontSize: '14px' }}>{products.length} products</span>
              <button
                onClick={() => { setEditingProduct(null); setProductForm({ name: '', description: '', price: 0, stock: 0, imageUrl: '', categoryId: categories[0]?.id || 0 }); setShowProductForm(true) }}
                style={{ padding: '7px 14px', backgroundColor: '#238636', border: '1px solid #2ea043', borderRadius: '6px', color: '#e6edf3', fontSize: '13px', fontWeight: '500', cursor: 'pointer' }}
              >
                + Add product
              </button>
            </div>

            {/* Product form */}
            {showProductForm && (
              <div style={{ backgroundColor: '#161b22', border: '1px solid #21262d', borderRadius: '10px', padding: '20px', marginBottom: '16px' }}>
                <h3 style={{ color: '#e6edf3', fontSize: '15px', fontWeight: '500', margin: '0 0 16px' }}>
                  {editingProduct ? 'Edit product' : 'New product'}
                </h3>
                <div className="form-grid" style={{ gap: '12px', marginBottom: '12px' }}>
                  <div>
                    <label style={{ display: 'block', color: '#7d8590', fontSize: '12px', marginBottom: '5px' }}>Name</label>
                    <input value={productForm.name} onChange={e => setProductForm(p => ({ ...p, name: e.target.value }))} style={inputStyle} onFocus={e => (e.target.style.borderColor = '#3b82f6')} onBlur={e => (e.target.style.borderColor = '#21262d')} />
                  </div>
                  <div>
                    <label style={{ display: 'block', color: '#7d8590', fontSize: '12px', marginBottom: '5px' }}>Category</label>
                    <select value={productForm.categoryId} onChange={e => setProductForm(p => ({ ...p, categoryId: Number(e.target.value) }))} style={{ ...inputStyle, cursor: 'pointer' }}>
                      {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', color: '#7d8590', fontSize: '12px', marginBottom: '5px' }}>Price ($)</label>
                    <input type="number" value={productForm.price} onChange={e => setProductForm(p => ({ ...p, price: Number(e.target.value) }))} style={inputStyle} onFocus={e => (e.target.style.borderColor = '#3b82f6')} onBlur={e => (e.target.style.borderColor = '#21262d')} />
                  </div>
                  <div>
                    <label style={{ display: 'block', color: '#7d8590', fontSize: '12px', marginBottom: '5px' }}>Stock</label>
                    <input type="number" value={productForm.stock} onChange={e => setProductForm(p => ({ ...p, stock: Number(e.target.value) }))} style={inputStyle} onFocus={e => (e.target.style.borderColor = '#3b82f6')} onBlur={e => (e.target.style.borderColor = '#21262d')} />
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={{ display: 'block', color: '#7d8590', fontSize: '12px', marginBottom: '5px' }}>Image URL</label>
                    <input value={productForm.imageUrl} onChange={e => setProductForm(p => ({ ...p, imageUrl: e.target.value }))} style={inputStyle} placeholder="https://..." onFocus={e => (e.target.style.borderColor = '#3b82f6')} onBlur={e => (e.target.style.borderColor = '#21262d')} />
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={{ display: 'block', color: '#7d8590', fontSize: '12px', marginBottom: '5px' }}>Description</label>
                    <textarea value={productForm.description} onChange={e => setProductForm(p => ({ ...p, description: e.target.value }))}
                      style={{ ...inputStyle, height: '80px', resize: 'vertical' as const }}
                      onFocus={e => (e.target.style.borderColor = '#3b82f6')} onBlur={e => (e.target.style.borderColor = '#21262d')} />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button onClick={handleSaveProduct} style={{ padding: '7px 16px', backgroundColor: '#1f6feb', border: '1px solid #388bfd', borderRadius: '6px', color: '#e6edf3', fontSize: '13px', fontWeight: '500', cursor: 'pointer' }}>
                    {editingProduct ? 'Update' : 'Create'}
                  </button>
                  <button onClick={() => setShowProductForm(false)} style={{ padding: '7px 16px', backgroundColor: 'transparent', border: '1px solid #21262d', borderRadius: '6px', color: '#7d8590', fontSize: '13px', cursor: 'pointer' }}>
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Products table */}
            <div className="table-wrap" style={{ backgroundColor: '#161b22', border: '1px solid #21262d', borderRadius: '10px' }}>
              <table className="admin-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #21262d' }}>
                    {['Product', 'Category', 'Price', 'Stock', 'Status', 'Actions'].map(h => (
                      <th key={h} style={{ padding: '10px 16px', color: '#7d8590', fontSize: '12px', fontWeight: '500', textAlign: 'left', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {products.map(product => (
                    <tr key={product.id} style={{ borderBottom: '1px solid #21262d' }}
                      onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#1c2128')}
                      onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}>
                      <td style={{ padding: '12px 16px' }}>
                        <p style={{ color: '#e6edf3', fontSize: '13px', margin: '0 0 2px', fontWeight: '500' }}>{product.name}</p>
                        <p style={{ color: '#7d8590', fontSize: '12px', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '200px' }}>{product.description}</p>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span style={{ padding: '2px 8px', backgroundColor: '#0d2137', border: '1px solid #1c3d5e', borderRadius: '4px', color: '#58a6ff', fontSize: '11px' }}>{product.categoryName}</span>
                      </td>
                      <td style={{ padding: '12px 16px', color: '#e6edf3', fontSize: '13px', fontWeight: '500' }}>
                        ${product.price.toFixed(2)}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span style={{ color: product.stock > 5 ? '#3fb950' : product.stock > 0 ? '#d29922' : '#f85149', fontSize: '13px' }}>
                          {product.stock}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span style={{ padding: '2px 8px', backgroundColor: product.active ? '#0d1f12' : '#1f0d0d', border: `1px solid ${product.active ? '#1a4d2e' : '#6e2c2c'}`, borderRadius: '4px', color: product.active ? '#3fb950' : '#f85149', fontSize: '11px' }}>
                          {product.active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button onClick={() => handleEditProduct(product)}
                            style={{ padding: '4px 10px', backgroundColor: 'transparent', border: '1px solid #21262d', borderRadius: '5px', color: '#7d8590', fontSize: '12px', cursor: 'pointer' }}
                            onMouseEnter={e => { (e.currentTarget.style.borderColor = '#388bfd'); (e.currentTarget.style.color = '#58a6ff') }}
                            onMouseLeave={e => { (e.currentTarget.style.borderColor = '#21262d'); (e.currentTarget.style.color = '#7d8590') }}>
                            Edit
                          </button>
                          <button onClick={() => handleDeleteProduct(product.id)}
                            style={{ padding: '4px 10px', backgroundColor: 'transparent', border: '1px solid #21262d', borderRadius: '5px', color: '#7d8590', fontSize: '12px', cursor: 'pointer' }}
                            onMouseEnter={e => { (e.currentTarget.style.borderColor = '#6e2c2c'); (e.currentTarget.style.color = '#f85149') }}
                            onMouseLeave={e => { (e.currentTarget.style.borderColor = '#21262d'); (e.currentTarget.style.color = '#7d8590') }}>
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Orders Tab */}
        {activeTab === 'orders' && (
          <div>
            <span style={{ color: '#7d8590', fontSize: '14px', display: 'block', marginBottom: '16px' }}>{orders.length} orders</span>
            <div className="table-wrap" style={{ backgroundColor: '#161b22', border: '1px solid #21262d', borderRadius: '10px' }}>
              <table className="admin-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #21262d' }}>
                    {['Order', 'User', 'Date', 'Total', 'Status', 'Update status'].map(h => (
                      <th key={h} style={{ padding: '10px 16px', color: '#7d8590', fontSize: '12px', fontWeight: '500', textAlign: 'left', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {orders.map(order => {
                    const s = statusConfig[order.status]
                    return (
                      <tr key={order.id} style={{ borderBottom: '1px solid #21262d' }}
                        onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#1c2128')}
                        onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}>
                        <td style={{ padding: '12px 16px', color: '#e6edf3', fontSize: '13px', fontWeight: '500' }}>
                          #{order.id}
                        </td>
                        <td style={{ padding: '12px 16px', color: '#e6edf3', fontSize: '13px' }}>
                          {order.userEmail ?? '-'}
                        </td>
                        <td style={{ padding: '12px 16px', color: '#7d8590', fontSize: '13px' }}>
                          {new Date(order.createdAt).toLocaleDateString()}
                        </td>
                        <td style={{ padding: '12px 16px', color: '#e6edf3', fontSize: '13px', fontWeight: '500' }}>
                          ${order.totalPrice.toFixed(2)}
                        </td>
                        <td style={{ padding: '12px 16px' }}>
                          <span style={{ padding: '3px 10px', backgroundColor: s.bg, border: `1px solid ${s.border}`, borderRadius: '20px', color: s.color, fontSize: '12px', fontWeight: '500' }}>
                            {order.status}
                          </span>
                        </td>
                        <td style={{ padding: '12px 16px' }}>
                          <select
                            value={order.status}
                            onChange={e => handleUpdateOrderStatus(order.id, e.target.value as OrderStatus)}
                            style={{ padding: '5px 10px', backgroundColor: '#0d1117', border: '1px solid #21262d', borderRadius: '6px', color: '#e6edf3', fontSize: '12px', cursor: 'pointer', outline: 'none' }}
                          >
                            {statusOptions.map(s => <option key={s} value={s}>{s}</option>)}
                          </select>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Categories Tab */}
        {activeTab === 'categories' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <span style={{ color: '#7d8590', fontSize: '14px' }}>{categories.length} categories</span>
              <button
                onClick={() => setShowCategoryForm(true)}
                style={{ padding: '7px 14px', backgroundColor: '#238636', border: '1px solid #2ea043', borderRadius: '6px', color: '#e6edf3', fontSize: '13px', fontWeight: '500', cursor: 'pointer' }}
              >
                + Add category
              </button>
            </div>

            {showCategoryForm && (
              <div style={{ backgroundColor: '#161b22', border: '1px solid #21262d', borderRadius: '10px', padding: '20px', marginBottom: '16px' }}>
                <h3 style={{ color: '#e6edf3', fontSize: '15px', fontWeight: '500', margin: '0 0 16px' }}>New category</h3>
                <div className="form-grid" style={{ gap: '12px', marginBottom: '12px' }}>
                  <div>
                    <label style={{ display: 'block', color: '#7d8590', fontSize: '12px', marginBottom: '5px' }}>Name</label>
                    <input value={categoryForm.name} onChange={e => setCategoryForm(p => ({ ...p, name: e.target.value }))} style={inputStyle} onFocus={e => (e.target.style.borderColor = '#3b82f6')} onBlur={e => (e.target.style.borderColor = '#21262d')} />
                  </div>
                  <div>
                    <label style={{ display: 'block', color: '#7d8590', fontSize: '12px', marginBottom: '5px' }}>Description</label>
                    <input value={categoryForm.description} onChange={e => setCategoryForm(p => ({ ...p, description: e.target.value }))} style={inputStyle} onFocus={e => (e.target.style.borderColor = '#3b82f6')} onBlur={e => (e.target.style.borderColor = '#21262d')} />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button onClick={handleSaveCategory} style={{ padding: '7px 16px', backgroundColor: '#1f6feb', border: '1px solid #388bfd', borderRadius: '6px', color: '#e6edf3', fontSize: '13px', fontWeight: '500', cursor: 'pointer' }}>
                    Create
                  </button>
                  <button onClick={() => setShowCategoryForm(false)} style={{ padding: '7px 16px', backgroundColor: 'transparent', border: '1px solid #21262d', borderRadius: '6px', color: '#7d8590', fontSize: '13px', cursor: 'pointer' }}>
                    Cancel
                  </button>
                </div>
              </div>
            )}

            <div className="table-wrap" style={{ backgroundColor: '#161b22', border: '1px solid #21262d', borderRadius: '10px' }}>
              <table className="admin-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #21262d' }}>
                    {['Name', 'Description', 'Status'].map(h => (
                      <th key={h} style={{ padding: '10px 16px', color: '#7d8590', fontSize: '12px', fontWeight: '500', textAlign: 'left', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {categories.map(cat => (
                    <tr key={cat.id} style={{ borderBottom: '1px solid #21262d' }}
                      onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#1c2128')}
                      onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}>
                      <td style={{ padding: '12px 16px', color: '#e6edf3', fontSize: '13px', fontWeight: '500' }}>{cat.name}</td>
                      <td style={{ padding: '12px 16px', color: '#7d8590', fontSize: '13px' }}>{cat.description}</td>
                      <td style={{ padding: '12px 16px' }}>
                        <span style={{ padding: '2px 8px', backgroundColor: cat.active ? '#0d1f12' : '#1f0d0d', border: `1px solid ${cat.active ? '#1a4d2e' : '#6e2c2c'}`, borderRadius: '4px', color: cat.active ? '#3fb950' : '#f85149', fontSize: '11px' }}>
                          {cat.active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}