'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { q, q1 } from './db'
import { ESTADOS, ETAPAS } from './datos'
import { norm } from '@/db/semilla'
import { cerrarSesion, hashPin, iniciarSesion, personaActual, pinCorrecto, requiereEquipo, requierePersona } from './sesion'

const comoCanal = (c: string) => (c === 'copiado' ? '(se copió el texto para mandarlo)' : `por ${c}`)

type Resultado = { ok: true; codigo?: string } | { ok: false; error: string }

/* ---------------- Ingreso ---------------- */

export async function ingresar(personaId: number, pin?: string): Promise<Resultado & { pedirPin?: 'nuevo' | 'existente' }> {
  const p = await q1<{ id: number; equipo: boolean; pin_hash: string | null }>(
    'select id, equipo, pin_hash from personas where id = $1 and activo', [personaId])
  if (!p) return { ok: false, error: 'No encontramos a esa persona.' }
  if (p.equipo) {
    if (!pin) return { ok: false, error: '', pedirPin: p.pin_hash ? 'existente' : 'nuevo' }
    if (!/^\d{4,8}$/.test(pin)) return { ok: false, error: 'El PIN tiene que tener de 4 a 8 números.', pedirPin: p.pin_hash ? 'existente' : 'nuevo' }
    if (p.pin_hash) {
      if (!pinCorrecto(pin, p.pin_hash)) return { ok: false, error: 'PIN incorrecto.', pedirPin: 'existente' }
    } else {
      await q('update personas set pin_hash = $1 where id = $2', [hashPin(pin), p.id])
    }
  }
  await iniciarSesion(p.id)
  return { ok: true }
}

export async function soyNuevo(nombre: string, organizacion: string, area: string): Promise<Resultado & { parecido?: { id: number; nombre: string } }> {
  const limpio = nombre.replace(/\s+/g, ' ').trim()
  if (limpio.length < 3 || !limpio.includes(' ')) return { ok: false, error: 'Escribí tu nombre y apellido.' }
  const n = norm(limpio)
  const existe = await q1<{ id: number; nombre: string }>('select id, nombre from personas where nombre_norm = $1', [n])
  if (existe) return { ok: false, error: '', parecido: existe }
  const org = ['ECOM', 'Banco', 'Otra'].includes(organizacion) ? organizacion : 'ECOM'
  const [r] = await q<{ id: number }>(
    'insert into personas (nombre, nombre_norm, organizacion, area) values ($1,$2,$3,$4) returning id',
    [limpio, n, org, area.trim()])
  await iniciarSesion(r.id)
  return { ok: true }
}

export async function salir() {
  await cerrarSesion()
  redirect('/ingreso')
}

export async function marcarVisita() {
  const p = await personaActual()
  if (p) await q('update personas set ultima_visita = now() where id = $1', [p.id])
}

/* ---------------- Compromisos ---------------- */

async function evento(compromisoId: number, personaId: number, tipo: string, texto = '', datos: object = {}) {
  await q('insert into eventos (compromiso_id, persona_id, tipo, texto, datos) values ($1,$2,$3,$4,$5)',
    [compromisoId, personaId, tipo, texto, JSON.stringify(datos)])
  await q('update compromisos set actualizado = now() where id = $1', [compromisoId])
}

async function cargar(codigo: string) {
  const c = await q1<{ id: number; codigo: string; estado: string; responsable_id: number | null; pedido_por_id: number | null }>(
    'select id, codigo, estado, responsable_id, pedido_por_id from compromisos where codigo = $1', [codigo])
  if (!c) throw new Error('No existe ese compromiso.')
  return c
}

function refrescar(codigo?: string) {
  revalidatePath('/', 'layout')
  if (codigo) revalidatePath(`/compromisos/${codigo}`)
}

export async function crearCompromiso(form: FormData): Promise<Resultado> {
  const yo = await requierePersona()
  const titulo = String(form.get('titulo') ?? '').trim()
  if (titulo.length < 5) return { ok: false, error: 'Poné un título que diga qué se necesita.' }
  const resp = Number(form.get('responsable_id')) || null
  const vence = String(form.get('vence') ?? '') || null
  const etapa = String(form.get('etapa') ?? 'relevar')
  const tipo = form.get('tipo') === 'entrega' ? 'entrega' : 'pedido'
  const [{ n }] = await q<{ n: number }>('select coalesce(max(substring(codigo from 3)::int), 0) + 1 as n from compromisos')
  const codigo = 'C-' + String(n).padStart(3, '0')
  const [r] = await q<{ id: number }>(
    `insert into compromisos (codigo, titulo, detalle, esperado, bloquea, etapa, tipo, responsable_id, pedido_por_id, vence, creado_por_id)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) returning id`,
    [codigo, titulo, String(form.get('detalle') ?? '').trim(), String(form.get('esperado') ?? '').trim(),
      String(form.get('bloquea') ?? '').trim(), ETAPAS.some((e) => e.v === etapa) ? etapa : 'relevar', tipo,
      resp, yo.id, vence, yo.id])
  await evento(r.id, yo.id, 'creado', 'Compromiso creado.')
  refrescar()
  return { ok: true, codigo }
}

export async function comentar(codigo: string, texto: string): Promise<Resultado> {
  const yo = await requierePersona()
  const t = texto.trim()
  if (!t) return { ok: false, error: 'Escribí algo.' }
  const c = await cargar(codigo)
  await evento(c.id, yo.id, 'comentario', t)
  refrescar(codigo)
  return { ok: true }
}

export async function cambiarEstado(codigo: string, estado: string, nota: string, enlace = ''): Promise<Resultado> {
  const yo = await requierePersona()
  const c = await cargar(codigo)
  if (!ESTADOS.some((e) => e.v === estado)) return { ok: false, error: 'Estado inválido.' }
  const esResp = c.responsable_id === yo.id, esPide = c.pedido_por_id === yo.id
  if (estado === 'aceptado' && !(esPide || yo.equipo || yo.referente))
    return { ok: false, error: 'Lo acepta quien lo pidió.' }
  if (!(esResp || esPide || yo.equipo || yo.referente))
    return { ok: false, error: 'Lo puede cambiar el responsable, quien lo pidió o el equipo.' }
  const anterior = c.estado
  await q('update compromisos set estado = $1 where id = $2', [estado, c.id])
  const tipo = estado === 'entregado' ? 'entrega' : estado === 'aceptado' ? 'aceptado'
    : (anterior === 'entregado' || anterior === 'aceptado') && ['pendiente', 'en_curso'].includes(estado) ? 'reabierto' : 'estado'
  await evento(c.id, yo.id, tipo, nota.trim(), { de: anterior, a: estado, enlace: enlace.trim() || undefined })
  refrescar(codigo)
  return { ok: true }
}

export async function registrarRecordatorio(codigo: string, canal: string): Promise<Resultado> {
  const yo = await requierePersona()
  const c = await cargar(codigo)
  const r = c.responsable_id ? await q1<{ nombre: string }>('select nombre from personas where id = $1', [c.responsable_id]) : null
  await evento(c.id, yo.id, 'recordatorio', `Recordatorio a ${r?.nombre ?? 'quien corresponda'} ${comoCanal(canal)}.`, { canal })
  refrescar(codigo)
  return { ok: true }
}

export async function registrarEscalamiento(codigo: string, canal: string): Promise<Resultado> {
  const yo = await requierePersona()
  const c = await cargar(codigo)
  const ref = await q1<{ nombre: string }>('select nombre from personas where referente and activo order by id limit 1')
  await evento(c.id, yo.id, 'escalado', `Escalado a ${ref?.nombre ?? 'la Dirección'} ${comoCanal(canal)}.`, { canal })
  refrescar(codigo)
  return { ok: true }
}

export async function reasignar(codigo: string, personaId: number | null, motivo: string): Promise<Resultado> {
  const yo = await requierePersona()
  const c = await cargar(codigo)
  if (!(yo.equipo || yo.referente || c.pedido_por_id === yo.id || c.responsable_id === yo.id))
    return { ok: false, error: 'Lo reasigna el responsable, quien lo pidió o el equipo.' }
  const p = personaId ? await q1<{ nombre: string }>('select nombre from personas where id = $1', [personaId]) : null
  await q('update compromisos set responsable_id = $1 where id = $2', [personaId, c.id])
  await evento(c.id, yo.id, 'reasignado', `${p ? `Ahora está a cargo de ${p.nombre}.` : 'Quedó sin responsable.'}${motivo.trim() ? ' ' + motivo.trim() : ''}`)
  refrescar(codigo)
  return { ok: true }
}

export async function cambiarFecha(codigo: string, vence: string | null, motivo: string): Promise<Resultado> {
  const yo = await requierePersona()
  const c = await cargar(codigo)
  if (!(yo.equipo || yo.referente || c.pedido_por_id === yo.id || c.responsable_id === yo.id))
    return { ok: false, error: 'La cambia el responsable, quien lo pidió o el equipo.' }
  if (c.responsable_id === yo.id && !yo.equipo && !motivo.trim()) return { ok: false, error: 'Contá por qué cambia la fecha.' }
  const [ant] = await q<{ vence: string | null }>(`select to_char(vence, 'DD/MM/YY') as vence from compromisos where id = $1`, [c.id])
  await q('update compromisos set vence = $1 where id = $2', [vence || null, c.id])
  const nueva = vence ? vence.split('-').reverse().join('/') : 'sin fecha'
  await evento(c.id, yo.id, 'fecha', `Fecha: ${ant?.vence ?? 'sin fecha'} → ${nueva}.${motivo.trim() ? ' ' + motivo.trim() : ''}`)
  refrescar(codigo)
  return { ok: true }
}

export async function editarCompromiso(codigo: string, form: FormData): Promise<Resultado> {
  const yo = await requierePersona()
  const c = await cargar(codigo)
  if (!(yo.equipo || c.pedido_por_id === yo.id)) return { ok: false, error: 'Lo edita quien lo pidió o el equipo.' }
  const etapa = String(form.get('etapa') ?? 'relevar')
  await q(`update compromisos set titulo = $1, esperado = $2, bloquea = $3, detalle = $4, etapa = $5 where id = $6`, [
    String(form.get('titulo') ?? '').trim(), String(form.get('esperado') ?? '').trim(), String(form.get('bloquea') ?? '').trim(),
    String(form.get('detalle') ?? '').trim(), ETAPAS.some((e) => e.v === etapa) ? etapa : 'relevar', c.id])
  await evento(c.id, yo.id, 'estado', 'Editó la descripción.')
  refrescar(codigo)
  return { ok: true }
}

export async function marcarPrueba(pruebaId: number, resultado: string, comentario: string): Promise<Resultado> {
  const yo = await requierePersona()
  if (!['ok', 'falla', 'observacion'].includes(resultado)) return { ok: false, error: 'Resultado inválido.' }
  if (resultado !== 'ok' && !comentario.trim()) return { ok: false, error: 'Contá qué pasó.' }
  const t = await q1<{ compromiso_id: number; titulo: string; codigo: string }>(
    'select t.compromiso_id, t.titulo, c.codigo from pruebas t join compromisos c on c.id = t.compromiso_id where t.id = $1', [pruebaId])
  if (!t) return { ok: false, error: 'No existe esa prueba.' }
  await q('insert into resultados (prueba_id, persona_id, resultado, comentario) values ($1,$2,$3,$4)', [pruebaId, yo.id, resultado, comentario.trim()])
  const palabra = resultado === 'ok' ? 'funciona' : resultado === 'falla' ? 'falla' : 'tiene una observación'
  await evento(t.compromiso_id, yo.id, 'prueba', `«${t.titulo}»: ${palabra}.${comentario.trim() ? ' ' + comentario.trim() : ''}`, { resultado })
  refrescar(t.codigo)
  return { ok: true }
}

export async function agregarPrueba(codigo: string, titulo: string, esperado: string): Promise<Resultado> {
  await requiereEquipo()
  const c = await cargar(codigo)
  if (titulo.trim().length < 4) return { ok: false, error: 'Poné qué se prueba.' }
  await q(`insert into pruebas (compromiso_id, orden, titulo, esperado)
           values ($1, (select coalesce(max(orden),0)+1 from pruebas where compromiso_id = $1), $2, $3)`, [c.id, titulo.trim(), esperado.trim()])
  refrescar(codigo)
  return { ok: true }
}

/* ---------------- Personas ---------------- */

export async function editarPersona(id: number, form: FormData): Promise<Resultado> {
  const yo = await requierePersona()
  if (!yo.equipo && yo.id !== id) return { ok: false, error: 'Solo podés editar tus datos.' }
  await q('update personas set area = $1, cargo = $2, telefono = $3, email = $4 where id = $5', [
    String(form.get('area') ?? '').trim(), String(form.get('cargo') ?? '').trim(),
    String(form.get('telefono') ?? '').trim(), String(form.get('email') ?? '').trim().toLowerCase(), id])
  if (yo.equipo) {
    await q('update personas set referente = $1 where id = $2', [form.get('referente') === 'on', id])
  }
  refrescar()
  return { ok: true }
}

export async function agregarPersona(form: FormData): Promise<Resultado> {
  await requiereEquipo()
  const nombre = String(form.get('nombre') ?? '').replace(/\s+/g, ' ').trim()
  if (nombre.length < 3) return { ok: false, error: 'Falta el nombre.' }
  const org = String(form.get('organizacion') ?? 'ECOM')
  try {
    await q(`insert into personas (nombre, nombre_norm, organizacion, area, cargo, telefono, email, equipo)
             values ($1,$2,$3,$4,$5,$6,$7,$8)`, [nombre, norm(nombre), org, String(form.get('area') ?? ''), String(form.get('cargo') ?? ''),
      String(form.get('telefono') ?? ''), String(form.get('email') ?? '').toLowerCase(), org === 'DA'])
  } catch {
    return { ok: false, error: 'Ya hay alguien con ese nombre.' }
  }
  refrescar()
  return { ok: true }
}

export async function olvidarPin(id: number): Promise<Resultado> {
  await requiereEquipo()
  await q('update personas set pin_hash = null where id = $1', [id])
  refrescar()
  return { ok: true }
}
