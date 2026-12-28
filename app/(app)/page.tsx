import Link from 'next/link'
import { requierePersona } from '@/lib/sesion'
import { compromisos, novedades, vencido, abierto, lado, entregas, quienEntrego } from '@/lib/datos'
import { Clip } from '@/components/archivos'
import { FilaCompromiso, Seccion, Vacio, Numero } from '@/components/ui'
import { Novedades } from '@/components/novedades'
import { MarcarVisita } from '@/components/marcar-visita'
import { primerNombre, fechaHora } from '@/lib/textos'

export default async function MiPanel() {
  const yo = await requierePersona()
  const todos = await compromisos()
  const abiertos = todos.filter(abierto)

  const aCargo = abiertos.filter((c) => c.responsable_id === yo.id)
  const espero = yo.equipo
    ? abiertos.filter((c) => lado(c) === 'ECOM' && c.responsable_id !== yo.id)
    : abiertos.filter((c) => c.pedido_por_id === yo.id && c.responsable_id !== yo.id)
  const conformidad = todos.filter((c) => c.estado === 'entregado' && (c.pedido_por_id === yo.id || (yo.referente && lado(c) === 'DA')))
  const sinResp = abiertos.filter((c) => !c.responsable_id)
  const misVencidos = aCargo.filter(vencido)
  const esperoVencidos = espero.filter(vencido)
  const [nov, ultimas] = await Promise.all([novedades(yo.ultima_visita, 10), entregas(5)])

  return (
    <div className="space-y-6">
      <MarcarVisita />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-marino">Hola, {primerNombre(yo.nombre)}</h1>
          <p className="mt-1 text-gris">
            {aCargo.length === 0 ? 'No tenés nada a cargo ahora.' : `Tenés ${aCargo.length} ${aCargo.length === 1 ? 'compromiso' : 'compromisos'} a cargo${misVencidos.length ? `, ${misVencidos.length} vencido${misVencidos.length === 1 ? '' : 's'}` : ''}.`}
            {' '}{espero.length > 0 && `Esperás ${espero.length} ${espero.length === 1 ? 'cosa' : 'cosas'} de otros${esperoVencidos.length ? `, ${esperoVencidos.length} ya vencida${esperoVencidos.length === 1 ? '' : 's'}` : ''}.`}
          </p>
        </div>
        <Link href="/compromisos/nuevo" className="boton-primario">+ Nuevo compromiso</Link>
      </div>

      {misVencidos.length > 0 && (
        <div className="flex items-center gap-3 rounded-2xl bg-peligro-100 px-4 py-3 text-sm text-peligro">
          <span className="text-lg">●</span>
          <span><b>Tenés {misVencidos.length} vencido{misVencidos.length === 1 ? '' : 's'}.</b> Si ya está, marcalo como entregado; si se complica, cambiá la fecha y contá por qué.</span>
        </div>
      )}

      {yo.equipo && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Numero valor={abiertos.filter((c) => lado(c) === 'ECOM').length} texto="Pendientes de ECOM" tono="magenta" />
          <Numero valor={abiertos.filter((c) => lado(c) === 'ECOM' && vencido(c)).length} texto="De ECOM, vencidos" tono="peligro" />
          <Numero valor={abiertos.filter((c) => lado(c) === 'DA').length} texto="Pendientes nuestros" />
          <Numero valor={sinResp.length} texto="Sin responsable" tono="alerta" />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          {conformidad.length > 0 && (
            <Seccion titulo="Esperan tu conformidad" extra={<span className="chip bg-magenta-100 text-magenta-700">{conformidad.length}</span>}>
              <p className="px-1 pb-2 text-sm text-gris">Se entregaron y falta que digas si está bien. Si tiene pruebas, marcá cada una.</p>
              {conformidad.map((c) => <FilaCompromiso key={c.id} c={c} />)}
            </Seccion>
          )}
          <Seccion titulo="A tu cargo">
            {aCargo.length ? aCargo.map((c) => <FilaCompromiso key={c.id} c={c} mostrarResponsable={false} />) : <Vacio>Nada pendiente a tu cargo.</Vacio>}
          </Seccion>
          <Seccion titulo={yo.equipo ? 'Lo que esperamos de ECOM' : 'Lo que esperás de otros'}>
            {espero.length ? espero.map((c) => <FilaCompromiso key={c.id} c={c} />) : <Vacio>No estás esperando nada de nadie.</Vacio>}
          </Seccion>
          {(yo.equipo || yo.referente) && sinResp.length > 0 && (
            <Seccion titulo="Sin responsable" extra={<span className="text-xs font-semibold text-alerta">Asigná un nombre a cada uno</span>}>
              {sinResp.map((c) => <FilaCompromiso key={c.id} c={c} />)}
            </Seccion>
          )}
        </div>
        <div className="h-fit space-y-6">
          <Seccion titulo="Últimas entregas" extra={<Link href="/entregas" className="text-xs font-semibold text-magenta hover:underline">Ver todas</Link>}>
            {ultimas.length === 0 ? <Vacio>Todavía no se entregó nada.</Vacio> : (
              <ul className="space-y-1">
                {ultimas.map((e) => (
                  <li key={e.id}>
                    <Link href={`/compromisos/${e.codigo}`} className="flex min-w-0 items-start gap-2 rounded-xl px-2 py-2 hover:bg-fondo">
                      <span className={`chip mt-0.5 shrink-0 ${quienEntrego(e) === 'DA' ? 'bg-marino text-white' : 'bg-linear-to-r from-rojo to-vino text-white'}`}>{quienEntrego(e) === 'DA' ? 'DA' : 'ECOM'}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-marino">{e.titulo}</span>
                        <span className="block truncate text-xs text-gris">{e.persona ?? (quienEntrego(e) === 'DA' ? 'Digital Amenities' : 'ECOM')} · {fechaHora(e.creado)}{e.archivos?.length ? <> · <Clip /> {e.archivos.length}</> : null}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Seccion>
          <Seccion titulo={yo.ultima_visita ? 'Desde tu última visita' : 'Últimas novedades'}>
            <Novedades eventos={nov} />
          </Seccion>
        </div>
      </div>
    </div>
  )
}
