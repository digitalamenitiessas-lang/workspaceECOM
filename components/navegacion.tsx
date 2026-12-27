'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const LINKS = [
  { href: '/', t: 'Mi panel' },
  { href: '/compromisos', t: 'Compromisos' },
  { href: '/tablero', t: 'Tablero' },
  { href: '/resumen', t: 'Resumen' },
  { href: '/personas', t: 'Personas' },
]

export function Navegacion({ equipo }: { equipo: boolean }) {
  const ruta = usePathname()
  return (
    <nav className="flex gap-1 overflow-x-auto">
      {LINKS.map((l) => {
        const activo = l.href === '/' ? ruta === '/' : ruta.startsWith(l.href)
        return (
          <Link key={l.href} href={l.href}
            className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-semibold transition ${activo ? 'bg-marino text-white' : 'text-marino/80 hover:bg-marino-100 hover:text-marino'}`}>
            {l.t}
          </Link>
        )
      })}
      {equipo && null}
    </nav>
  )
}
