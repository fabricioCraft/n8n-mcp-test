"use client"
import { useEffect, useMemo, useRef, useState } from 'react'
import { TextShimmer } from '@/components/ui/text-shimmer'

type Msg = { role: 'user' | 'agent'; text: string }

function genId() {
  const s = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
  return 'sess-' + s
}

export default function Page() {
  const [messages, setMessages] = useState<Msg[]>([{ role: 'agent', text: 'Olá! Como posso ajudar você hoje?' }])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const sessionIdRef = useRef<string>('')
  const listRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const s = localStorage.getItem('chat_session_id') || genId()
    localStorage.setItem('chat_session_id', s)
    sessionIdRef.current = s
  }, [])

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight
  }, [messages, loading])

  const title = useMemo(() => 'Agente Conversacional', [])

  async function sendMessage() {
    const t = input.trim()
    if (!t) return
    setMessages((m) => [...m, { role: 'user', text: t }])
    setInput('')
    setLoading(true)
    try {
      const resp = await fetch('/api/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: t, session_id: sessionIdRef.current }),
      })
      const json = await resp.json()
      const data = json?.data
      const text = typeof data === 'string' ? data : (data?.output ?? data?.text ?? data?.result ?? data?.raw ?? 'Sem resposta')
      setMessages((m) => [...m, { role: 'agent', text }])
    } catch {
      setMessages((m) => [...m, { role: 'agent', text: 'Erro ao enviar mensagem' }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-dvh bg-slate-950 text-slate-200">
      <div className="mx-auto grid h-dvh max-w-3xl grid-rows-[auto_1fr_auto] gap-4 p-4">
        <header className="flex items-center justify-between">
          <div className="text-base font-semibold">{title}</div>
          <div className="text-xs text-slate-400">{sessionIdRef.current}</div>
        </header>

        <main className="rounded-xl border border-slate-800 bg-slate-900/60">
          <div ref={listRef} className="flex h-[60vh] flex-col gap-3 overflow-y-auto p-3">
            {messages.map((m, i) => (
              <div key={i} className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                <div className={m.role === 'user' ? 'max-w-[75%] rounded-xl rounded-br-sm bg-blue-600 px-3 py-2 text-white' : 'max-w-[75%] rounded-xl rounded-bl-sm border border-slate-800 bg-slate-900 px-3 py-2'}>
                  {m.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <TextShimmer className="text-sm" duration={1}>Digitando…</TextShimmer>
              </div>
            )}
          </div>
        </main>

        <div className="grid grid-cols-[1fr_auto] gap-2">
          <input
            className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-slate-200 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600"
            placeholder="Escreva sua mensagem..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                sendMessage()
              }
            }}
          />
          <button
            className="rounded-lg bg-emerald-500 px-4 py-2 font-semibold text-emerald-950 disabled:opacity-60"
            disabled={loading}
            onClick={sendMessage}
          >
            {loading ? '...' : 'Enviar'}
          </button>
        </div>
      </div>
    </div>
  )
}
