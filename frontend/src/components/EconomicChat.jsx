import { useState } from 'react';
import { MessageCircle, Send, X } from 'lucide-react';
import { askChat } from '../services/api';

export default function EconomicChat({ year, previousYear, hasPreviousYear, summary, provinces }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function send(event) {
    event.preventDefault();
    const text = question.trim();
    if (!text || busy) return;
    const history = messages.slice(-8);
    setMessages([...messages, { role: 'user', text }]);
    setQuestion(''); setBusy(true); setError('');
    try {
      const answer = await askChat({ question: text, year, previous_year: hasPreviousYear ? previousYear : null,
        summary, provinces, history });
      setMessages(current => [...current, { role: 'model', text: answer }]);
    } catch (err) {
      setError(err.message || 'Chatbot gagal dihubungi.');
    } finally { setBusy(false); }
  }

  return <div className="economic-chat">
    {open && <section className="chat-panel" aria-label="Chatbot GeoEcon">
      <header className="chat-header"><div><b>Asisten GeoEcon</b><small>Analisis data · {year}</small></div><button type="button" aria-label="Tutup chatbot" onClick={() => setOpen(false)}><X size={18}/></button></header>
      <div className="chat-messages" aria-live="polite">
        {!messages.length && <p className="chat-intro">Tanyakan pola pengeluaran, perbandingan provinsi, atau hasil analisis CSV Anda.</p>}
        {messages.map((message, index) => <div key={index} className={`chat-message ${message.role}`}>{message.text}</div>)}
        {busy && <p className="chat-intro">Sedang menjawab…</p>}
        {error && <p className="upload-error" role="alert">{error}</p>}
      </div>
      <form className="chat-form" onSubmit={send}><input value={question} onChange={e => setQuestion(e.target.value)} maxLength={1500} placeholder="Tulis pertanyaan…" aria-label="Pertanyaan untuk chatbot"/><button type="submit" disabled={busy || !question.trim()} aria-label="Kirim pertanyaan"><Send size={17}/></button></form>
    </section>}
    <button className="chat-toggle" type="button" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X size={19}/> : <MessageCircle size={19}/>} {open ? 'Tutup' : 'Tanya GeoEcon'}</button>
  </div>;
}
