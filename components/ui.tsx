import Link from 'next/link'
import { type Compromiso, diasHasta, etiquetaEstado, etiquetaEtapa, lado, vencido } from '@/lib/datos'
import { fecha, fechaHora } from '@/lib/textos'

const ESTILO_ESTADO: Record<string, string> = {
  pendiente: 'bg-marino-100 text-marino',
  en_curso: 'bg-celeste/15 text-marino-700',
  bloqueado: 'bg-alerta-100 text-alerta',
  entregado: 'bg-magenta-100 text-magenta-700',
  aceptado: 'bg-ok-100 text-ok',
  descartado: 'bg-borde text-gris',
}

export function Estado({ estado }: { estado: string }) {
  return <span className={`chip ${ESTILO_ESTADO[estado] ?? ''}`}>{etiquetaEstado(estado)}</span>
}

export function Vence({ c }: { c: Pick<Compromiso, 'estado' | 'vence'> }) {
  if (!c.vence) return <span className="chip bg-alerta-100 text-alerta">Sin fecha</span>
  if (!['pendiente', 'en_curso', 'bloqueado'].includes(c.estado)) return <span className="text-xs text-gris">{fecha(c.vence)}</span>
  const d = diasHasta(c.vence)
  if (vencido(c)) return <span className="chip bg-peligro-100 text-peligro">Venció hace {-d} {d === -1 ? 'día' : 'días'}</span>
  if (d === 0) return <span className="chip bg-alerta-100 text-alerta">Vence hoy</span>
  if (d <= 3) return <span className="chip bg-alerta-100 text-alerta">Vence en {d} {d === 1 ? 'día' : 'días'}</span>
  return <span className="text-xs font-semibold text-gris">Vence {fecha(c.vence)}</span>
}

export function Lado({ c }: { c: Pick<Compromiso, 'tipo' | 'responsable_org'> }) {
  const l = lado(c)
  return <span className={`chip ${l === 'DA' ? 'bg-marino text-white' : 'bg-linear-to-r from-rojo to-vino text-white'}`}>{l === 'DA' ? 'DA' : 'ECOM'}</span>
}

export function Avatar({ nombre, chico = false }: { nombre: string | null; chico?: boolean }) {
  const ini = (nombre ?? '?').split(' ').map((x) => x[0]).slice(0, 2).join('').toUpperCase()
  return <span className={`grid shrink-0 place-items-center rounded-full bg-marino-100 font-bold text-marino ${chico ? 'size-6 text-[10px]' : 'size-8 text-xs'}`}>{ini}</span>
}

export function FilaCompromiso({ c, mostrarResponsable = true }: { c: Compromiso; mostrarResponsable?: boolean }) {
  const sinResp = !c.responsable
  return (
    <Link href={`/compromisos/${c.codigo}`} className="group flex items-start gap-2.5 rounded-xl px-2 py-3 transition hover:bg-fondo sm:gap-3 sm:px-3">
      <div className="pt-0.5"><Lado c={c} /></div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-xs font-bold text-gris">{c.codigo}</span>
          <span className="min-w-0 break-words font-semibold text-tinta group-hover:text-marino">{c.titulo}</span>
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 sm:hidden"><Estado estado={c.estado} /><Vence c={c} /></div>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gris">
          {mostrarResponsable && (sinResp
            ? <span className="chip bg-peligro-100 text-peligro">Sin responsable</span>
            : <span className="inline-flex items-center gap-1.5"><Avatar nombre={c.responsable} chico />{c.responsable}</span>)}
          <span>· {etiquetaEtapa(c.etapa)}</span>
          {c.recordatorios > 0 && <span>· {c.recordatorios} {c.recordatorios === 1 ? 'recordatorio' : 'recordatorios'}, el último {fechaHora(c.ultimo_recordatorio)}</span>}
          {c.pruebas > 0 && <span>· pruebas {c.pruebas_ok}/{c.pruebas}{c.pruebas_falla ? `, ${c.pruebas_falla} con falla` : ''}</span>}
        </div>
      </div>
      <div className="hidden shrink-0 flex-col items-end gap-1 sm:flex">
        <Estado estado={c.estado} />
        <Vence c={c} />
      </div>
    </Link>
  )
}

export function Seccion({ titulo, extra, children, className = '' }: { titulo: string; extra?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`tarjeta min-w-0 p-4 sm:p-5 ${className}`}>
      <div className="mb-2 flex items-center justify-between gap-3 px-1">
        <h2 className="text-base font-extrabold text-marino">{titulo}</h2>
        {extra}
      </div>
      {children}
    </section>
  )
}

export function Vacio({ children }: { children: React.ReactNode }) {
  return <p className="px-3 py-4 text-sm text-gris">{children}</p>
}

export function Numero({ valor, texto, tono = 'marino' }: { valor: React.ReactNode; texto: string; tono?: 'marino' | 'magenta' | 'peligro' | 'ok' | 'alerta' }) {
  const color = { marino: 'text-marino', magenta: 'text-magenta', peligro: 'text-peligro', ok: 'text-ok', alerta: 'text-alerta' }[tono]
  return (
    <div className="tarjeta p-4">
      <div className={`text-3xl font-extrabold tracking-tight ${color}`}>{valor}</div>
      <div className="mt-1 text-sm font-medium text-gris">{texto}</div>
    </div>
  )
}
