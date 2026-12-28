import 'server-only'
import { q, q1 } from './db'

export const ETAPAS = [
  { v: 'relevar', l: 'Relevar' },
  { v: 'corto', l: 'Corto plazo' },
  { v: 'mediano', l: 'Mediano plazo' },
  { v: 'largo', l: 'Largo plazo' },
] as const

export const ESTADOS = [
  { v: 'pendiente', l: 'Pendiente' },
  { v: 'en_curso', l: 'En curso' },
  { v: 'bloqueado', l: 'Bloqueado' },
  { v: 'entregado', l: 'Entregado' },
  { v: 'aceptado', l: 'Aceptado' },
  { v: 'descartado', l: 'Descartado' },
] as const

export const ABIERTOS = ['pendiente', 'en_curso', 'bloqueado']

export type Compromiso = {
  id: number; codigo: string; titulo: string; detalle: string; esperado: string; bloquea: string
  etapa: string; tipo: string; estado: string; vence: string | null; creado: string; actualizado: string
  responsable_id: number | null; responsable: string | null; responsable_org: string | null
  responsable_tel: string; responsable_email: string
  pedido_por_id: number | null; pedido_por: string | null
  recordatorios: number; ultimo_recordatorio: string | null
  pruebas: number; pruebas_ok: number; pruebas_falla: number
}

const SELECT = `
  select c.id, c.codigo, c.titulo, c.detalle, c.esperado, c.bloquea, c.etapa, c.tipo, c.estado,
         to_char(c.vence, 'YYYY-MM-DD') as vence, c.creado, c.actualizado,
         c.responsable_id, r.nombre as responsable, r.organizacion as responsable_org,
         coalesce(r.telefono, '') as responsable_tel, coalesce(r.email, '') as responsable_email,
         c.pedido_por_id, p.nombre as pedido_por,
         (select count(*)::int from eventos e where e.compromiso_id = c.id and e.tipo = 'recordatorio') as recordatorios,
         (select max(e.creado) from eventos e where e.compromiso_id = c.id and e.tipo = 'recordatorio') as ultimo_recordatorio,
         (select count(*)::int from pruebas t where t.compromiso_id = c.id) as pruebas,
         (select count(*)::int from pruebas t where t.compromiso_id = c.id and
            (select x.resultado from resultados x where x.prueba_id = t.id order by x.creado desc limit 1) = 'ok') as pruebas_ok,
         (select count(*)::int from pruebas t where t.compromiso_id = c.id and
            (select x.resultado from resultados x where x.prueba_id = t.id order by x.creado desc limit 1) = 'falla') as pruebas_falla
    from compromisos c
    left join personas r on r.id = c.responsable_id
    left join personas p on p.id = c.pedido_por_id`

export async function compromisos(where = 'true', params: unknown[] = []): Promise<Compromiso[]> {
  return q<Compromiso>(`${SELECT} where ${where} order by c.vence nulls last, c.codigo`, params)
}

export async function compromiso(codigo: string) {
  return q1<Compromiso>(`${SELECT} where c.codigo = $1`, [codigo])
}

export type Adjunto = { id: number; evento_id: number | null; nombre: string; tipo: string; tamano: number; creado: string; persona: string | null }
export type Evento = { id: number; tipo: string; texto: string; datos: any; creado: string; persona: string | null; codigo?: string; titulo?: string; archivos?: Adjunto[] }

export async function eventos(compromisoId: number) {
  const [evs, adj] = await Promise.all([
    q<Evento>(
      `select e.id, e.tipo, e.texto, e.datos, e.creado, p.nombre as persona
         from eventos e left join personas p on p.id = e.persona_id
        where e.compromiso_id = $1 order by e.creado, e.id`, [compromisoId]),
    adjuntos(compromisoId),
  ])
  for (const e of evs) e.archivos = adj.filter((a) => a.evento_id === e.id).reverse()
  return evs
}

export async function adjuntos(compromisoId: number) {
  return q<Adjunto>(
    `select a.id, a.evento_id, a.nombre, a.tipo, a.tamano, a.creado, p.nombre as persona
       from archivos a left join personas p on p.id = a.persona_id
      where a.compromiso_id = $1 order by a.creado desc, a.id desc`, [compromisoId])
}

export async function novedades(desde: string | null, limite = 12) {
  return q<Evento>(
    `select e.id, e.tipo, e.texto, e.datos, e.creado, p.nombre as persona, c.codigo, c.titulo
       from eventos e join compromisos c on c.id = e.compromiso_id left join personas p on p.id = e.persona_id
      where ($1::timestamptz is null or e.creado > $1::timestamptz)
      order by e.creado desc limit $2`, [desde, limite])
}

export type Prueba = { id: number; orden: number; titulo: string; esperado: string; resultado: string | null; comentario: string | null; quien: string | null; cuando: string | null }

export async function pruebas(compromisoId: number) {
  return q<Prueba>(
    `select t.id, t.orden, t.titulo, t.esperado, u.resultado, u.comentario, u.quien, u.creado as cuando
       from pruebas t
       left join lateral (
         select x.resultado, x.comentario, x.creado, p.nombre as quien from resultados x
           join personas p on p.id = x.persona_id where x.prueba_id = t.id order by x.creado desc limit 1) u on true
      where t.compromiso_id = $1 order by t.orden`, [compromisoId])
}

export type PersonaFila = { id: number; nombre: string; organizacion: string; area: string; cargo: string; equipo: boolean; referente: boolean; telefono: string; email: string; ultima_visita: string | null; tiene_pin: boolean }

export async function personas() {
  return q<PersonaFila>(
    `select id, nombre, organizacion, area, cargo, equipo, referente, telefono, email, ultima_visita, pin_hash is not null as tiene_pin
       from personas where activo
      order by case organizacion when 'ECOM' then 0 when 'DA' then 2 else 1 end, nombre`)
}

/* ---------- Derivados ---------- */

export function hoy(): string {
  // Fecha de Argentina (UTC-3), en formato AAAA-MM-DD
  return new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 10)
}

export const abierto = (c: Pick<Compromiso, 'estado'>) => ABIERTOS.includes(c.estado)
export const vencido = (c: Pick<Compromiso, 'estado' | 'vence'>) => abierto(c) && !!c.vence && c.vence < hoy()

export function diasHasta(fecha: string): number {
  return Math.round((Date.parse(fecha) - Date.parse(hoy())) / 86400_000)
}

export function lado(c: Pick<Compromiso, 'tipo' | 'responsable_org'>): 'DA' | 'ECOM' {
  if (c.responsable_org) return c.responsable_org === 'DA' ? 'DA' : 'ECOM'
  return c.tipo === 'entrega' ? 'DA' : 'ECOM'
}

export const etiquetaEtapa = (v: string) => ETAPAS.find((e) => e.v === v)?.l ?? v
export const etiquetaEstado = (v: string) => ESTADOS.find((e) => e.v === v)?.l ?? v

export type Entrega = Evento & { persona_org: string | null; codigo: string; titulo: string; c_tipo: string; c_estado: string; responsable_org: string | null }

/** Entregas (de los dos lados) y todo comentario que trajo archivos, lo último primero. */
export async function entregas(limite = 300) {
  const evs = await q<Entrega>(
    `select e.id, e.tipo, e.texto, e.datos, e.creado, p.nombre as persona, p.organizacion as persona_org,
            c.codigo, c.titulo, c.tipo as c_tipo, c.estado as c_estado, r.organizacion as responsable_org
       from eventos e
       join compromisos c on c.id = e.compromiso_id
       left join personas p on p.id = e.persona_id
       left join personas r on r.id = c.responsable_id
      where e.tipo = 'entrega' or exists (select 1 from archivos a where a.evento_id = e.id)
      order by e.creado desc, e.id desc limit $1`, [limite])
  if (!evs.length) return evs
  const adj = await q<Adjunto>(
    `select a.id, a.evento_id, a.nombre, a.tipo, a.tamano, a.creado, p.nombre as persona
       from archivos a left join personas p on p.id = a.persona_id
      where a.evento_id = any($1::int[]) order by a.id`, [evs.map((e) => e.id)])
  for (const e of evs) e.archivos = adj.filter((a) => a.evento_id === e.id)
  return evs
}

/** Quién entregó: la organización de quien lo subió; si no quedó la persona, el lado del compromiso. */
export function quienEntrego(e: Entrega): 'DA' | 'ECOM' {
  if (e.persona_org) return e.persona_org === 'DA' ? 'DA' : 'ECOM'
  return lado({ tipo: e.c_tipo, responsable_org: e.responsable_org })
}
