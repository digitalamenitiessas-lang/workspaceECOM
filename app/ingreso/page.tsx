import { redirect } from 'next/navigation'
import { personas } from '@/lib/datos'
import { personaActual } from '@/lib/sesion'
import { Marca } from '@/components/marca'
import { Ingreso } from './ingreso'

export const dynamic = 'force-dynamic'

export default async function PaginaIngreso() {
  if (await personaActual()) redirect('/')
  const lista = (await personas())
    .filter((p) => p.organizacion === 'ECOM' || p.organizacion === 'DA' || p.organizacion === 'Banco')
    .filter((p) => !['Comisión de Seguimiento', 'Banco del Chaco'].includes(p.nombre))
    .map((p) => ({ id: p.id, nombre: p.nombre, organizacion: p.organizacion, area: p.equipo ? '' : p.area, cargo: p.equipo ? '' : p.cargo, equipo: p.equipo }))
  return (
    <div className="min-h-screen bg-[radial-gradient(1200px_600px_at_10%_-10%,#0a4a8a_0%,#063565_45%,#04264a_100%)]">
      <div className="mx-auto flex min-h-screen max-w-5xl flex-col px-5 py-8">
        <Marca claro />
        <div className="mt-12 mb-8 max-w-2xl text-white">
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">¿Quién sos?</h1>
          <p className="mt-3 text-lg text-white/75">
            Tocá tu nombre y entrás directo. Vas a ver lo que tenés a cargo, lo que esperás de otros y cómo vienen los proyectos.
          </p>
        </div>
        <Ingreso personas={lista} />
        <p className="mt-auto pt-10 text-xs text-white/50">Espacio de trabajo compartido entre ECOM y Digital Amenities</p>
      </div>
    </div>
  )
}
