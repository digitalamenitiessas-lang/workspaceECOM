'use client'

import { useRef } from 'react'
import { peso } from '@/lib/textos'
import { Clip } from '@/components/archivos'

// Elegir archivos para adjuntar, con la lista de lo elegido y la opción de sacar uno.
export function SelectorArchivos({ archivos, cambiar }: { archivos: File[]; cambiar: (a: File[]) => void }) {
  const ref = useRef<HTMLInputElement>(null)
  return (
    <div>
      <input ref={ref} type="file" multiple className="hidden"
        onChange={(e) => { cambiar([...archivos, ...Array.from(e.target.files ?? [])]); e.target.value = '' }} />
      <button type="button" className="boton-suave" onClick={() => ref.current?.click()}>
        <Clip /> Adjuntar archivos
      </button>
      {archivos.length > 0 && (
        <ul className="mt-2 space-y-1">
          {archivos.map((a, i) => (
            <li key={i} className="flex min-w-0 items-center gap-2 rounded-lg bg-fondo px-2.5 py-1.5 text-sm">
              <Clip />
              <span className="min-w-0 flex-1 truncate font-semibold text-tinta">{a.name}</span>
              <span className="shrink-0 text-xs text-gris">{peso(a.size)}</span>
              <button type="button" className="shrink-0 px-1 text-gris hover:text-peligro" aria-label={`Sacar ${a.name}`}
                onClick={() => cambiar(archivos.filter((_, j) => j !== i))}>×</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

// Manda texto y archivos al servidor
export async function adjuntar(codigo: string, campos: { modo: 'comentario' | 'entrega'; texto: string; enlace?: string; titulo?: string }, archivos: File[]) {
  const fd = new FormData()
  fd.set('modo', campos.modo); fd.set('texto', campos.texto); fd.set('enlace', campos.enlace ?? ''); if (campos.titulo) fd.set('titulo', campos.titulo)
  for (const a of archivos) fd.append('archivos', a)
  try {
    const r = await fetch(`/api/compromisos/${encodeURIComponent(codigo)}/adjuntar`, { method: 'POST', body: fd })
    const j = await r.json().catch(() => ({}))
    return r.ok ? { ok: true as const, codigo: String(j.codigo ?? codigo) } : { ok: false as const, error: j.error || 'No se pudo guardar. Probá de nuevo.' }
  } catch {
    return { ok: false as const, error: 'Sin conexión. Probá de nuevo.' }
  }
}
