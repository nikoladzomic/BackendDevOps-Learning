import { useState, useEffect } from 'react'
import { getMyOrders, payOrder } from '../api/orderApi'
import { getErrorMessage } from '../utils/errors'
import type { OrderDTO, OrderStatus } from '../types'

const statusConfig: Record<OrderStatus, { label: string; color: string; bg: string; border: string }> = {
  PENDING:   { label: 'Pending',   color: '#d29922', bg: '#1f1a0e', border: '#5a4a1a' },
  PAID:      { label: 'Paid', color: '#2ea043', bg: '#0d1f12', border: '#1a4d2e' },
  CONFIRMED: { label: 'Confirmed', color: '#58a6ff', bg: '#0d1f2d', border: '#1c3d5e' },
  SHIPPED:   { label: 'Shipped',   color: '#a371f7', bg: '#1a0f2e', border: '#3d1f6e' },
  DELIVERED: { label: 'Delivered', color: '#3fb950', bg: '#0d1f12', border: '#1a4d2e' },
  CANCELLED: { label: 'Cancelled', color: '#f85149', bg: '#1f0d0d', border: '#6e2c2c' }
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderDTO[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [expandedOrder, setExpandedOrder] = useState<number | null>(null)
  const [payingId, setPayingId] = useState<number | null>(null)

  const handlePay = async (orderId: number) => {
    setPayingId(orderId)
    setError('')
    try {
      const updated = await payOrder(orderId)
      setOrders(prev => prev.map(o => (o.id === orderId ? updated : o)))
    } catch (err) {
      setError(getErrorMessage(err, 'Payment failed'))
    } finally {
      setPayingId(null)
    }
  }

  useEffect(() => {
    getMyOrders()
      .then(setOrders)
      .catch(() => setError('Failed to load orders'))
      .finally(() => setIsLoading(false))
  }, [])

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit'
    })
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

  return (
    <div className="page" style={{ backgroundColor: '#0f1318', minHeight: '100vh' }}>
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>

        <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px', marginBottom: '24px' }}>
          <h1 style={{ color: '#e6edf3', fontSize: '24px', fontWeight: '600', margin: 0 }}>
            My Orders
          </h1>
          <span style={{ color: '#7d8590', fontSize: '14px' }}>
            {orders.length} orders
          </span>
        </div>

        {error && (
          <div style={{ backgroundColor: '#1f1117', border: '1px solid #6e2c2c', borderRadius: '6px', padding: '10px 14px', marginBottom: '16px', color: '#f85149', fontSize: '13px' }}>
            {error}
          </div>
        )}

        {orders.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '80px 0' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>📋</div>
            <p style={{ color: '#e6edf3', fontSize: '18px', fontWeight: '500', margin: '0 0 8px' }}>
              No orders yet
            </p>
            <p style={{ color: '#7d8590', fontSize: '14px', margin: 0 }}>
              Your order history will appear here
            </p>
          </div>
        ) : (
          <div>
            {orders.map(order => {
              const status = statusConfig[order.status]
              const isExpanded = expandedOrder === order.id

              return (
                <div
                  key={order.id}
                  style={{ backgroundColor: '#161b22', border: '1px solid #21262d', borderRadius: '10px', marginBottom: '12px', overflow: 'hidden', transition: 'border-color 0.15s' }}
                  onMouseEnter={e => { if (!isExpanded) e.currentTarget.style.borderColor = '#30363d' }}
                  onMouseLeave={e => { if (!isExpanded) e.currentTarget.style.borderColor = '#21262d' }}
                >
                  {/* Order header */}
                  <div
                    className="order-head" style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
                    onClick={() => setExpandedOrder(isExpanded ? null : order.id)}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                      <div>
                        <p style={{ color: '#e6edf3', fontSize: '14px', fontWeight: '500', margin: '0 0 2px' }}>
                          Order #{order.id}
                        </p>
                        <p style={{ color: '#7d8590', fontSize: '12px', margin: 0 }}>
                          {formatDate(order.createdAt)}
                        </p>
                      </div>

                      <span style={{ padding: '3px 10px', backgroundColor: status.bg, border: `1px solid ${status.border}`, borderRadius: '20px', color: status.color, fontSize: '12px', fontWeight: '500' }}>
                        {status.label}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                      <span style={{ color: '#e6edf3', fontSize: '16px', fontWeight: '600' }}>
                        ${order.totalPrice.toFixed(2)}
                      </span>
                      <span style={{ color: '#7d8590', fontSize: '18px', transform: isExpanded ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.2s' }}>
                        ⌄
                      </span>
                    </div>
                  </div>

                  {/* Order items - expanded */}
                  {isExpanded && (
                    <div style={{ borderTop: '1px solid #21262d', padding: '16px 20px' }}>
                      <p style={{ color: '#7d8590', fontSize: '12px', fontWeight: '500', textTransform: 'uppercase', letterSpacing: '0.5px', margin: '0 0 12px' }}>
                        Items
                      </p>
                      {order.items.map(item => (
                        <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #21262d' }}>
                          <div>
                            <p style={{ color: '#e6edf3', fontSize: '13px', margin: '0 0 2px' }}>
                              {item.productName}
                            </p>
                            <p style={{ color: '#7d8590', fontSize: '12px', margin: 0 }}>
                              ${item.unitPrice.toFixed(2)} × {item.quantity}
                            </p>
                          </div>
                          <span style={{ color: '#e6edf3', fontSize: '14px', fontWeight: '500' }}>
                            ${item.subtotal.toFixed(2)}
                          </span>
                        </div>
                      ))}
                      {order.status === 'PENDING' && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap', padding: '12px 0' }}>
                          <span style={{ color: '#7d8590', fontSize: '12px' }}>Demo payment: no card is charged.</span>
                          <button
                            onClick={() => handlePay(order.id)}
                            disabled={payingId === order.id}
                            style={{ padding: '7px 16px', backgroundColor: payingId === order.id ? '#1a3d1a' : '#238636', border: '1px solid #2ea043', borderRadius: '6px', color: '#e6edf3', fontSize: '13px', fontWeight: '500', cursor: payingId === order.id ? 'not-allowed' : 'pointer' }}
                          >
                            {payingId === order.id ? 'Paying...' : 'Pay now'}
                          </button>
                        </div>
                      )}
                      <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '12px' }}>
                        <span style={{ color: '#e6edf3', fontSize: '15px', fontWeight: '600' }}>
                          Total: ${order.totalPrice.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}