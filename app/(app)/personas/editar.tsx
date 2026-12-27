'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import type { PersonaFila } from '@/lib/datos'
import { agregarPersona, editarPersona, olvidarPin } from '@/lib/acciones'

export function TarjetaPersona({ p, abiertos, vencidos, editable, equipo }: { p: PersonaFila; abiertos: number; vencidos: number; editable: boolean; equipo: boolean }) {
  const [editando, setEditando] = useState(false)
  const [error, setError] = useState('')
  const [pendiente, empezar] = useTransition()
  return (
    <div className="rounded-xl border border-borde p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="font-bold text-tinta">{p.nombre} {p.referente && <span className="chip ml-1 bg-magenta-100 text-magenta-700">Referente</span>}</div>
          <div className="text-sm text-gris">{p.cargo || '—'}{p.area ? ` · ${p.area}` : ''}</div>
        </div>
        {editable && !editando && <button className="text-xs font-semibold text-marino hover:underline" onClick={() => setEditando(true)}>Editar</button>}
      </div>
      <div className="mt-2 flex flex-wrap gap-2 text-xs">
        <Link href={`/compromisos?persona=${p.id}`} className="chip bg-marino-100 text-marino">{abiertos} abiertos</Link>
        {vencidos > 0 && <span className="chip bg-peligro-100 text-peligro">{vencidos} vencidos</span>}
        {!p.telefono && !p.email && <span className="chip bg-alerta-100 text-alerta">Sin contacto</span>}
      </div>
      {editando && (
        <form className="mt-3 space-y-2" action={(fd) => empezar(async () => {
          const r = await editarPersona(p.id, fd)
          if (r.ok) setEditando(false); else setError(r.error)
        })}>
          <input name="cargo" defaultValue={p.cargo} className="campo" placeholder="Cargo" />
          <input name="area" defaultValue={p.area} className="campo" placeholder="Área" />
          <input name="telefono" defaultValue={p.telefono} className="campo" placeholder="Teléfono con código de país (549…)" />
          <input name="email" defaultValue={p.email} className="campo" placeholder="Mail" />
          {equipo && <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="referente" defaultChecked={p.referente} /> Referente (se le escala lo trabado)</label>}
          {error && <p className="text-sm text-peligro">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <button className="boton-marino" disabled={pendiente}>Guardar</button>
            <button type="button" className="boton-suave" onClick={() => setEditando(false)}>Cancelar</button>
            {equipo && p.equipo && p.tiene_pin && (
              <button type="button" className="boton-suave text-gris" onClick={() => empezar(async () => { await olvidarPin(p.id) })}>Borrar PIN</button>
            )}
          </div>
        </form>
      )}
    </div>
  )
}

export function NuevaPersona() {
  const [error, setError] = useState('')
  const [ok, setOk] = useState(false)
  const [pendiente, empezar] = useTransition()
  return (
    <section className="tarjeta p-5">
      <h2 className="mb-3 text-base font-extrabold text-marino">Sumar a alguien</h2>
      <form className="grid gap-2 sm:grid-cols-3" action={(fd) => empezar(async () => {
        setOk(false)
        const r = await agregarPersona(fd)
        if (r.ok) setOk(true); else setError(r.error)
      })}>
        <input name="nombre" className="campo" placeholder="Nombre y apellido" required />
        <input name="cargo" className="campo" placeholder="Cargo" />
        <input name="area" className="campo" placeholder="Área" />
        <input name="telefono" className="campo" placeholder="Teléfono (549…)" />
        <input name="email" className="campo" placeholder="Mail" />
        <select name="organizacion" className="campo" defaultValue="ECOM">
          <option value="ECOM">ECOM</option><option value="Banco">Banco del Chaco</option><option value="Otra">Otra</option><option value="DA">Digital Amenities</option>
        </select>
        <div className="flex items-center gap-3 sm:col-span-3">
          <button className="boton-primario" disabled={pendiente}>Agregar</button>
          {ok && <span className="text-sm font-semibold text-ok">Listo.</span>}
          {error && <span className="text-sm text-peligro">{error}</span>}
        </div>
      </form>
    </section>
  )
}
