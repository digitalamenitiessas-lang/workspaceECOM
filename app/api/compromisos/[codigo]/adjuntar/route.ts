import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { q, q1 } from '@/lib/db'
import { personaActual } from '@/lib/sesion'
import { borrar, guardar, revisar } from '@/lib/archivos'

// Comentario o entrega con archivos adjuntos. Va por acá y no por una acción de
// servidor porque los archivos superan el límite de tamaño de esas acciones.
export async function POST(req: Request, { params }: { params: Promise<{ codigo: string }> }) {
  const yo = await personaActual()
  if (!yo) return NextResponse.json({ error: 'Tu sesión venció. Volvé a entrar.' }, { status: 401 })
  const { codigo } = await params
  const c = await q1<{ id: number; estado: string; responsable_id: number | null; pedido_por_id: number | null }>(
    'select id, estado, responsable_id, pedido_por_id from compromisos where codigo = $1', [codigo])
  if (!c) return NextResponse.json({ error: 'No existe ese compromiso.' }, { status: 404 })

  let form: FormData
  try { form = await req.formData() } catch { return NextResponse.json({ error: 'No pude leer los archivos. Probá de nuevo.' }, { status: 400 }) }
  const modo = form.get('modo') === 'entrega' ? 'entrega' : 'comentario'
  const texto = String(form.get('texto') ?? '').trim().slice(0, 5000)
  const enlace = String(form.get('enlace') ?? '').trim().slice(0, 1000)
  const archivos = form.getAll('archivos').filter((a): a is File => a instanceof File && a.size > 0)

  if (modo === 'comentario' && !texto && !archivos.length) return NextResponse.json({ error: 'Escribí algo o adjuntá un archivo.' }, { status: 400 })
  if (modo === 'entrega') {
    if (!texto) return NextResponse.json({ error: 'Contá qué se entregó.' }, { status: 400 })
    const puede = yo.equipo || yo.referente || c.responsable_id === yo.id || c.pedido_por_id === yo.id
    if (!puede) return NextResponse.json({ error: 'Lo puede marcar el responsable, quien lo pidió o el equipo.' }, { status: 403 })
    if (!['pendiente', 'en_curso', 'bloqueado'].includes(c.estado)) return NextResponse.json({ error: 'Ya figura entregado.' }, { status: 400 })
  }
  if (enlace && !/^https?:\/\//i.test(enlace)) return NextResponse.json({ error: 'El enlace tiene que empezar con https://' }, { status: 400 })
  const problema = revisar(archivos)
  if (problema) return NextResponse.json({ error: problema }, { status: 400 })

  // Un comentario que es solo archivos igual deja una línea legible en el historial y en las novedades
  const textoFinal = texto || `Subió ${archivos.length === 1 ? 'un archivo' : `${archivos.length} archivos`}: ${archivos.map((x) => x.name).join(', ')}.`.slice(0, 5000)
  const guardados: Awaited<ReturnType<typeof guardar>>[] = []
  try {
    for (const a of archivos) guardados.push(await guardar(a))
    if (modo === 'entrega') await q('update compromisos set estado = $1 where id = $2', ['entregado', c.id])
    const datos = modo === 'entrega' ? { de: c.estado, a: 'entregado', enlace: enlace || undefined } : { enlace: enlace || undefined }
    const ev = await q1<{ id: number }>(
      'insert into eventos (compromiso_id, persona_id, tipo, texto, datos) values ($1,$2,$3,$4,$5) returning id',
      [c.id, yo.id, modo, textoFinal, JSON.stringify(datos)])
    for (const g of guardados)
      await q('insert into archivos (compromiso_id, evento_id, persona_id, nombre, tipo, tamano, clave) values ($1,$2,$3,$4,$5,$6,$7)',
        [c.id, ev!.id, yo.id, g.nombre, g.tipo, g.tamano, g.clave])
    await q('update compromisos set actualizado = now() where id = $1', [c.id])
  } catch (e) {
    for (const g of guardados) await borrar(g.clave).catch(() => {})
    console.error('adjuntar', codigo, e)
    return NextResponse.json({ error: 'No se pudo guardar. Probá de nuevo.' }, { status: 500 })
  }
  revalidatePath('/', 'layout')
  revalidatePath(`/compromisos/${codigo}`)
  return NextResponse.json({ ok: true })
}
