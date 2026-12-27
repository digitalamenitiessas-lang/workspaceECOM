'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'

type Mensaje = { role: 'user' | 'assistant'; content: string }

const SUGERENCIAS_EQUIPO = [
  '¿Qué tengo pendiente esta semana?',
  '¿Qué está vencido de ECOM y quién lo frena?',
  'Armame un recordatorio para lo más atrasado',
  'Resumen de cómo viene el proyecto para mandar a ECOM',
]
const SUGERENCIAS_ECOM = [
  '¿Qué tengo pendiente?',
  '¿Qué me falta validar?',
  '¿Qué está entregando Digital Amenities y cuándo?',
  '¿Qué se frena si no paso lo que me pidieron?',
]

/* ---------- Markdown mínimo y seguro: negrita, cursiva, enlaces internos, listas ---------- */
function enLinea(t: string, k: string) {
  const partes: React.ReactNode[] = []
  const re = /\*\*([^*]+)\*\*|\[([^\]]+)\]\((\/[^)\s]*)\)|_([^_]+)_/g
  let i = 0, m: RegExpExecArray | null, n = 0
  while ((m = re.exec(t))) {
    if (m.index > i) partes.push(t.slice(i, m.index))
    if (m[1]) partes.push(<strong key={`${k}-${n++}`}>{m[1]}</strong>)
    else if (m[2]) partes.push(<Link key={`${k}-${n++}`} href={m[3]} className="font-semibold text-marino underline decoration-magenta/50 underline-offset-2 hover:decoration-magenta">{m[2]}</Link>)
    else if (m[4]) partes.push(<em key={`${k}-${n++}`}>{m[4]}</em>)
    i = m.index + m[0].length
  }
  if (i < t.length) partes.push(t.slice(i))
  return partes
}

function Texto({ t }: { t: string }) {
  const bloques: React.ReactNode[] = []
  let lista: string[] = []
  const cerrar = (k: number) => {
    if (lista.length) bloques.push(<ul key={`l${k}`} className="my-1 list-disc space-y-0.5 pl-5">{lista.map((x, j) => <li key={j}>{enLinea(x, `l${k}-${j}`)}</li>)}</ul>)
    lista = []
  }
  t.split('\n').forEach((l, k) => {
    const item = l.match(/^\s*(?:[-•*]|\d+\.)\s+(.*)/)
    if (item) { lista.push(item[1]); return }
    cerrar(k)
    if (/^#{1,4}\s/.test(l)) bloques.push(<p key={k} className="mt-2 font-bold">{enLinea(l.replace(/^#+\s/, ''), `h${k}`)}</p>)
    else if (l.trim()) bloques.push(<p key={k} className="my-1">{enLinea(l, `p${k}`)}</p>)
  })
  cerrar(-1)
  return <>{bloques}</>
}

export function Asistente({ personaId, equipo, nombre }: { personaId: number; equipo: boolean; nombre: string }) {
  const clave = `asistente-${personaId}`
  const [abierto, setAbierto] = useState(false)
  const [mensajes, setMensajes] = useState<Mensaje[]>([])
  const [entrada, setEntrada] = useState('')
  const [pensando, setPensando] = useState(false)
  const fin = useRef<HTMLDivElement>(null)
  const campo = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    try { setMensajes(JSON.parse(sessionStorage.getItem(clave) || '[]')) } catch { /* nada guardado */ }
  }, [clave])
  useEffect(() => {
    if (!pensando) sessionStorage.setItem(clave, JSON.stringify(mensajes.slice(-30)))
    fin.current?.scrollIntoView({ block: 'end' })
  }, [mensajes, pensando, clave])
  useEffect(() => { if (abierto) campo.current?.focus() }, [abierto])

  async function preguntar(texto: string) {
    const t = texto.trim()
    if (!t || pensando) return
    const historial: Mensaje[] = [...mensajes, { role: 'user', content: t }]
    setMensajes([...historial, { role: 'assistant', content: '' }])
    setEntrada('')
    setPensando(true)
    try {
      const r = await fetch('/api/asistente', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mensajes: historial }) })
      if (!r.ok || !r.body) {
        const motivo = await r.text().catch(() => '')
        setMensajes([...historial, { role: 'assistant', content: `_${motivo || 'No pude responder. Probá de nuevo.'}_` }])
        return
      }
      const lector = r.body.getReader()
      const dec = new TextDecoder()
      let acumulado = ''
      for (;;) {
        const { done, value } = await lector.read()
        if (done) break
        acumulado += dec.decode(value, { stream: true })
        setMensajes([...historial, { role: 'assistant', content: acumulado }])
      }
      if (!acumulado.trim()) setMensajes([...historial, { role: 'assistant', content: '_No llegó respuesta. Probá de nuevo._' }])
    } catch {
      setMensajes([...historial, { role: 'assistant', content: '_Se cortó la conexión. Probá de nuevo._' }])
    } finally {
      setPensando(false)
    }
  }

  const sugerencias = equipo ? SUGERENCIAS_EQUIPO : SUGERENCIAS_ECOM

  return (
    <div className="no-imprimir">
      {!abierto && (
        <button onClick={() => setAbierto(true)} aria-label="Abrir el asistente"
          className="fixed right-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 flex items-center gap-2 rounded-full bg-linear-to-r from-rojo to-vino p-3 font-bold text-white shadow-lg shadow-vino/30 transition hover:brightness-110 md:right-5 md:bottom-5 md:px-5">
          <span className="grid size-6 place-items-center rounded-full bg-white/20 text-sm">✦</span>
          <span className="hidden md:inline">Asistente</span>
        </button>
      )}
      {abierto && (
        <section className="fixed inset-0 z-40 flex h-dvh flex-col overflow-hidden bg-white md:inset-auto md:right-5 md:bottom-5 md:h-[min(640px,calc(100dvh-2.5rem))] md:w-[420px] md:rounded-2xl md:border md:border-borde md:shadow-2xl">
          <header className="flex items-center gap-3 bg-marino px-4 py-3 text-white">
            <span className="grid size-8 place-items-center rounded-full bg-linear-to-br from-rojo to-vino text-sm">✦</span>
            <div className="leading-tight">
              <div className="font-bold">Asistente</div>
              <div className="text-xs text-white/60">Responde con los datos del espacio</div>
            </div>
            <div className="ml-auto flex gap-1">
              {mensajes.length > 0 && (
                <button onClick={() => setMensajes([])} disabled={pensando} className="rounded-lg px-2 py-1 text-xs font-semibold text-white/70 hover:bg-white/10 hover:text-white">Nueva charla</button>
              )}
              <button onClick={() => setAbierto(false)} aria-label="Cerrar" className="rounded-lg px-2 py-1 text-lg leading-none text-white/70 hover:bg-white/10 hover:text-white">×</button>
            </div>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto bg-fondo px-4 py-4 text-sm">
            {mensajes.length === 0 && (
              <div>
                <p className="font-semibold text-tinta">Hola, {nombre.split(' ')[0]}. ¿En qué te ayudo?</p>
                <p className="mt-1 text-gris">Sé quién debe qué, qué venció, qué se frena y cuántas veces se reclamó. También te armo mensajes listos para mandar.</p>
                <div className="mt-4 flex flex-col gap-2">
                  {sugerencias.map((s) => (
                    <button key={s} onClick={() => preguntar(s)} className="rounded-xl border border-borde bg-white px-3 py-2 text-left font-semibold text-marino hover:border-marino">{s}</button>
                  ))}
                </div>
              </div>
            )}
            {mensajes.map((m, i) => (
              <div key={i} className={m.role === 'user' ? 'flex justify-end' : ''}>
                <div className={m.role === 'user'
                  ? 'max-w-[85%] rounded-2xl rounded-br-sm bg-marino px-3 py-2 text-white'
                  : 'max-w-[95%] rounded-2xl rounded-bl-sm border border-borde bg-white px-3 py-2 text-tinta'}>
                  {m.role === 'user' ? m.content : m.content ? <Texto t={m.content} /> : <span className="animate-pulse text-gris">Pensando…</span>}
                </div>
              </div>
            ))}
            <div ref={fin} />
          </div>

          <form onSubmit={(e) => { e.preventDefault(); preguntar(entrada) }} className="flex items-end gap-2 border-t border-borde bg-white p-3">
            <textarea ref={campo} value={entrada} onChange={(e) => setEntrada(e.target.value)} rows={1} maxLength={2000}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); preguntar(entrada) } }}
              placeholder="Preguntá lo que necesites…" className="campo max-h-32 min-h-10 min-w-0 flex-1 resize-none" />
            <button disabled={pensando || !entrada.trim()} className="boton-primario disabled:opacity-40">Enviar</button>
          </form>
          <p className="bg-white px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] text-[10px] text-gris">Lo responde una IA con los datos del espacio: puede equivocarse, confirmá lo importante.</p>
        </section>
      )}
    </div>
  )
}
