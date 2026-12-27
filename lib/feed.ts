import 'server-only'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

/**
 * Token de los enlaces para asistentes y calendarios (Duet, Google Calendar).
 * Es de solo lectura: con él se ve el resumen y las fechas, no se puede tocar nada.
 */
export function tokenFeed(): string {
  if (process.env.FEED_TOKEN) return process.env.FEED_TOKEN
  const f = path.join(process.cwd(), '.local', 'feed-token')
  if (!fs.existsSync(f)) {
    fs.mkdirSync(path.dirname(f), { recursive: true })
    fs.writeFileSync(f, crypto.randomBytes(18).toString('base64url'))
  }
  return fs.readFileSync(f, 'utf8').trim()
}

export function tokenValido(t: string | null): boolean {
  const esperado = tokenFeed()
  return !!t && t.length === esperado.length && crypto.timingSafeEqual(Buffer.from(t), Buffer.from(esperado))
}
