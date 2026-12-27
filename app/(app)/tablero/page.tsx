import Link from 'next/link'
import { requierePersona } from '@/lib/sesion'
import { compromisos, ETAPAS, abierto, vencido, lado, hoy, type Compromiso } from '@/lib/datos'
import { Seccion, Numero, Avatar, Estado } from '@/components/ui'
import { fecha } from '@/lib/textos'

const SEG = [
  { k: 'aceptado', l: 'Aceptado', c: 'bg-ok' },
  { k: 'entregado', l: 'Entregado', c: 'bg-magenta' },
  { k: 'en_curso', l: 'En curso', c: 'bg-celeste' },
  { k: 'pendiente', l: 'Pendiente', c: 'bg-marino-100' },
  { k: 'vencido', l: 'Vencido', c: 'bg-peligro' },
]

const segmento = (c: Compromiso) => (vencido(c) ? 'vencido' : c.estado === 'bloqueado' ? 'pendiente' : c.estado)

export default async function Tablero() {
  await requierePersona()
  const todos = (await compromisos()).filter((c) => c.estado !== 'descartado')
  const abiertos = todos.filter(abierto)

  const porPersona = new Map<string, { id: number | null; nombre: string; org: string; abiertos: number; vencidos: number; recordatorios: number; cerrados: number }>()
  for (const c of todos) {
    const k = c.responsable ?? 'Sin responsable'
    const x = porPersona.get(k) ?? { id: c.responsable_id, nombre: k, org: c.responsable_org ?? '', abiertos: 0, vencidos: 0, recordatorios: 0, cerrados: 0 }
    if (abierto(c)) x.abiertos++; else x.cerrados++
    if (vencido(c)) x.vencidos++
    x.recordatorios += c.recordatorios
    porPersona.set(k, x)
  }
  const ranking = [...porPersona.values()].filter((x) => x.abiertos > 0).sort((a, b) => b.vencidos - a.vencidos || b.abiertos - a.abiertos)

  const semanas: { desde: string; xs: Compromiso[] }[] = []
  const base = new Date(hoy() + 'T12:00:00')
  base.setDate(base.getDate() - ((base.getDay() + 6) % 7))
  for (let i = 0; i < 6; i++) {
    const d = new Date(base); d.setDate(base.getDate() + i * 7)
    const desde = d.toISOString().slice(0, 10)
    const h = new Date(d); h.setDate(d.getDate() + 7)
    const hasta = h.toISOString().slice(0, 10)
    semanas.push({ desde, xs: todos.filter((c) => c.vence && c.vence >= desde && c.vence < hasta) })
  }

  const entregas = todos.filter((c) => c.tipo === 'entrega')
  const da = { hechas: entregas.filter((c) => ['entregado', 'aceptado'].includes(c.estado)).length, total: entregas.length, vencidas: entregas.filter(vencido).length }
  const pedidos = todos.filter((c) => lado(c) === 'ECOM')
  const ecom = { hechos: pedidos.filter((c) => ['entregado', 'aceptado'].includes(c.estado)).length, total: pedidos.length, vencidos: pedidos.filter(vencido).length }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-marino">Tablero</h1>
        <p className="mt-1 text-gris">Cómo viene el proyecto y dónde se traba.</p>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Numero valor={`${ecom.hechos}/${ecom.total}`} texto="Pedidos a ECOM resueltos" tono="magenta" />
        <Numero valor={ecom.vencidos} texto="Pedidos a ECOM vencidos" tono="peligro" />
        <Numero valor={`${da.hechas}/${da.total}`} texto="Entregas de Digital Amenities" />
        <Numero valor={da.vencidas} texto="Entregas nuestras vencidas" tono={da.vencidas ? 'peligro' : 'ok'} />
      </div>

      <Seccion titulo="Avance por etapa">
        <div className="space-y-4 px-1 py-2">
          {ETAPAS.map((e) => {
            const xs = todos.filter((c) => c.etapa === e.v)
            if (!xs.length) return null
            return (
              <div key={e.v}>
                <div className="mb-1 flex justify-between text-sm"><b>{e.l}</b><span className="text-gris">{xs.filter((c) => c.estado === 'aceptado').length} de {xs.length} cerrados</span></div>
                <div className="flex h-3 overflow-hidden rounded-full bg-fondo">
                  {SEG.map((s) => {
                    const n = xs.filter((c) => segmento(c) === s.k).length
                    return n ? <div key={s.k} className={s.c} style={{ width: `${(n / xs.length) * 100}%` }} title={`${s.l}: ${n}`} /> : null
                  })}
                </div>
              </div>
            )
          })}
          <div className="flex flex-wrap gap-3 pt-1 text-xs text-gris">
            {SEG.map((s) => <span key={s.k} className="inline-flex items-center gap-1.5"><span className={`size-2.5 rounded-full ${s.c}`} />{s.l}</span>)}
          </div>
        </div>
      </Seccion>

      <div className="grid gap-5 lg:grid-cols-2">
        <Seccion titulo="Dónde se traba">
          <div className="-mx-1 overflow-x-auto"><table className="w-full text-sm">
            <thead><tr className="text-left text-xs uppercase tracking-wide text-gris"><th className="px-2 py-2">Responsable</th><th className="px-2 text-right"><span className="sm:hidden">Abie.</span><span className="hidden sm:inline">Abiertos</span></th><th className="px-2 text-right"><span className="sm:hidden">Venc.</span><span className="hidden sm:inline">Vencidos</span></th><th className="hidden px-2 text-right sm:table-cell">Recordatorios</th></tr></thead>
            <tbody>
              {ranking.map((x) => (
                <tr key={x.nombre} className="border-t border-borde">
                  <td className="px-2 py-2"><Link href={`/compromisos?persona=${x.id ?? 'sin'}`} className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 font-semibold">
                    {x.nombre === 'Sin responsable' ? <span className="chip bg-peligro-100 text-peligro">Sin responsable</span> : <><Avatar nombre={x.nombre} chico />{x.nombre}</>}
                    {x.org === 'DA' && <span className="chip bg-marino text-white">DA</span>}
                  </Link></td>
                  <td className="px-2 text-right">{x.abiertos}</td>
                  <td className={`px-2 text-right font-bold ${x.vencidos ? 'text-peligro' : 'text-gris'}`}>{x.vencidos}</td>
                  <td className="hidden px-2 text-right text-gris sm:table-cell">{x.recordatorios}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </Seccion>

        <Seccion titulo="Próximas seis semanas">
          <div className="space-y-3 px-1">
            {semanas.map((s, i) => (
              <div key={s.desde}>
                <div className="text-xs font-bold uppercase tracking-wide text-gris">{i === 0 ? 'Esta semana' : `Semana del ${fecha(s.desde)}`}</div>
                {s.xs.length ? (
                  <ul className="mt-1 space-y-1">
                    {s.xs.map((c) => (
                      <li key={c.id}><Link href={`/compromisos/${c.codigo}`} className="flex items-center gap-2 rounded-lg px-2 py-1 text-sm hover:bg-fondo">
                        <span className="w-12 shrink-0 text-xs font-semibold text-gris sm:w-14">{fecha(c.vence).slice(0, 5)}</span>
                        <span className={`size-2 shrink-0 rounded-full ${lado(c) === 'DA' ? 'bg-marino' : 'bg-magenta'}`} />
                        <span className="min-w-0 flex-1 truncate">{c.titulo}</span>
                        <span className="hidden sm:inline"><Estado estado={vencido(c) ? 'bloqueado' : c.estado} /></span>
                      </Link></li>
                    ))}
                  </ul>
                ) : <p className="px-2 py-1 text-sm text-gris/70">Nada.</p>}
              </div>
            ))}
          </div>
        </Seccion>
      </div>
      {abiertos.some((c) => !c.vence) && (
        <p className="text-sm text-alerta">Hay {abiertos.filter((c) => !c.vence).length} compromisos sin fecha: no aparecen en el calendario.</p>
      )}
    </div>
  )
}
