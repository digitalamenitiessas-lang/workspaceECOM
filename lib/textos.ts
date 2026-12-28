/** Formatos y textos armados. Sirve en el servidor y en el navegador. */

const TZ = 'America/Argentina/Buenos_Aires'

export function fecha(f: string | null | undefined): string {
  if (!f) return 'sin fecha'
  const [a, m, d] = f.slice(0, 10).split('-')
  return `${d}/${m}/${a.slice(2)}`
}

export function fechaHora(f: string | Date | null | undefined): string {
  if (!f) return ''
  const d = typeof f === 'string' ? new Date(f) : f
  return d.toLocaleString('es-AR', { timeZone: TZ, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
}

export function hace(f: string | Date): string {
  const s = (Date.now() - new Date(f).getTime()) / 1000
  if (s < 60) return 'recién'
  if (s < 3600) return `hace ${Math.floor(s / 60)} min`
  if (s < 86400) return `hace ${Math.floor(s / 3600)} h`
  const d = Math.floor(s / 86400)
  return d === 1 ? 'ayer' : `hace ${d} días`
}

export const primerNombre = (n: string | null | undefined) => (n ?? '').split(' ')[0]

export function textoRecordatorio(c: { codigo: string; titulo: string; esperado: string; vence: string | null; bloquea: string; recordatorios: number }, responsable: string | null, quien: string, url: string) {
  const vence = c.vence ? ` que quedamos para el ${fecha(c.vence)}` : ''
  const segunda = c.recordatorios > 0 ? 'Te vuelvo a escribir por' : 'Te escribo por'
  return [
    `Hola ${primerNombre(responsable) || ''}, ¿cómo va? ${segunda} «${c.titulo}»${vence}.`,
    c.esperado ? `Lo que necesitamos: ${c.esperado}` : '',
    c.bloquea ? `Sin esto se frena: ${c.bloquea.charAt(0).toLowerCase() + c.bloquea.slice(1)}` : '',
    `Cuando lo tengas, subilo directo acá, con los archivos que haga falta, así queda todo registrado. Si se complica, avisame por ahí mismo: ${url}`,
    `Gracias. ${primerNombre(quien)}`,
  ].filter(Boolean).join('\n\n')
}

export function textoEscalamiento(c: { codigo: string; titulo: string; vence: string | null; bloquea: string; recordatorios: number }, responsable: string | null, referente: string | null, url: string) {
  return [
    `Hola ${primerNombre(referente)}, te escribo por «${c.titulo}» (${c.codigo}).`,
    `${responsable ? `Está a cargo de ${responsable}` : 'Todavía no tiene responsable'}${c.vence ? `, vencía el ${fecha(c.vence)}` : ''} y lo recordamos ${c.recordatorios} ${c.recordatorios === 1 ? 'vez' : 'veces'} sin respuesta.`,
    c.bloquea ? `Lo necesitamos porque frena: ${c.bloquea.charAt(0).toLowerCase() + c.bloquea.slice(1)}` : '',
    `¿Nos ayudás a destrabarlo? El detalle está acá: ${url}`,
  ].filter(Boolean).join('\n\n')
}

export function enlaceWhatsApp(telefono: string, texto: string) {
  const num = telefono.replace(/\D/g, '')
  return `https://wa.me/${num}?text=${encodeURIComponent(texto)}`
}

export function enlaceMail(email: string, asunto: string, texto: string) {
  return `mailto:${email}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(texto)}`
}

export function peso(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`
}
