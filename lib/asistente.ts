import 'server-only'
import { q } from './db'
import { compromisos, personas, hoy, abierto, vencido, diasHasta, lado, etiquetaEstado, etiquetaEtapa } from './datos'
import { fecha, fechaHora } from './textos'
import type { Persona } from './sesion'

/**
 * El asistente lee los datos del espacio y responde con eso. Solo lee: para
 * cambiar algo, indica qué botón tocar. Usa OpenRouter.
 */

export const MODELO_POR_DEFECTO = 'anthropic/claude-sonnet-5.6'

/** Arma una foto de todo el espacio en texto, para pasársela al modelo. */
export async function contexto(yo: Persona): Promise<string> {
  const [todos, gente, ultimos] = await Promise.all([
    compromisos(),
    personas(),
    q<{ creado: string; tipo: string; texto: string; persona: string | null; codigo: string; adjuntos: string | null }>(
      `select e.creado, e.tipo, e.texto, p.nombre as persona, c.codigo,
              (select string_agg(a.nombre, ', ') from archivos a where a.evento_id = e.id) as adjuntos
         from eventos e join compromisos c on c.id = e.compromiso_id left join personas p on p.id = e.persona_id
        order by e.creado desc, e.id desc limit 80`),
  ])
  const hoyDia = hoy()

  const linea = (c: (typeof todos)[number]) => {
    const partes = [
      `${c.codigo} · ${c.titulo}`,
      `lado: ${lado(c)} (${c.tipo === 'entrega' ? 'entrega de Digital Amenities' : 'pedido a ECOM'})`,
      `responsable: ${c.responsable ?? 'SIN RESPONSABLE'}`,
      `lo pidió: ${c.pedido_por ?? '—'}`,
      `estado: ${etiquetaEstado(c.estado)}`,
      `etapa: ${etiquetaEtapa(c.etapa)}`,
      c.vence ? `vence: ${fecha(c.vence)}${vencido(c) ? ` (VENCIDO hace ${-diasHasta(c.vence)} días)` : abierto(c) ? ` (faltan ${diasHasta(c.vence)} días)` : ''}` : 'vence: sin fecha',
      c.esperado && `qué se espera: ${c.esperado}`,
      c.bloquea && `si no llega: ${c.bloquea}`,
      c.detalle && `detalle: ${c.detalle}`,
      c.recordatorios ? `recordado ${c.recordatorios} veces, la última ${fechaHora(c.ultimo_recordatorio)}` : null,
      c.pruebas ? `validación: ${c.pruebas_ok} de ${c.pruebas} pruebas ok, ${c.pruebas_falla} con falla` : null,
    ]
    return '- ' + partes.filter(Boolean).join(' | ')
  }

  const abiertos = todos.filter(abierto)
  return [
    `Hoy es ${fecha(hoyDia)} (${hoyDia}).`,
    `Quien pregunta: ${yo.nombre} — ${yo.equipo ? 'equipo de Digital Amenities' : `${yo.organizacion}, ${yo.cargo || yo.area}`}${yo.referente ? ' (referente de ECOM)' : ''}.`,
    '',
    `## Totales`,
    `Abiertos: ${abiertos.length} (de ECOM: ${abiertos.filter((c) => lado(c) === 'ECOM').length}, de Digital Amenities: ${abiertos.filter((c) => lado(c) === 'DA').length}). Vencidos: ${abiertos.filter(vencido).length}. Sin responsable: ${abiertos.filter((c) => !c.responsable_id).length}.`,
    '',
    `## Personas`,
    ...gente.map((p) => `- ${p.nombre} — ${p.organizacion === 'DA' ? 'Digital Amenities' : p.organizacion}, ${p.cargo || p.area}${p.referente ? ' (referente)' : ''}${p.telefono ? ' · tiene teléfono cargado' : ''}${p.email ? ' · tiene mail cargado' : ''}`),
    '',
    `## Compromisos (pedidos y entregas)`,
    ...todos.map(linea),
    '',
    `## Últimos movimientos (del más nuevo al más viejo)`,
    ...ultimos.map((e) => `- ${fechaHora(e.creado)} · ${e.codigo} · ${e.tipo} · ${e.persona ?? '—'}: ${e.texto}${e.adjuntos ? ` (adjuntó: ${e.adjuntos})` : ''}`),
  ].join('\n')
}

export function instrucciones(datos: string): string {
  return `Sos el asistente del espacio de trabajo compartido entre ECOM (empresa de tecnología del Gobierno del Chaco) y Digital Amenities (estudio de software que trabaja con ECOM en el control de los descuentos de mutuales: SUME → PON → Banco del Chaco → SUME).

Tu trabajo: ayudar a cada persona a saber qué tiene que hacer, qué espera de otros, qué está trabado y cómo destrabarlo.

Reglas:
- Respondé SOLO con los datos de abajo. Si algo no está, decilo y sugerí quién podría saberlo. No inventes fechas, nombres ni montos.
- Español rioplatense, de vos, corto y concreto. Sin saludos largos ni relleno.
- Cuando nombres un compromiso, enlazalo así: [C-003](/compromisos/C-003).
- Usá listas con guiones cuando haya varias cosas. Negrita con **así** para lo importante.
- No podés cambiar nada. Si piden cambiar algo, explicá qué tocar en la pantalla del compromiso: «Recordar» (arma el mensaje para WhatsApp o mail y lo registra), «Marcar entregado», «Conformidad», «Cambiar fecha», «Reasignar», «Escalar» (después de dos recordatorios o si venció).
- Si te piden un recordatorio o un mensaje, redactalo listo para copiar, amable y concreto: qué se necesita, para cuándo y qué se frena si no llega.
- «Lo que tengo pendiente» de alguien = compromisos abiertos donde es responsable, más lo entregado que espera su conformidad (lo pidió y está en estado Entregado).
- No hables de sueldos, de personas que se van ni de temas internos de ninguna de las dos organizaciones; esto es un espacio compartido.

# Datos del espacio
${datos}`
}
