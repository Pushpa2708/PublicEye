import { useEffect, useRef, useState } from 'react';
import { Bot, Check, LoaderCircle, MessageCircle, Minus, Send, Sparkles, X } from 'lucide-react';
import api, { getApiError } from '../lib/api.js';

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Hi there! I’m your PublicEye city assistant. Ask me about reporting an issue or checking a tracking ID.'
    }
  ]);
  const messagesEnd = useRef(null);

  useEffect(() => {
    const openChat = () => setOpen(true);
    window.addEventListener('publiceye:open-chat', openChat);
    return () => window.removeEventListener('publiceye:open-chat', openChat);
  }, []);

  useEffect(() => {
    messagesEnd.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending, open]);

  async function handleSubmit(event) {
    event.preventDefault();
    const text = message.trim();
    if (!text || sending) return;
    setMessages((current) => [...current, { role: 'user', text }]);
    setMessage('');
    setSending(true);

    try {
      const { data } = await api.post('/chat', { message: text });
      setMessages((current) => [...current, { role: 'assistant', text: data.answer }]);
    } catch (error) {
      setMessages((current) => [
        ...current,
        { role: 'assistant', text: getApiError(error, 'I could not connect right now. Please try again in a moment.'), error: true }
      ]);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="chat-widget">
      {open && (
        <section aria-label="PublicEye AI assistant" aria-modal="false" className="chat-panel" role="dialog">
          <header className="chat-header">
            <span className="chat-avatar"><Bot size={19} /></span>
            <div className="chat-header-copy">
              <strong>City assistant</strong>
              <span><i /> Online · here 24/7</span>
            </div>
            <button aria-label="Minimize chat" className="chat-close-button" onClick={() => setOpen(false)} type="button"><Minus size={18} /></button>
            <button aria-label="Close chat" className="chat-close-button" onClick={() => setOpen(false)} type="button"><X size={17} /></button>
          </header>
          <div className="chat-intro"><Sparkles size={14} /> Ask about city services or track a report</div>
          <div className="chat-messages" aria-live="polite">
            {messages.map((item, index) => (
              <div className={`chat-message-row ${item.role === 'user' ? 'chat-message-user' : ''}`} key={`${item.role}-${index}`}>
                {item.role === 'assistant' && <span className="chat-mini-avatar"><Bot size={13} /></span>}
                <p className={item.error ? 'chat-error-bubble' : ''}>{item.text}</p>
                {item.role === 'user' && <span className="chat-message-check"><Check size={12} /></span>}
              </div>
            ))}
            {sending && (
              <div className="chat-message-row">
                <span className="chat-mini-avatar"><Bot size={13} /></span>
                <p className="chat-typing"><LoaderCircle size={14} className="spin" /> Finding a helpful answer…</p>
              </div>
            )}
            <div ref={messagesEnd} />
          </div>
          <form className="chat-compose" onSubmit={handleSubmit}>
            <label className="sr-only" htmlFor="chat-message">Message PublicEye assistant</label>
            <input
              autoComplete="off"
              id="chat-message"
              maxLength={4000}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Ask a question…"
              value={message}
            />
            <button aria-label="Send message" disabled={!message.trim() || sending} type="submit">
              {sending ? <LoaderCircle size={16} className="spin" /> : <Send size={16} />}
            </button>
          </form>
          <div className="chat-disclaimer">AI answers may be imperfect. Verify important details.</div>
        </section>
      )}
      <button
        aria-expanded={open}
        aria-label={open ? 'Close PublicEye assistant' : 'Open PublicEye assistant'}
        className={`chat-launcher ${open ? 'chat-launcher-open' : ''}`}
        onClick={() => setOpen((current) => !current)}
        type="button"
      >
        {open ? <X size={22} /> : <><MessageCircle size={21} /><span className="chat-launcher-spark"><Sparkles size={11} /></span></>}
      </button>
    </div>
  );
}
