import 'server-only'
import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'

// Dónde quedan los archivos. Fuera del repositorio y con respaldo diario en el servidor.
export const CARPETA = process.env.ARCHIVOS_DIR || path.join(process.cwd(), '.local', 'archivos')

export const MAX_BYTES = 25 * 1024 * 1024
export const MAX_ARCHIVOS = 8
export const MAX_TOTAL = 60 * 1024 * 1024
// Lo que se puede ejecutar o abrir como página no se acepta
const PROHIBIDOS = /\.(exe|msi|bat|cmd|com|scr|ps1|vbs|js|mjs|jar|sh|html?|svg|xhtml|php|dll|lnk|hta)$/i
// Lo que el navegador puede mostrar sin riesgo; el resto se descarga
const EN_PANTALLA = new Set(['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'image/gif', 'text/plain'])

export function revisar(archivos: File[]): string | null {
  if (archivos.length > MAX_ARCHIVOS) return `Hasta ${MAX_ARCHIVOS} archivos por vez.`
  if (archivos.reduce((t, a) => t + a.size, 0) > MAX_TOTAL) return 'Entre todos pasan los 60 MB. Subilos en dos tandas.'
  for (const a of archivos) {
    if (!a.size) return `«${a.name}» está vacío.`
    if (a.size > MAX_BYTES) return `«${a.name}» pesa más de 25 MB. Comprimilo o subilo a una carpeta compartida y pegá el enlace.`
    if (PROHIBIDOS.test(a.name)) return `«${a.name}»: ese tipo de archivo no se acepta.`
  }
  return null
}

export async function guardar(a: File): Promise<{ clave: string; nombre: string; tipo: string; tamano: number }> {
  await fs.mkdir(CARPETA, { recursive: true })
  const clave = crypto.randomBytes(16).toString('hex')
  await fs.writeFile(path.join(CARPETA, clave), Buffer.from(await a.arrayBuffer()), { mode: 0o600 })
  const nombre = path.basename(a.name).replace(/[\u0000-\u001f]/g, '').slice(0, 200) || 'archivo'
  return { clave, nombre, tipo: a.type || 'application/octet-stream', tamano: a.size }
}

export async function borrar(clave: string) {
  await fs.rm(path.join(CARPETA, clave), { force: true })
}

export async function leer(clave: string): Promise<Buffer> {
  if (!/^[0-9a-f]{32}$/.test(clave)) throw new Error('clave inválida')
  return fs.readFile(path.join(CARPETA, clave))
}

export const seMuestra = (tipo: string) => EN_PANTALLA.has(tipo)
