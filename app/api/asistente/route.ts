import { NextRequest, NextResponse } from 'next/server'
import { personaActual } from '@/lib/sesion'
import { contexto, instrucciones, MODELO_POR_DEFECTO } from '@/lib/asistente'

export const dynamic = 'force-dynamic'

type Mensaje = { role: 'user' | 'assistant'; content: string }

// Límite simple por persona: 30 preguntas cada 10 minutos
const usos = new Map<number, number[]>()
function permitido(id: number) {
  const ahora = Date.now()
  const lista = (usos.get(id) ?? []).filter((t) => ahora - t < 10 * 60_000)
  if (lista.length >= 30) return false
  lista.push(ahora)
  usos.set(id, lista)
  return true
}

const texto = (t: string, status: number) => new NextResponse(t, { status, headers: { 'content-type': 'text/plain; charset=utf-8' } })

export async function POST(req: NextRequest) {
  const yo = await personaActual()
  if (!yo) return texto('Entrá con tu nombre para usar el asistente.', 401)
  const clave = process.env.OPENROUTER_API_KEY
  if (!clave) return texto('El asistente todavía no está configurado (falta la clave de OpenRouter).', 503)
  if (!permitido(yo.id)) return texto('Hiciste muchas preguntas seguidas. Probá de nuevo en unos minutos.', 429)

  const cuerpo = (await req.json().catch(() => null)) as { mensajes?: Mensaje[] } | null
  const mensajes = (cuerpo?.mensajes ?? [])
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .slice(-16)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }))
  if (!mensajes.length || mensajes.at(-1)!.role !== 'user') return texto('Escribí una pregunta.', 400)

  const sistema = instrucciones(await contexto(yo))
  const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${clave}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': process.env.URL_PUBLICA || 'http://localhost:3100',
      'X-Title': 'ECOM - Digital Amenities - Espacio de trabajo', // solo ASCII: los encabezados no admiten «—» ni «·»
    },
    body: JSON.stringify({
      model: process.env.OPENROUTER_MODEL || MODELO_POR_DEFECTO,
      stream: true,
      max_tokens: 1500,
      temperature: 0.3,
      messages: [{ role: 'system', content: sistema }, ...mensajes],
    }),
  }).catch((e) => { console.error('asistente: no se pudo llamar a OpenRouter', e); return null })

  if (!r) return texto('No me pude conectar con el servicio de IA. Probá de nuevo en un rato.', 502)
  if (!r.ok || !r.body) {
    console.error('asistente: OpenRouter respondió', r.status, (await r.text().catch(() => '')).slice(0, 300))
    const motivo =
      r.status === 401 || r.status === 403 ? 'OpenRouter rechazó la clave. Hay que revisarla.'
      : r.status === 402 ? 'No hay saldo en OpenRouter. Hay que cargar crédito en openrouter.ai.'
      : r.status === 429 ? 'El servicio de IA está limitando las consultas. Probá en un minuto.'
      : 'El servicio de IA no respondió bien. Probá de nuevo en un rato.'
    return texto(motivo, 502)
  }

  // Pasa solo el texto de la respuesta, a medida que llega
  const lector = r.body.getReader()
  const dec = new TextDecoder()
  const enc = new TextEncoder()
  const salida = new ReadableStream<Uint8Array>({
    async start(ctrl) {
      let resto = ''
      try {
        for (;;) {
          const { done, value } = await lector.read()
          if (done) break
          resto += dec.decode(value, { stream: true })
          const lineas = resto.split('\n')
          resto = lineas.pop() ?? ''
          for (const l of lineas) {
            if (!l.startsWith('data: ')) continue
            const dato = l.slice(6).trim()
            if (dato === '[DONE]') continue
            try {
              const j = JSON.parse(dato)
              const t = j.choices?.[0]?.delta?.content
              if (t) ctrl.enqueue(enc.encode(t))
              if (j.error) ctrl.enqueue(enc.encode('\n\n_(El servicio de IA cortó la respuesta.)_'))
            } catch { /* comentario o línea incompleta */ }
          }
        }
      } finally {
        ctrl.close()
      }
    },
    cancel() { lector.cancel().catch(() => {}) },
  })
  return new NextResponse(salida, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } })
}
