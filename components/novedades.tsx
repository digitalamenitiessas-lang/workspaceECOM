import Link from 'next/link'
import type { Evento } from '@/lib/datos'
import { fechaHora, hace } from '@/lib/textos'

const ICONO: Record<string, { i: string; c: string }> = {
  creado: { i: '＋', c: 'bg-marino-100 text-marino' },
  comentario: { i: '✎', c: 'bg-marino-100 text-marino' },
  estado: { i: '↻', c: 'bg-marino-100 text-marino' },
  recordatorio: { i: '⏰', c: 'bg-alerta-100 text-alerta' },
  escalado: { i: '⇧', c: 'bg-peligro-100 text-peligro' },
  entrega: { i: '↗', c: 'bg-magenta-100 text-magenta-700' },
  aceptado: { i: '✓', c: 'bg-ok-100 text-ok' },
  reabierto: { i: '↺', c: 'bg-alerta-100 text-alerta' },
  reasignado: { i: '⇄', c: 'bg-marino-100 text-marino' },
  fecha: { i: '📅', c: 'bg-marino-100 text-marino' },
  prueba: { i: '☑', c: 'bg-ok-100 text-ok' },
}

const VERBO: Record<string, string> = {
  creado: 'creó', comentario: 'comentó', estado: 'actualizó', recordatorio: 'recordó', escalado: 'escaló',
  entrega: 'entregó', aceptado: 'aceptó', reabierto: 'reabrió', reasignado: 'reasignó', fecha: 'cambió la fecha de', prueba: 'probó',
}

export function Novedades({ eventos }: { eventos: Evento[] }) {
  if (!eventos.length) return <p className="px-1 py-3 text-sm text-gris">No hubo movimientos nuevos.</p>
  return (
    <ol className="space-y-3">
      {eventos.map((e) => {
        const ic = ICONO[e.tipo] ?? ICONO.estado
        return (
          <li key={e.id} className="flex gap-3">
            <span className={`grid size-7 shrink-0 place-items-center rounded-full text-xs ${ic.c}`}>{ic.i}</span>
            <div className="min-w-0 text-sm">
              <div><b className="text-tinta">{e.persona ?? 'Alguien'}</b> <span className="text-gris">{VERBO[e.tipo] ?? 'tocó'}</span>{' '}
                {e.codigo && <Link href={`/compromisos/${e.codigo}`} className="font-semibold text-marino hover:underline">{e.titulo}</Link>}
              </div>
              {e.texto && e.tipo !== 'creado' && <div className="mt-0.5 line-clamp-2 text-gris">{e.texto}</div>}
              <div className="mt-0.5 text-xs text-gris/80" title={fechaHora(e.creado)}>{hace(e.creado)}</div>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
