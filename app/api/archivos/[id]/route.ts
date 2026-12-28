import { q1 } from '@/lib/db'
import { personaActual } from '@/lib/sesion'
import { leer, seMuestra } from '@/lib/archivos'

// Descarga de un adjunto: solo con sesión iniciada.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const yo = await personaActual()
  if (!yo) return new Response('Entrá al espacio para ver este archivo.', { status: 401 })
  const { id } = await params
  const a = await q1<{ nombre: string; tipo: string; clave: string }>('select nombre, tipo, clave from archivos where id = $1', [Number(id) || 0])
  if (!a) return new Response('No existe ese archivo.', { status: 404 })
  let cuerpo: Buffer
  try { cuerpo = await leer(a.clave) } catch { return new Response('El archivo no está en el servidor.', { status: 410 }) }
  const enPantalla = seMuestra(a.tipo)
  const nombreAscii = a.nombre.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_')
  return new Response(new Uint8Array(cuerpo), {
    headers: {
      'Content-Type': enPantalla ? a.tipo : 'application/octet-stream',
      'Content-Length': String(cuerpo.length),
      'Content-Disposition': `${enPantalla ? 'inline' : 'attachment'}; filename="${nombreAscii}"; filename*=UTF-8''${encodeURIComponent(a.nombre)}`,
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': 'sandbox',
      'Cache-Control': 'private, max-age=0, no-store',
    },
  })
}
