/** Datos iniciales: se cargan solo la primera vez, con la base vacía. */
import fs from 'node:fs'
import path from 'node:path'

type Base = { query: (sql: string, params?: unknown[]) => Promise<Record<string, any>[]> }

export const norm = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()

type Persona = { nombre: string; organizacion: string; area: string; cargo: string; equipo?: boolean; referente?: boolean }
type C = {
  titulo: string
  resp?: string
  pide?: string
  vence?: string
  etapa?: 'relevar' | 'corto' | 'mediano' | 'largo'
  tipo?: 'pedido' | 'entrega'
  estado?: string
  esperado?: string
  bloquea?: string
  detalle?: string
  historia?: { tipo: string; texto: string; fecha: string; quien?: string }[]
  pruebas?: { titulo: string; esperado: string }[]
}
export type Semilla = { personas: Persona[]; compromisos: C[]; creador?: string }

/**
 * Los datos reales del proyecto viven en datos/semilla.json, que NO se sube al
 * repositorio (son datos del cliente). Sin ese archivo se carga un ejemplo ficticio.
 */
function leerSemilla(): Semilla {
  const real = path.join(process.cwd(), 'datos', 'semilla.json')
  const ejemplo = path.join(process.cwd(), 'datos', 'semilla.ejemplo.json')
  return JSON.parse(fs.readFileSync(fs.existsSync(real) ? real : ejemplo, 'utf8'))
}

export async function sembrar(base: Base) {
  const { personas, compromisos, creador: creadorNombre } = leerSemilla()
  const ids = new Map<string, number>()
  for (const { nombre, organizacion: org, area, cargo, ...extra } of personas) {
    const [r] = await base.query(
      `insert into personas (nombre, nombre_norm, organizacion, area, cargo, equipo, referente, creado)
       values ($1,$2,$3,$4,$5,$6,$7,'2026-12-22T09:00:00-03:00') returning id`,
      [nombre, norm(nombre), org, area, cargo, !!extra?.equipo, !!extra?.referente],
    )
    ids.set(nombre, r.id)
  }
  const id = (n?: string) => (n ? ids.get(n) ?? null : null)
  let i = 0
  const creador = creadorNombre ?? personas.find((p) => p.equipo)?.nombre
  for (const c of compromisos) {
    i++
    const codigo = 'C-' + String(i).padStart(3, '0')
    const dia = c.historia?.[0]?.fecha ?? '2026-12-23'
    const creado = dia + 'T10:00:00-03:00'
    const referente = personas.find((p) => p.referente)?.nombre
    const pide = c.pide ?? (c.tipo === 'entrega' ? referente : creador)
    const [r] = await base.query(
      `insert into compromisos (codigo, titulo, detalle, esperado, bloquea, etapa, tipo, responsable_id, pedido_por_id, vence, estado, creado_por_id, creado, actualizado)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$13) returning id`,
      [codigo, c.titulo, c.detalle ?? '', c.esperado ?? '', c.bloquea ?? '', c.etapa ?? 'relevar', c.tipo ?? 'pedido',
        id(c.resp), id(pide), c.vence ?? null, c.estado ?? 'pendiente', id(creador), creado],
    )
    const historia = c.historia ?? [{ tipo: 'creado', texto: 'Surgió del relevamiento.', fecha: dia }]
    for (const { tipo, texto, fecha, quien } of historia) {
      await base.query(
        `insert into eventos (compromiso_id, persona_id, tipo, texto, creado) values ($1,$2,$3,$4,$5)`,
        [r.id, id(quien ?? (tipo === 'entrega' ? c.resp : creador)), tipo, texto, fecha + 'T10:00:00-03:00'],
      )
    }
    let o = 0
    for (const { titulo, esperado } of c.pruebas ?? []) {
      await base.query(`insert into pruebas (compromiso_id, orden, titulo, esperado) values ($1,$2,$3,$4)`, [r.id, ++o, titulo, esperado])
    }
  }
}
