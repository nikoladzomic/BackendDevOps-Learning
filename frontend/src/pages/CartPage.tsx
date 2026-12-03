import { getErrorMessage } from '../utils/errors'
import { useState, useEffect } from 'react'
import { getCart, updateCartItem, removeFromCart, clearCart } from '../api/cartApi'
import { createOrder } from '../api/orderApi'
import type { CartDTO } from '../types'
import { useNavigate } from 'react-router-dom'

export default function CartPage() {
  const navigate = useNavigate()
  const [cart, setCart] = useState<CartDTO | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isOrdering, setIsOrdering] = useState(false)
  const [showPay, setShowPay] = useState(false)
  const [error, setError] = useState('')
  const [updatingItem, setUpdatingItem] = useState<number | null>(null)

  useEffect(() => {
    fetchCart()
  }, [])

  const fetchCart = async () => {
    setIsLoading(true)
    try {
      const data = await getCart()
      setCart(data)
    } catch {
      setError('Failed to load cart')
    } finally {
      setIsLoading(false)
    }
  }

  const handleUpdateQuantity = async (itemId: number, quantity: number) => {
    setUpdatingItem(itemId)
    try {
      const updated = await updateCartItem(itemId, quantity)
      setCart(updated)
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update'))
    } finally {
      setUpdatingItem(null)
    }
  }

  const handleRemove = async (itemId: number) => {
    setUpdatingItem(itemId)
    try {
      const updated = await removeFromCart(itemId)
      setCart(updated)
    } catch {
      setError('Failed to remove item')
    } finally {
      setUpdatingItem(null)
    }
  }

  const handleClearCart = async () => {
    if (!confirm('Clear entire cart?')) return
    try {
      await clearCart()
      setCart(prev => prev ? { ...prev, items: [], totalPrice: 0, totalItems: 0 } : null)
    } catch {
      setError('Failed to clear cart')
    }
  }

  const handleCreateOrder = async () => {
    setIsOrdering(true)
    setError('')
    try {
      await createOrder()
      navigate('/orders')
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to create order'))
    } finally {
      setIsOrdering(false)
    }
  }

  if (isLoading) {
    return (
      <div className="page" style={{ backgroundColor: '#0f1318', minHeight: '100vh' }}>
        <div style={{ maxWidth: '900px', margin: '0 auto' }}>
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} style={{ backgroundColor: '#161b22', border: '1px solid #21262d', borderRadius: '10px', height: '80px', marginBottom: '12px' }} />
          ))}
        </div>
      </div>
    )
  }

  const isEmpty = !cart || cart.items.length === 0

  return (
    <div className="page" style={{ backgroundColor: '#0f1318', minHeight: '100vh' }}>
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px' }}>
            <h1 style={{ color: '#e6edf3', fontSize: '24px', fontWeight: '600', margin: 0 }}>
              Cart
            </h1>
            {!isEmpty && (
              <span style={{ color: '#7d8590', fontSize: '14px' }}>
                {cart.totalItems} items
              </span>
            )}
          </div>
          {!isEmpty && (
            <button
              onClick={handleClearCart}
              style={{ background: 'none', border: 'none', color: '#7d8590', fontSize: '13px', cursor: 'pointer', padding: '4px 8px' }}
              onMouseEnter={e => (e.currentTarget.style.color = '#f85149')}
              onMouseLeave={e => (e.currentTarget.style.color = '#7d8590')}
            >
              Clear cart
            </button>
          )}
        </div>

        {error && (
          <div style={{ backgroundColor: '#1f1117', border: '1px solid #6e2c2c', borderRadius: '6px', padding: '10px 14px', marginBottom: '16px', color: '#f85149', fontSize: '13px' }}>
            {error}
          </div>
        )}

        {isEmpty ? (
          <div style={{ textAlign: 'center', padding: '80px 0' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>🛒</div>
            <p style={{ color: '#e6edf3', fontSize: '18px', fontWeight: '500', margin: '0 0 8px' }}>
              Your cart is empty
            </p>
            <p style={{ color: '#7d8590', fontSize: '14px', margin: '0 0 24px' }}>
              Add some products to get started
            </p>
            <button
              onClick={() => navigate('/products')}
              style={{ padding: '8px 20px', backgroundColor: '#1f6feb', border: '1px solid #388bfd', borderRadius: '6px', color: '#e6edf3', fontSize: '14px', fontWeight: '500', cursor: 'pointer' }}
            >
              Browse products
            </button>
          </div>
        ) : (
          <div className="cart-layout" style={{ gap: '24px', alignItems: 'start' }}>

            {/* Items */}
            <div>
              {cart.items.map(item => (
                <div
                  key={item.id}
                  className="cart-item" style={{ backgroundColor: '#161b22', border: '1px solid #21262d', borderRadius: '10px', padding: '16px', marginBottom: '12px', display: 'flex', gap: '16px', alignItems: 'center', opacity: updatingItem === item.id ? 0.5 : 1, transition: 'opacity 0.15s' }}
                >
                  {/* Image */}
                  <div style={{ width: '64px', height: '64px', backgroundColor: '#0d1117', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, overflow: 'hidden' }}>
                    {item.productImageUrl ? (
                      <img src={item.productImageUrl} alt={item.productName} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '8px' }} onError={e => { (e.target as HTMLImageElement).style.display = 'none' }} />
                    ) : (
                      <span style={{ fontSize: '24px', opacity: 0.3 }}>📦</span>
                    )}
                  </div>

                  {/* Info */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <h3 style={{ color: '#e6edf3', fontSize: '14px', fontWeight: '500', margin: '0 0 4px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.productName}
                    </h3>
                    <p style={{ color: '#7d8590', fontSize: '13px', margin: 0 }}>
                      ${item.unitPrice.toFixed(2)} each
                    </p>
                    {item.quantity >= item.stock && (
                      <p style={{ color: '#d29922', fontSize: '12px', margin: '4px 0 0' }}>Max available</p>
                    )}
                  </div>

                  {/* Quantity controls */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button
                      onClick={() => item.quantity > 1 ? handleUpdateQuantity(item.id, item.quantity - 1) : handleRemove(item.id)}
                      style={{ width: '28px', height: '28px', backgroundColor: '#0d1117', border: '1px solid #21262d', borderRadius: '6px', color: '#e6edf3', cursor: 'pointer', fontSize: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >
                      −
                    </button>
                    <span style={{ color: '#e6edf3', fontSize: '14px', fontWeight: '500', minWidth: '20px', textAlign: 'center' }}>
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => handleUpdateQuantity(item.id, item.quantity + 1)}
                      disabled={item.quantity >= item.stock}
                      title={item.quantity >= item.stock ? 'Max available' : undefined}
                      style={{ width: '28px', height: '28px', backgroundColor: '#0d1117', border: '1px solid #21262d', borderRadius: '6px', color: item.quantity >= item.stock ? '#484f58' : '#e6edf3', cursor: item.quantity >= item.stock ? 'not-allowed' : 'pointer', fontSize: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >
                      +
                    </button>
                  </div>

                  {/* Subtotal */}
                  <div style={{ textAlign: 'right', minWidth: '70px' }}>
                    <p style={{ color: '#e6edf3', fontSize: '15px', fontWeight: '600', margin: '0 0 4px' }}>
                      ${item.subtotal.toFixed(2)}
                    </p>
                    <button
                      onClick={() => handleRemove(item.id)}
                      style={{ background: 'none', border: 'none', color: '#7d8590', fontSize: '12px', cursor: 'pointer', padding: 0 }}
                      onMouseEnter={e => (e.currentTarget.style.color = '#f85149')}
                      onMouseLeave={e => (e.currentTarget.style.color = '#7d8590')}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Order summary */}
            <div style={{ backgroundColor: '#161b22', border: '1px solid #21262d', borderRadius: '10px', padding: '20px', position: 'sticky', top: '80px' }}>
              <h2 style={{ color: '#e6edf3', fontSize: '16px', fontWeight: '600', margin: '0 0 16px' }}>
                Order summary
              </h2>

              <div style={{ borderTop: '1px solid #21262d', paddingTop: '16px', marginBottom: '16px' }}>
                {cart.items.map(item => (
                  <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <span style={{ color: '#7d8590', fontSize: '13px' }}>
                      {item.productName} × {item.quantity}
                    </span>
                    <span style={{ color: '#e6edf3', fontSize: '13px' }}>
                      ${item.subtotal.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              <div style={{ borderTop: '1px solid #21262d', paddingTop: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <span style={{ color: '#e6edf3', fontSize: '15px', fontWeight: '600' }}>Total</span>
                <span style={{ color: '#e6edf3', fontSize: '20px', fontWeight: '700' }}>
                  ${cart.totalPrice.toFixed(2)}
                </span>
              </div>

              <button
                onClick={showPay ? handleCreateOrder : () => setShowPay(true)}
                disabled={isOrdering}
                style={{ width: '100%', padding: '10px', backgroundColor: isOrdering ? '#1a3d1a' : '#238636', border: '1px solid #2ea043', borderRadius: '6px', color: '#e6edf3', fontSize: '14px', fontWeight: '500', cursor: isOrdering ? 'not-allowed' : 'pointer', transition: 'background-color 0.15s' }}
                onMouseEnter={e => { if (!isOrdering) (e.currentTarget.style.backgroundColor = '#2ea043') }}
                onMouseLeave={e => { if (!isOrdering) (e.currentTarget.style.backgroundColor = '#238636') }}
              >
                {isOrdering ? 'Processing payment...' : showPay ? 'Pay $' + cart.totalPrice.toFixed(2) : 'Place order'}
              </button>
              {showPay && (
                <p style={{ color: '#7d8590', fontSize: '12px', margin: '8px 0 0', textAlign: 'center' }}>
                  Demo payment: no card is charged.
                </p>
              )}

              <button
                onClick={() => navigate('/products')}
                style={{ width: '100%', marginTop: '8px', padding: '8px', backgroundColor: 'transparent', border: '1px solid #21262d', borderRadius: '6px', color: '#7d8590', fontSize: '13px', cursor: 'pointer' }}
              >
                Continue shopping
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}