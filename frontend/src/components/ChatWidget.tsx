import { useEffect, useRef, useState } from 'react'
import { sendChat } from '../api/chatApi'
import type { ChatTurn } from '../api/chatApi'
import { usePublicConfig } from '../hooks/usePublicConfig'
import { getErrorMessage } from '../utils/errors'

export default function ChatWidget() {
  const config = usePublicConfig()
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<ChatTurn[]>([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, open, sending])

  if (!config.chatEnabled) return null

  const send = async () => {
    const text = input.trim()
    if (!text || sending) return
    const history = messages.slice(-10)
    setMessages(m => [...m, { role: 'user', text }])
    setInput('')
    setError('')
    setSending(true)
    try {
      const reply = await sendChat(text, history)
      setMessages(m => [...m, { role: 'model', text: reply }])
    } catch (err) {
      setError(getErrorMessage(err, 'The assistant is unavailable right now.'))
    } finally {
      setSending(false)
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        aria-label="Open assistant"
        style={{ position: 'fixed', right: '16px', bottom: '16px', width: '52px', height: '52px', borderRadius: '50%', border: '1px solid #388bfd', backgroundColor: '#1f6feb', color: '#e6edf3', fontSize: '22px', cursor: 'pointer', zIndex: 200 }}
      >
        💬
      </button>
    )
  }

  return (
    <div style={{ position: 'fixed', right: '16px', bottom: '16px', width: 'min(360px, calc(100vw - 32px))', height: '460px', maxHeight: 'calc(100vh - 32px)', backgroundColor: '#161b22', border: '1px solid #30363d', borderRadius: '12px', display: 'flex', flexDirection: 'column', zIndex: 200, overflow: 'hidden' }}>
      <div style={{ padding: '10px 14px', borderBottom: '1px solid #21262d', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ color: '#e6edf3', fontSize: '14px', fontWeight: '600' }}>TechGear assistant</span>
        <button onClick={() => setOpen(false)} aria-label="Close assistant" style={{ background: 'transparent', border: 'none', color: '#7d8590', fontSize: '18px', cursor: 'pointer' }}>×</button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ color: '#7d8590', fontSize: '13px' }}>
          Hi! Ask me about products, or about your orders if you are signed in. Please do not share personal data.
        </div>
        {messages.map((m, i) => (
          <div
            key={i}
            style={{ alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '85%', padding: '8px 12px', borderRadius: '10px', fontSize: '13px', whiteSpace: 'pre-wrap', backgroundColor: m.role === 'user' ? '#1f6feb' : '#0d1117', border: m.role === 'user' ? '1px solid #388bfd' : '1px solid #21262d', color: '#e6edf3' }}
          >
            {m.text}
          </div>
        ))}
        {sending && <div style={{ color: '#7d8590', fontSize: '13px' }}>Thinking...</div>}
        {error && <div style={{ color: '#f85149', fontSize: '13px' }}>{error}</div>}
        <div ref={endRef} />
      </div>

      <div style={{ padding: '10px', borderTop: '1px solid #21262d', display: 'flex', gap: '8px' }}>
        <input
          value={input}
          maxLength={500}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') send() }}
          placeholder="Type a message..."
          style={{ flex: 1, padding: '7px 12px', backgroundColor: '#0d1117', border: '1px solid #21262d', borderRadius: '6px', color: '#e6edf3', fontSize: '13px', outline: 'none' }}
        />
        <button
          onClick={send}
          disabled={sending || !input.trim()}
          style={{ padding: '7px 14px', backgroundColor: '#1f6feb', border: '1px solid #388bfd', borderRadius: '6px', color: '#e6edf3', fontSize: '13px', cursor: sending ? 'not-allowed' : 'pointer', opacity: sending || !input.trim() ? 0.6 : 1 }}
        >
          Send
        </button>
      </div>
    </div>
  )
}