'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { SelectorArchivos, adjuntar } from '@/components/selector-archivos'

export function Comentar({ codigo }: { codigo: string }) {
  const router = useRouter()
  const [texto, setTexto] = useState('')
  const [archivos, setArchivos] = useState<File[]>([])
  const [error, setError] = useState('')
  const [pendiente, empezar] = useTransition()
  return (
    <form onSubmit={(e) => {
      e.preventDefault()
      setError('')
      empezar(async () => {
        const r = await adjuntar(codigo, { modo: 'comentario', texto }, archivos)
        if (r.ok) { setTexto(''); setArchivos([]); router.refresh() } else setError(r.error)
      })
    }}>
      <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={2} className="campo" placeholder="Escribí una novedad, una duda o una respuesta…" />
      <div className="mt-2"><SelectorArchivos archivos={archivos} cambiar={setArchivos} /></div>
      {error && <p className="mt-1 text-sm text-peligro">{error}</p>}
      <button className="boton-marino mt-2" disabled={pendiente || (!texto.trim() && !archivos.length)}>
        {pendiente ? (archivos.length ? 'Subiendo…' : 'Guardando…') : 'Comentar'}
      </button>
    </form>
  )
}
