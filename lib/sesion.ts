import 'server-only'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { q1 } from './db'

/**
 * Sesión: una cookie firmada con el id de la persona. Se entra con el nombre;
 * el equipo de Digital Amenities además con un PIN que elige la primera vez.
 * Dura 30 días: la idea es no tener que coordinar accesos.
 */
const COOKIE = 'ecom-sesion'
const DIAS = 30

function secreto(): string {
  if (process.env.SESION_SECRETO) return process.env.SESION_SECRETO
  const f = path.join(process.cwd(), '.local', 'secreto')
  if (!fs.existsSync(f)) {
    fs.mkdirSync(path.dirname(f), { recursive: true })
    fs.writeFileSync(f, crypto.randomBytes(32).toString('hex'))
  }
  return fs.readFileSync(f, 'utf8').trim()
}

const firmar = (v: string) => crypto.createHmac('sha256', secreto()).update(v).digest('base64url')

export async function iniciarSesion(personaId: number) {
  const vence = Date.now() + DIAS * 86400_000
  const valor = `${personaId}.${vence}`
  ;(await cookies()).set(COOKIE, `${valor}.${firmar(valor)}`, {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: DIAS * 86400,
  })
}

export async function cerrarSesion() {
  ;(await cookies()).delete(COOKIE)
}

export type Persona = {
  id: number; nombre: string; organizacion: string; area: string; cargo: string
  equipo: boolean; referente: boolean; telefono: string; email: string; ultima_visita: string | null
}

export async function personaActual(): Promise<Persona | null> {
  const c = (await cookies()).get(COOKIE)?.value
  if (!c) return null
  const [id, vence, firma] = c.split('.')
  const valor = `${id}.${vence}`
  const esperada = firmar(valor)
  if (!firma || firma.length !== esperada.length || !crypto.timingSafeEqual(Buffer.from(firma), Buffer.from(esperada))) return null
  if (Number(vence) < Date.now()) return null
  const p = await q1<Persona>(
    `select id, nombre, organizacion, area, cargo, equipo, referente, telefono, email, ultima_visita
       from personas where id = $1 and activo`, [Number(id)])
  return p ?? null
}

export async function requierePersona(): Promise<Persona> {
  const p = await personaActual()
  if (!p) redirect('/ingreso')
  return p
}

export async function requiereEquipo(): Promise<Persona> {
  const p = await requierePersona()
  if (!p.equipo) redirect('/')
  return p
}

export function hashPin(pin: string): string {
  const sal = crypto.randomBytes(16)
  const h = crypto.scryptSync(pin, sal, 32)
  return `${sal.toString('hex')}:${h.toString('hex')}`
}

export function pinCorrecto(pin: string, guardado: string): boolean {
  const [sal, h] = guardado.split(':')
  const calc = crypto.scryptSync(pin, Buffer.from(sal, 'hex'), 32)
  return crypto.timingSafeEqual(calc, Buffer.from(h, 'hex'))
}
