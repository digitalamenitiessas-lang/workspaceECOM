'use client'

import { useState, useTransition } from 'react'
import { comentar } from '@/lib/acciones'

export function Comentar({ codigo }: { codigo: string }) {
  const [texto, setTexto] = useState('')
  const [error, setError] = useState('')
  const [pendiente, empezar] = useTransition()
  return (
    <form onSubmit={(e) => {
      e.preventDefault()
      empezar(async () => {
        const r = await comentar(codigo, texto)
        if (r.ok) setTexto(''); else setError(r.error)
      })
    }}>
      <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={2} className="campo" placeholder="Escribí una novedad, una duda o una respuesta…" />
      {error && <p className="mt-1 text-sm text-peligro">{error}</p>}
      <button className="boton-marino mt-2" disabled={pendiente || !texto.trim()}>Comentar</button>
    </form>
  )
}
