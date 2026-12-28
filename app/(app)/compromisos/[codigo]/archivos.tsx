import type { Adjunto } from '@/lib/datos'
import { fechaHora, peso } from '@/lib/textos'
import { Clip } from './selector-archivos'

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
