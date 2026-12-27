'use client'

import { useState } from 'react'

export function Copiar({ texto, etiqueta = 'Copiar' }: { texto: string; etiqueta?: string }) {
  const [ok, setOk] = useState(false)
  return (
    <button className="boton-primario" onClick={() => { navigator.clipboard?.writeText(texto).catch(() => {}); setOk(true); setTimeout(() => setOk(false), 2000) }}>
      {ok ? '¡Copiado!' : etiqueta}
    </button>
  )
}

export function Imprimir() {
  return <button className="boton-borde" onClick={() => window.print()}>Imprimir o PDF</button>
}
