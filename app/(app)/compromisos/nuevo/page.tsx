import { requierePersona } from '@/lib/sesion'
import { personas } from '@/lib/datos'
import { FormNuevo } from './form'

export default async function Nuevo() {
  const yo = await requierePersona()
  const gente = (await personas()).map((p) => ({ id: p.id, nombre: p.nombre, organizacion: p.organizacion }))
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-marino">Nuevo compromiso</h1>
        <p className="mt-1 text-gris">Un compromiso sirve si dice quién, para cuándo y qué esperamos recibir.</p>
      </div>
      <FormNuevo gente={gente} equipo={yo.equipo} />
    </div>
  )
}
