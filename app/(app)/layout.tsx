import Link from 'next/link'
import { requierePersona } from '@/lib/sesion'
import { salir } from '@/lib/acciones'
import { Marca } from '@/components/marca'
import { Avatar } from '@/components/ui'
import { Navegacion, NavegacionMovil } from '@/components/navegacion'
import { Asistente } from '@/components/asistente'

export const dynamic = 'force-dynamic'

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const yo = await requierePersona()
  return (
    <div className="min-h-screen overflow-x-clip">
      <header className="no-imprimir sticky top-0 z-20 border-b border-borde bg-white/95 text-tinta backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5 md:gap-4 md:py-3">
          <Link href="/"><Marca chico /></Link>
          <Navegacion />
          <div className="ml-auto flex min-w-0 items-center gap-2 md:gap-3">
            <div className="hidden min-w-0 text-right lg:block">
              <div className="text-sm font-bold leading-tight">{yo.nombre}</div>
              <div className="text-xs text-gris">{yo.equipo ? 'Equipo Digital Amenities' : yo.cargo || yo.area || yo.organizacion}</div>
            </div>
            <Avatar nombre={yo.nombre} />
            <form action={salir}><button className="rounded-lg px-2 py-1 text-xs font-semibold text-gris hover:bg-fondo hover:text-marino">Salir</button></form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-3 py-4 sm:px-4 md:py-6">{children}</main>
      <footer className="no-imprimir mx-auto max-w-6xl px-4 pb-24 text-xs text-gris md:pb-8">
        ECOM · Digital Amenities — Espacio de trabajo compartido
      </footer>
      <NavegacionMovil />
      <Asistente personaId={yo.id} equipo={yo.equipo} nombre={yo.nombre} />
    </div>
  )
}
