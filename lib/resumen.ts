import 'server-only'
import { q } from './db'
import { compromisos, abierto, vencido, lado, hoy, diasHasta, type Compromiso } from './datos'
import { fecha } from './textos'

export type Resumen = {
  desde: string
  hasta: string
  hechos: { codigo: string; titulo: string; quien: string | null; lado: string; tipo: string; cuando: string }[]
  vencidos: Compromiso[]
  proximos: Compromiso[]
  sinResponsable: Compromiso[]
  recordatorios: number
  totales: { abiertosEcom: number; abiertosDa: number; vencidosEcom: number; vencidosDa: number; entregadosDa: number; entregasDa: number }
}

export async function armarResumen(dias = 7): Promise<Resumen> {
  const hasta = hoy()
  const desde = new Date(Date.parse(hasta) - dias * 86400_000).toISOString().slice(0, 10)
  const todos = await compromisos()
  const hechosTodos = await q<Resumen['hechos'][number]>(
    `select c.codigo, c.titulo, p.nombre as quien, e.tipo, to_char(e.creado, 'YYYY-MM-DD') as cuando,
            case when coalesce(r.organizacion, case when c.tipo = 'entrega' then 'DA' else 'ECOM' end) = 'DA' then 'DA' else 'ECOM' end as lado
       from eventos e join compromisos c on c.id = e.compromiso_id
       left join personas p on p.id = e.persona_id left join personas r on r.id = c.responsable_id
      where e.tipo in ('entrega', 'aceptado') and e.creado >= $1::date
      order by e.creado, e.id`, [desde])
  // Un renglón por compromiso, con lo último que pasó (si se entregó y se aceptó, queda «aceptado»)
  const porCodigo = new Map(hechosTodos.map((h) => [h.codigo, h]))
  const hechos = [...porCodigo.values()]
  const [{ n }] = await q<{ n: number }>(`select count(*)::int as n from eventos where tipo = 'recordatorio' and creado >= $1::date`, [desde])
  const abiertos = todos.filter(abierto)
  const entregas = todos.filter((c) => c.tipo === 'entrega' && c.estado !== 'descartado')
  return {
    desde, hasta, hechos, recordatorios: n,
    vencidos: abiertos.filter(vencido).sort((a, b) => (a.vence ?? '').localeCompare(b.vence ?? '')),
    proximos: abiertos.filter((c) => c.vence && !vencido(c) && diasHasta(c.vence) <= 7),
    sinResponsable: abiertos.filter((c) => !c.responsable_id),
    totales: {
      abiertosEcom: abiertos.filter((c) => lado(c) === 'ECOM').length,
      abiertosDa: abiertos.filter((c) => lado(c) === 'DA').length,
      vencidosEcom: abiertos.filter((c) => lado(c) === 'ECOM' && vencido(c)).length,
      vencidosDa: abiertos.filter((c) => lado(c) === 'DA' && vencido(c)).length,
      entregadosDa: entregas.filter((c) => ['entregado', 'aceptado'].includes(c.estado)).length,
      entregasDa: entregas.length,
    },
  }
}

/** El mismo resumen en texto, para mandar por WhatsApp o mail, o para que lo lea un asistente. */
export function resumenEnTexto(r: Resumen, url: string): string {
  const linea = (c: Compromiso) => `• ${c.titulo} — ${c.responsable ?? 'sin responsable'}${c.vence ? ` (${fecha(c.vence)})` : ''}`
  const partes = [
    `*ECOM · Digital Amenities — Resumen semanal*`,
    `Semana del ${fecha(r.desde)} al ${fecha(r.hasta)}`,
    '',
    `*Se resolvió (${r.hechos.length})*`,
    ...(r.hechos.length ? r.hechos.map((h) => `• ${h.titulo} — ${h.tipo === 'aceptado' ? 'aceptado' : 'entregado'}${h.quien ? ` por ${h.quien}` : ''}`) : ['• Nada esta semana.']),
    '',
    `*Vencido (${r.vencidos.length})*`,
    ...(r.vencidos.length ? r.vencidos.map(linea) : ['• Nada vencido.']),
    '',
    `*Vence en los próximos 7 días (${r.proximos.length})*`,
    ...(r.proximos.length ? r.proximos.map(linea) : ['• Nada.']),
  ]
  if (r.sinResponsable.length) partes.push('', `*Falta asignar responsable (${r.sinResponsable.length})*`, ...r.sinResponsable.map((c) => `• ${c.titulo}`))
  partes.push('', `Digital Amenities entregó ${r.totales.entregadosDa} de ${r.totales.entregasDa} entregas comprometidas.`, `Detalle: ${url}`)
  return partes.join('\n')
}
