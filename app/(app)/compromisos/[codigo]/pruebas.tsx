'use client'

import { useState, useTransition } from 'react'
import type { Prueba } from '@/lib/datos'
import { agregarPrueba, marcarPrueba } from '@/lib/acciones'
import { fechaHora } from '@/lib/textos'

const RES: Record<string, { t: string; c: string }> = {
  ok: { t: 'Funciona', c: 'bg-ok-100 text-ok' },
  falla: { t: 'Falla', c: 'bg-peligro-100 text-peligro' },
  observacion: { t: 'Observación', c: 'bg-alerta-100 text-alerta' },
}

export function Pruebas({ codigo, pruebas, equipo }: { codigo: string; pruebas: Prueba[]; equipo: boolean }) {
  const ok = pruebas.filter((p) => p.resultado === 'ok').length
  return (
    <section className="tarjeta p-5">
      <div className="mb-1 flex items-center justify-between">
        <h2 className="text-base font-extrabold text-marino">Validación</h2>
        {pruebas.length > 0 && <span className="text-sm font-semibold text-gris">{ok} de {pruebas.length} funcionan</span>}
      </div>
      <p className="mb-4 text-sm text-gris">Cada prueba dice qué tiene que pasar. Quien valida marca si funciona; si falla, cuenta qué pasó.</p>
      {pruebas.length > 0 && (
        <div className="mb-4 h-2 overflow-hidden rounded-full bg-fondo">
          <div className="h-full bg-ok" style={{ width: `${(ok / pruebas.length) * 100}%` }} />
        </div>
      )}
      <ul className="space-y-3">{pruebas.map((p) => <UnaPrueba key={p.id} p={p} />)}</ul>
      {equipo && <NuevaPrueba codigo={codigo} />}
    </section>
  )
}

function UnaPrueba({ p }: { p: Prueba }) {
  const [abierta, setAbierta] = useState<string | null>(null)
  const [comentario, setComentario] = useState('')
  const [error, setError] = useState('')
  const [pendiente, empezar] = useTransition()
  const marcar = (r: string) => {
    setError('')
    empezar(async () => {
      const x = await marcarPrueba(p.id, r, comentario)
      if (x.ok) { setAbierta(null); setComentario('') } else setError(x.error)
    })
  }
  return (
    <li className="rounded-xl border border-borde p-3">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 text-xs font-bold text-gris">{p.orden}</span>
        <div className="min-w-0 flex-1">
          <div className="font-semibold">{p.titulo}</div>
          {p.esperado && <div className="text-sm text-gris">{p.esperado}</div>}
          {p.resultado && (
            <div className="mt-1 text-xs text-gris">
              <span className={`chip mr-1 ${RES[p.resultado].c}`}>{RES[p.resultado].t}</span>
              {p.quien}, {fechaHora(p.cuando)}{p.comentario ? ` — ${p.comentario}` : ''}
            </div>
          )}
        </div>
        <div className="flex shrink-0 gap-1">
          <button title="Funciona" disabled={pendiente} onClick={() => marcar('ok')} className="rounded-lg px-2 py-1 text-sm font-bold text-ok hover:bg-ok-100">✓</button>
          <button title="Falla" onClick={() => setAbierta('falla')} className="rounded-lg px-2 py-1 text-sm font-bold text-peligro hover:bg-peligro-100">✗</button>
          <button title="Observación" onClick={() => setAbierta('observacion')} className="rounded-lg px-2 py-1 text-sm font-bold text-alerta hover:bg-alerta-100">!</button>
        </div>
      </div>
      {abierta && (
        <div className="mt-2 flex gap-2">
          <input autoFocus className="campo" value={comentario} onChange={(e) => setComentario(e.target.value)} placeholder={abierta === 'falla' ? '¿Qué pasó?' : '¿Qué observás?'} />
          <button className="boton-marino" disabled={pendiente || !comentario.trim()} onClick={() => marcar(abierta)}>Guardar</button>
        </div>
      )}
      {error && <p className="mt-1 text-sm text-peligro">{error}</p>}
    </li>
  )
}

function NuevaPrueba({ codigo }: { codigo: string }) {
  const [t, setT] = useState('')
  const [e, setE] = useState('')
  const [pendiente, empezar] = useTransition()
  return (
    <form className="mt-4 grid gap-2 border-t border-borde pt-4 sm:grid-cols-[1fr_1fr_auto]" onSubmit={(ev) => {
      ev.preventDefault()
      empezar(async () => { const r = await agregarPrueba(codigo, t, e); if (r.ok) { setT(''); setE('') } })
    }}>
      <input className="campo" value={t} onChange={(x) => setT(x.target.value)} placeholder="Nueva prueba: qué se prueba" />
      <input className="campo" value={e} onChange={(x) => setE(x.target.value)} placeholder="Qué tiene que pasar" />
      <button className="boton-borde" disabled={pendiente || t.trim().length < 4}>Agregar</button>
    </form>
  )
}
