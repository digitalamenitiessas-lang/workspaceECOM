'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { SelectorArchivos, adjuntar } from '@/components/selector-archivos'

export type Opcion = { codigo: string; titulo: string; mio: boolean; puede: boolean }

const OTRO = 'nuevo'

/** Subir una entrega desde la pantalla Entregas: se elige el pedido, o «otro» si no hay uno cargado. */
export function SubirEntrega({ opciones }: { opciones: Opcion[] }) {
  const router = useRouter()
  const [abierto, setAbierto] = useState(false)
  const [codigo, setCodigo] = useState('')
  const [titulo, setTitulo] = useState('')
  const [texto, setTexto] = useState('')
  const [enlace, setEnlace] = useState('')
  const [archivos, setArchivos] = useState<File[]>([])
  const [error, setError] = useState('')
  const [listo, setListo] = useState('')
  const [pendiente, empezar] = useTransition()

  const elegida = opciones.find((o) => o.codigo === codigo)
  const otro = codigo === OTRO
  // Si no le toca marcarlo como entregado, queda como comentario con archivos en ese pedido
  const comoComentario = !!elegida && !elegida.puede
  const mios = opciones.filter((o) => o.mio), resto = opciones.filter((o) => !o.mio)

  const limpiar = () => { setCodigo(''); setTitulo(''); setTexto(''); setEnlace(''); setArchivos([]); setError('') }
  const enviar = () => {
    setError('')
    if (!codigo) return setError('Elegí a qué pedido corresponde.')
    if (otro && titulo.trim().length < 5) return setError('Poné un título que diga qué entregás.')
    if (!comoComentario && !texto.trim()) return setError('Contá en una línea qué entregás.')
    if (comoComentario && !texto.trim() && !archivos.length) return setError('Escribí algo o adjuntá un archivo.')
    empezar(async () => {
      const r = await adjuntar(codigo, { modo: comoComentario ? 'comentario' : 'entrega', texto, enlace, titulo: otro ? titulo : undefined }, archivos)
      if (!r.ok) return setError(r.error)
      setListo(comoComentario ? `Quedó subido en ${r.codigo}. Lo marca como entregado el responsable.` : `Listo: quedó entregado en ${r.codigo}.`)
      limpiar(); setAbierto(false); router.refresh()
    })
  }

  if (!abierto) return (
    <div className="flex flex-wrap items-center gap-3">
      <button className="boton-primario" onClick={() => { setListo(''); setAbierto(true) }}>+ Subir una entrega</button>
      {listo && <span className="rounded-xl bg-ok-100 px-3 py-1.5 text-sm font-semibold text-ok">{listo}</span>}
    </div>
  )

  return (
    <section className="tarjeta space-y-4 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-marino">Subir una entrega</h2>
          <p className="text-sm text-gris">Queda registrada con tu nombre, el día y la hora, y la ven los dos equipos.</p>
        </div>
        <button className="boton-suave shrink-0 text-gris" onClick={() => { limpiar(); setAbierto(false) }}>Cancelar</button>
      </div>

      <div>
        <label className="etiqueta" htmlFor="pedido">¿A qué pedido corresponde?</label>
        <select id="pedido" className="campo" value={codigo} onChange={(e) => setCodigo(e.target.value)}>
          <option value="">Elegí uno…</option>
          {mios.length > 0 && (
            <optgroup label="A tu cargo">
              {mios.map((o) => <option key={o.codigo} value={o.codigo}>{o.codigo} · {o.titulo}</option>)}
            </optgroup>
          )}
          {resto.length > 0 && (
            <optgroup label="Otros pedidos abiertos">
              {resto.map((o) => <option key={o.codigo} value={o.codigo}>{o.codigo} · {o.titulo}</option>)}
            </optgroup>
          )}
          <option value={OTRO}>Otro: no hay un pedido para esto</option>
        </select>
        {comoComentario && <p className="mt-1.5 text-xs text-alerta">No estás a cargo de este pedido: tus archivos quedan subidos ahí y lo marca como entregado el responsable.</p>}
      </div>

      {otro && (
        <div>
          <label className="etiqueta" htmlFor="titulo">¿Qué entregás?</label>
          <input id="titulo" className="campo" value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ej.: Planilla de mutuales con concepto de servicio" />
        </div>
      )}

      <div>
        <label className="etiqueta" htmlFor="texto">Detalle</label>
        <textarea id="texto" className="campo" rows={3} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Ej.: Van los TXT de octubre y noviembre. Falta diciembre, lo subo el lunes." />
      </div>

      <input className="campo" value={enlace} onChange={(e) => setEnlace(e.target.value)} placeholder="Enlace a una carpeta compartida (opcional)" />
      <SelectorArchivos archivos={archivos} cambiar={setArchivos} />

      {error && <p className="rounded-xl bg-peligro-100 px-3 py-2 text-sm font-semibold text-peligro">{error}</p>}
      <div className="flex justify-end">
        <button className="boton-primario w-full sm:w-auto" disabled={pendiente} onClick={enviar}>
          {pendiente ? (archivos.length ? 'Subiendo…' : 'Guardando…') : comoComentario ? 'Subir' : 'Entregar'}
        </button>
      </div>
    </section>
  )
}
