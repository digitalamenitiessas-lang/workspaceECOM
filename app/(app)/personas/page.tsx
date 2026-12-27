import { requierePersona } from '@/lib/sesion'
import { personas, compromisos, abierto, vencido } from '@/lib/datos'
import { Seccion } from '@/components/ui'
import { TarjetaPersona, NuevaPersona } from './editar'

export default async function Personas() {
  const yo = await requierePersona()
  const [gente, todos] = await Promise.all([personas(), compromisos()])
  const grupos = [
    { t: 'ECOM', xs: gente.filter((p) => p.organizacion === 'ECOM') },
    { t: 'Otros', xs: gente.filter((p) => !['ECOM', 'DA'].includes(p.organizacion)) },
    { t: 'Digital Amenities', xs: gente.filter((p) => p.organizacion === 'DA') },
  ]
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-marino">Personas</h1>
        <p className="mt-1 text-gris">Quién es quién. Con teléfono o mail cargado, los recordatorios salen con un clic.</p>
      </div>
      {grupos.map((g) => g.xs.length > 0 && (
        <Seccion key={g.t} titulo={g.t}>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {g.xs.map((p) => {
              const suyos = todos.filter((c) => c.responsable_id === p.id && abierto(c))
              return (
                <TarjetaPersona key={p.id} p={p} abiertos={suyos.length} vencidos={suyos.filter(vencido).length}
                  editable={yo.equipo || yo.id === p.id} equipo={yo.equipo} />
              )
            })}
          </div>
        </Seccion>
      ))}
      {yo.equipo && <NuevaPersona />}
    </div>
  )
}
