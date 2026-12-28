import Link from 'next/link'
import { notFound } from 'next/navigation'
import { headers } from 'next/headers'
import { requierePersona } from '@/lib/sesion'
import { compromiso, eventos, pruebas, personas, etiquetaEtapa, vencido } from '@/lib/datos'
import { Estado, Vence, Lado, Avatar } from '@/components/ui'
import { fecha, fechaHora } from '@/lib/textos'
import { Acciones } from './acciones'
import { Pruebas } from './pruebas'
import { Comentar } from './comentar'
import { Historial } from './historial'
import { ListaArchivos } from '@/components/archivos'

export default async function Detalle({ params }: { params: Promise<{ codigo: string }> }) {
  const yo = await requierePersona()
  const { codigo } = await params
  const c = await compromiso(codigo)
  if (!c) notFound()
  const [hist, tests, gente] = await Promise.all([eventos(c.id), pruebas(c.id), personas()])
  const archivos = hist.flatMap((e) => e.archivos ?? []).reverse()
  const h = await headers()
  const url = `${h.get('x-forwarded-proto') ?? 'http'}://${h.get('host')}/compromisos/${c.codigo}`
  const referente = gente.find((p) => p.referente) ?? null
  const puede = {
    estado: yo.equipo || yo.referente || c.responsable_id === yo.id || c.pedido_por_id === yo.id,
    aceptar: yo.equipo || yo.referente || c.pedido_por_id === yo.id,
    editar: yo.equipo || c.pedido_por_id === yo.id,
    equipo: yo.equipo,
  }
  const escalable = c.recordatorios >= 2 || (vencido(c) && c.recordatorios >= 1)

  return (
    <div className="space-y-5">
      <Link href="/compromisos" className="text-sm font-semibold text-marino hover:underline">← Compromisos</Link>
      <div className="tarjeta p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <Lado c={c} /><span className="text-sm font-bold text-gris">{c.codigo}</span>
          <span className="text-sm text-gris">· {etiquetaEtapa(c.etapa)} · {c.tipo === 'entrega' ? 'Entrega de Digital Amenities' : 'Pedido'}</span>
          <div className="ml-auto flex items-center gap-2"><Estado estado={c.estado} /><Vence c={c} /></div>
        </div>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-marino sm:text-3xl">{c.titulo}</h1>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <Dato t="Responsable">
            {c.responsable
              ? <span className="flex items-center gap-2"><Avatar nombre={c.responsable} />{c.responsable}</span>
              : <span className="chip bg-peligro-100 text-peligro">Sin responsable</span>}
          </Dato>
          <Dato t="Lo pidió">{c.pedido_por ?? '—'}</Dato>
          <Dato t="Para cuándo">{c.vence ? fecha(c.vence) : <span className="chip bg-alerta-100 text-alerta">Sin fecha</span>}</Dato>
        </div>
        {(c.esperado || c.bloquea || c.detalle) && (
          <div className="mt-5 grid gap-4 border-t border-borde pt-5 sm:grid-cols-2">
            {c.esperado && <Dato t="Qué esperamos recibir"><p className="text-sm leading-relaxed">{c.esperado}</p></Dato>}
            {c.bloquea && <Dato t="Si no llega, se frena"><p className="text-sm leading-relaxed">{c.bloquea}</p></Dato>}
            {c.detalle && <Dato t="Detalle" className="sm:col-span-2"><p className="whitespace-pre-line text-sm leading-relaxed">{c.detalle}</p></Dato>}
          </div>
        )}
        {c.recordatorios > 0 && (
          <p className="mt-4 rounded-xl bg-alerta-100 px-3 py-2 text-sm text-alerta">
            Recordado {c.recordatorios} {c.recordatorios === 1 ? 'vez' : 'veces'}. El último, el {fechaHora(c.ultimo_recordatorio)}.
          </p>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-5">
          {tests.length > 0 && <Pruebas codigo={c.codigo} pruebas={tests} equipo={yo.equipo} />}
          {tests.length === 0 && yo.equipo && c.tipo === 'entrega' && <Pruebas codigo={c.codigo} pruebas={[]} equipo />}
          {archivos.length > 0 && (
            <section className="tarjeta p-5">
              <h2 className="text-base font-extrabold text-marino">Archivos</h2>
              <p className="mb-3 text-sm text-gris">Todo lo que se subió en este compromiso, lo último arriba.</p>
              <ListaArchivos archivos={archivos} conAutor />
            </section>
          )}
          <section className="tarjeta p-5">
            <h2 className="mb-4 text-base font-extrabold text-marino">Historial</h2>
            <Historial eventos={hist} />
            <div className="mt-5 border-t border-borde pt-4"><Comentar codigo={c.codigo} /></div>
          </section>
        </div>
        {/* En celular las acciones van primero: es lo que se viene a hacer */}
        <div className="order-first min-w-0 lg:order-none">
        <Acciones
          c={c} yo={{ id: yo.id, nombre: yo.nombre }} url={url} puede={puede} escalable={escalable}
          referente={referente ? { nombre: referente.nombre, telefono: referente.telefono, email: referente.email } : null}
          gente={gente.map((p) => ({ id: p.id, nombre: p.nombre }))}
        />
        </div>
      </div>
    </div>
  )
}

function Dato({ t, children, className = '' }: { t: string; children: React.ReactNode; className?: string }) {
  return <div className={className}><div className="etiqueta">{t}</div><div className="font-semibold text-tinta">{children}</div></div>
}
