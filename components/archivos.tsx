import type { Adjunto } from '@/lib/datos'
import { fechaHora, peso } from '@/lib/textos'

export function ListaArchivos({ archivos, conAutor = false }: { archivos: Adjunto[]; conAutor?: boolean }) {
  return (
    <ul className="space-y-1.5">
      {archivos.map((a) => (
        <li key={a.id}>
          <a href={`/api/archivos/${a.id}`} target="_blank" rel="noreferrer"
            className="flex min-w-0 items-center gap-2 rounded-lg border border-borde bg-white px-3 py-2 text-sm hover:border-marino hover:bg-marino-100/40">
            <span className="text-marino"><Clip /></span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold text-marino">{a.nombre}</span>
              {conAutor && <span className="block truncate text-xs text-gris">{a.persona ?? '—'} · {fechaHora(a.creado)}</span>}
            </span>
            <span className="shrink-0 text-xs text-gris">{peso(a.tamano)}</span>
          </a>
        </li>
      ))}
    </ul>
  )
}

export function Clip() {
  return (
    <svg viewBox="0 0 24 24" className="inline size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
    </svg>
  )
}
