import { NextRequest, NextResponse } from 'next/server'
import { tokenValido } from '@/lib/feed'
import { compromisos, abierto, lado } from '@/lib/datos'

/**
 * Calendario (iCalendar) con la fecha de cada compromiso abierto. Se suscribe
 * desde Google Calendar u Outlook con el enlace; un asistente que lee el
 * calendario (Duet) ve las fechas sin conectarse a esta app.
 */
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')

export async function GET(req: NextRequest) {
  if (!tokenValido(req.nextUrl.searchParams.get('token'))) return new NextResponse('Token inválido', { status: 401 })
  const soloLado = req.nextUrl.searchParams.get('lado')
  const xs = (await compromisos()).filter((c) => abierto(c) && c.vence && (!soloLado || lado(c) === soloLado))
  const ahora = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z'
  const url = req.nextUrl.origin
  const eventos = xs.map((c) => {
    const d = c.vence!.replace(/-/g, '')
    const fin = new Date(Date.parse(c.vence!) + 86400_000).toISOString().slice(0, 10).replace(/-/g, '')
    return [
      'BEGIN:VEVENT',
      `UID:${c.codigo}@ecom-seguimiento`,
      `DTSTAMP:${ahora}`,
      `DTSTART;VALUE=DATE:${d}`,
      `DTEND;VALUE=DATE:${fin}`,
      `SUMMARY:${esc(`[${lado(c)}] ${c.titulo} — ${c.responsable ?? 'sin responsable'}`)}`,
      `DESCRIPTION:${esc([c.esperado && `Qué se espera: ${c.esperado}`, c.bloquea && `Si no llega: ${c.bloquea}`, `${url}/compromisos/${c.codigo}`].filter(Boolean).join('\n'))}`,
      `URL:${url}/compromisos/${c.codigo}`,
      'END:VEVENT',
    ].join('\r\n')
  })
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ECOM Seguimiento//ES', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:ECOM · Digital Amenities', ...eventos, 'END:VCALENDAR'].join('\r\n')
  return new NextResponse(ics, { headers: { 'content-type': 'text/calendar; charset=utf-8' } })
}
