import { NextResponse } from 'next/server'

const WEBHOOK_URL = 'https://webhooks.evolutta.com.br/webhook/47e3b94a-a6e9-4266-bfd7-f7d4bc2c0ffb'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const message = body?.message
    const session_id = body?.session_id
    if (!message || !session_id) {
      return NextResponse.json({ ok: false, error: 'message e session_id são obrigatórios' }, { status: 400 })
    }
    const resp = await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ message, session_id }),
    })
    const ct = resp.headers.get('content-type') || ''
    const data = ct.includes('application/json') ? await resp.json() : { raw: await resp.text() }
    return NextResponse.json({ ok: true, status: resp.status, data })
  } catch (e) {
    return NextResponse.json({ ok: false, error: 'Falha ao chamar webhook' }, { status: 500 })
  }
}

