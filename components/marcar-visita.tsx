'use client'

import { useEffect } from 'react'
import { marcarVisita } from '@/lib/acciones'

/** Marca la visita después de mostrar las novedades, para que la próxima vez se vea solo lo nuevo. */
export function MarcarVisita() {
  useEffect(() => {
    const t = setTimeout(() => { marcarVisita() }, 4000)
    return () => clearTimeout(t)
  }, [])
  return null
}
