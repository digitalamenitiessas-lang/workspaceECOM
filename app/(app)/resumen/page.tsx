import Link from 'next/link'
import { headers } from 'next/headers'
import { requierePersona } from '@/lib/sesion'
import { armarResumen, resumenEnTexto } from '@/lib/resumen'
import { FilaCompromiso, Seccion, Vacio, Numero } from '@/components/ui'
import { fecha } from '@/lib/textos'
import { Copiar, Imprimir } from '@/components/copiar'
import { tokenFeed } from '@/lib/feed'

export default async function Resumen() {
  const yo = await requierePersona()
  const r = await armarResumen(7)
  const h = await headers()
  const url = `${h.get('x-forwarded-proto') ?? 'http'}://${h.get('host')}`
  const texto = resumenEnTexto(r, url)
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-marino">Resumen de la semana</h1>
          <p className="mt-1 text-gris">Del {fecha(r.desde)} al {fecha(r.hasta)}. Para mandar a la Dirección o leer en dos minutos.</p>
          <Link href="/tablero" className="mt-1 inline-block text-sm font-semibold text-marino underline md:hidden">Ver el tablero por etapa</Link>
        </div>
        <div className="no-imprimir flex gap-2">
          <Copiar texto={texto} etiqueta="Copiar para WhatsApp" />
          <Imprimir />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Numero valor={r.hechos.length} texto="Resueltos en la semana" tono="ok" />
        <Numero valor={r.vencidos.length} texto="Vencidos" tono="peligro" />
        <Numero valor={r.proximos.length} texto="Vencen en 7 días" tono="alerta" />
        <Numero valor={`${r.totales.entregadosDa}/${r.totales.entregasDa}`} texto="Entregas de Digital Amenities" />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Seccion titulo="Se resolvió">
          {r.hechos.length ? (
            <ul className="space-y-2 px-1">
              {r.hechos.map((x, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <span className={`chip ${x.lado === 'DA' ? 'bg-marino text-white' : 'bg-linear-to-r from-rojo to-vino text-white'}`}>{x.lado}</span>
                  <span><b>{x.titulo}</b> <span className="text-gris">— {x.tipo === 'aceptado' ? 'aceptado' : 'entregado'} por {x.quien}, {fecha(x.cuando)}</span></span>
                </li>
              ))}
            </ul>
          ) : <Vacio>Nada resuelto esta semana.</Vacio>}
        </Seccion>
        <Seccion titulo="Vencido">{r.vencidos.length ? r.vencidos.map((c) => <FilaCompromiso key={c.id} c={c} />) : <Vacio>Nada vencido.</Vacio>}</Seccion>
        <Seccion titulo="Vence en los próximos 7 días">{r.proximos.length ? r.proximos.map((c) => <FilaCompromiso key={c.id} c={c} />) : <Vacio>Nada.</Vacio>}</Seccion>
        {r.sinResponsable.length > 0 && <Seccion titulo="Falta asignar responsable">{r.sinResponsable.map((c) => <FilaCompromiso key={c.id} c={c} />)}</Seccion>}
      </div>
      {yo.equipo && (
        <Seccion titulo="Conectar con Duet y con el calendario" className="no-imprimir">
          <div className="space-y-3 px-1 text-sm">
            <p className="text-gris">Enlaces de solo lectura. No los compartas fuera del equipo.</p>
            <div><div className="etiqueta">Calendario (suscribirse desde Google Calendar u Outlook)</div>
              <code className="block break-all rounded-lg bg-fondo p-2">{`${url}/api/calendario?token=${tokenFeed()}`}</code></div>
            <div><div className="etiqueta">Resumen para asistentes (JSON; agregá &amp;formato=texto para texto)</div>
              <code className="block break-all rounded-lg bg-fondo p-2">{`${url}/api/duet?token=${tokenFeed()}`}</code></div>
          </div>
        </Seccion>
      )}
      <Seccion titulo="Texto para mandar" className="no-imprimir">
        <pre className="whitespace-pre-wrap rounded-xl bg-fondo p-4 font-sans text-sm">{texto}</pre>
      </Seccion>
    </div>
  )
}
