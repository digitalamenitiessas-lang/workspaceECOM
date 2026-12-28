import type { Evento } from '@/lib/datos'
import { fechaHora } from '@/lib/textos'
import { ListaArchivos } from '@/components/archivos'

const TITULO: Record<string, string> = {
  creado: 'Creado', comentario: 'Comentario', estado: 'Actualización', recordatorio: 'Recordatorio', escalado: 'Escalado',
  entrega: 'Entregado', aceptado: 'Aceptado', reabierto: 'Reabierto', reasignado: 'Reasignado', fecha: 'Cambio de fecha', prueba: 'Prueba',
}
const COLOR: Record<string, string> = {
  recordatorio: 'bg-alerta', escalado: 'bg-peligro', entrega: 'bg-magenta', aceptado: 'bg-ok', reabierto: 'bg-alerta', prueba: 'bg-ok',
}

export function Historial({ eventos }: { eventos: Evento[] }) {
  return (
    <ol className="relative ml-2 border-l-2 border-borde">
      {eventos.map((e) => (
        <li key={e.id} className="relative pb-5 pl-5 last:pb-0">
          <span className={`absolute -left-[7px] top-1.5 size-3 rounded-full ring-4 ring-white ${COLOR[e.tipo] ?? 'bg-marino'}`} />
          <div className="flex flex-wrap items-baseline gap-x-2 text-sm">
            <b className="text-tinta">{TITULO[e.tipo] ?? e.tipo}</b>
            <span className="text-gris">{e.persona ?? ''}</span>
            <span className="ml-auto text-xs font-semibold text-gris">{fechaHora(e.creado)}</span>
          </div>
          {e.texto && <p className="mt-1 whitespace-pre-line text-sm text-tinta/90">{e.texto}</p>}
          {e.datos?.enlace && <a href={e.datos.enlace} target="_blank" rel="noreferrer" className="mt-1 inline-block text-sm font-semibold text-marino underline">Abrir el enlace</a>}
          {e.archivos && e.archivos.length > 0 && <div className="mt-2"><ListaArchivos archivos={e.archivos} /></div>}
        </li>
      ))}
    </ol>
  )
}
