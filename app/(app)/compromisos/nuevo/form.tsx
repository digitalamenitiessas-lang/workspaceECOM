'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { crearCompromiso } from '@/lib/acciones'

type P = { id: number; nombre: string; organizacion: string }

export function FormNuevo({ gente, equipo }: { gente: P[]; equipo: boolean }) {
  const router = useRouter()
  const [error, setError] = useState('')
  const [pendiente, empezar] = useTransition()
  const [resp, setResp] = useState('')
  const [vence, setVence] = useState('')

  return (
    <form className="tarjeta space-y-4 p-5" action={(fd) => {
      setError('')
      empezar(async () => {
        const r = await crearCompromiso(fd)
        if (r.ok && r.codigo) router.push(`/compromisos/${r.codigo}`)
        else if (!r.ok) setError(r.error)
      })
    }}>
      <div><label className="etiqueta">Qué hay que hacer</label><input name="titulo" className="campo" placeholder="Ej.: Archivo de lo debitado por el banco en noviembre" required /></div>
      <div><label className="etiqueta">Qué esperamos recibir, concreto</label><textarea name="esperado" rows={2} className="campo" placeholder="Ej.: El TXT que devuelve el banco, con el detalle por persona" /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="etiqueta">Responsable</label>
          <select name="responsable_id" className="campo" value={resp} onChange={(e) => setResp(e.target.value)}>
            <option value="">— Elegí una persona —</option>
            {gente.map((p) => <option key={p.id} value={p.id}>{p.nombre}{p.organizacion === 'DA' ? ' (DA)' : ''}</option>)}
          </select>
        </div>
        <div><label className="etiqueta">Para cuándo</label><input type="date" name="vence" className="campo" value={vence} onChange={(e) => setVence(e.target.value)} /></div>
      </div>
      <div><label className="etiqueta">Qué se frena si no llega</label><input name="bloquea" className="campo" placeholder="Ej.: La conciliación con el banco" /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="etiqueta">Etapa</label>
          <select name="etapa" className="campo" defaultValue="corto">
            <option value="relevar">Relevar</option><option value="corto">Corto plazo</option><option value="mediano">Mediano plazo</option><option value="largo">Largo plazo</option>
          </select>
        </div>
        {equipo && (
          <div><label className="etiqueta">Tipo</label>
            <select name="tipo" className="campo" defaultValue="pedido">
              <option value="pedido">Pedido (alguien nos tiene que dar algo)</option><option value="entrega">Entrega de Digital Amenities</option>
            </select>
          </div>
        )}
      </div>
      <div><label className="etiqueta">Detalle (opcional)</label><textarea name="detalle" rows={3} className="campo" /></div>
      {(!resp || !vence) && (
        <p className="rounded-xl bg-alerta-100 px-3 py-2 text-sm text-alerta">
          {!resp && !vence ? 'Falta responsable y fecha.' : !resp ? 'Falta el responsable.' : 'Falta la fecha.'} Se puede guardar igual, pero va a quedar marcado hasta que se complete.
        </p>
      )}
      {error && <p className="text-sm font-semibold text-peligro">{error}</p>}
      <button className="boton-primario" disabled={pendiente}>Crear compromiso</button>
    </form>
  )
}
