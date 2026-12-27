import { NextRequest, NextResponse } from 'next/server'
import { tokenValido } from '@/lib/feed'
import { armarResumen, resumenEnTexto } from '@/lib/resumen'
import { lado } from '@/lib/datos'

/**
 * Resumen para asistentes (Claude Duet u otro): qué venció, qué vence, qué se
 * resolvió y quién frena. Solo lectura, con token. `?formato=texto` lo da en texto.
 */
export async function GET(req: NextRequest) {
  if (!tokenValido(req.nextUrl.searchParams.get('token'))) return new NextResponse('Token inválido', { status: 401 })
  const r = await armarResumen(Number(req.nextUrl.searchParams.get('dias')) || 7)
  const url = req.nextUrl.origin
  if (req.nextUrl.searchParams.get('formato') === 'texto') {
    return new NextResponse(resumenEnTexto(r, url), { headers: { 'content-type': 'text/plain; charset=utf-8' } })
  }
  const breve = (c: (typeof r.vencidos)[number]) => ({
    codigo: c.codigo, titulo: c.titulo, responsable: c.responsable, lado: lado(c), vence: c.vence,
    recordatorios: c.recordatorios, ultimo_recordatorio: c.ultimo_recordatorio, bloquea: c.bloquea, enlace: `${url}/compromisos/${c.codigo}`,
  })
  return NextResponse.json({
    espacio: 'ECOM · Digital Amenities',
    proyecto: 'Control de descuentos de mutuales',
    periodo: { desde: r.desde, hasta: r.hasta },
    totales: r.totales,
    resueltos: r.hechos,
    vencidos: r.vencidos.map(breve),
    proximos_7_dias: r.proximos.map(breve),
    sin_responsable: r.sinResponsable.map(breve),
    recordatorios_en_el_periodo: r.recordatorios,
    sugerencia: r.vencidos.length
      ? `Hay ${r.vencidos.length} compromisos vencidos. El más viejo: «${r.vencidos[0].titulo}» (${r.vencidos[0].responsable ?? 'sin responsable'}).`
      : 'No hay nada vencido.',
  })
}
