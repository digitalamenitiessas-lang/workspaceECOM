'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

function Icono({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-5" aria-hidden>
      <path d={d} />
    </svg>
  )
}

const LINKS = [
  { href: '/', t: 'Mi panel', c: 'Panel', d: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z' },
  { href: '/compromisos', t: 'Compromisos', c: 'Compromisos', d: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01' },
  { href: '/entregas', t: 'Entregas', c: 'Entregas', d: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3' },
  { href: '/tablero', t: 'Tablero', c: 'Tablero', soloGrande: true, d: 'M4 20V10M10 20V4M16 20v-7M22 20H2' },
  { href: '/resumen', t: 'Resumen', c: 'Resumen', d: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6' },
  { href: '/personas', t: 'Personas', c: 'Personas', d: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8' },
]

const activo = (ruta: string, href: string) => (href === '/' ? ruta === '/' : ruta.startsWith(href))

/** En pantallas medianas y grandes: pestañas en la cabecera. */
export function Navegacion() {
  const ruta = usePathname()
  return (
    <nav className="hidden gap-1 md:flex">
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href}
          className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-semibold transition ${activo(ruta, l.href) ? 'bg-marino text-white' : 'text-marino/80 hover:bg-marino-100 hover:text-marino'}`}>
          {l.t}
        </Link>
      ))}
    </nav>
  )
}

/** En celulares: barra fija abajo, al alcance del pulgar. */
export function NavegacionMovil() {
  const ruta = usePathname()
  return (
    <nav className="no-imprimir fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-borde bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      {LINKS.filter((l) => !l.soloGrande).map((l) => {
        const a = activo(ruta, l.href)
        return (
          <Link key={l.href} href={l.href} aria-current={a ? 'page' : undefined}
            className={`flex min-w-0 flex-col items-center gap-0.5 px-0.5 pt-2 pb-1.5 text-[10px] font-bold tracking-tight ${a ? 'text-marino' : 'text-gris'}`}>
            <span className={`grid h-7 w-12 place-items-center rounded-full ${a ? 'bg-marino-100' : ''}`}><Icono d={l.d} /></span>
            <span className="max-w-full truncate">{l.c}</span>
          </Link>
        )
      })}
    </nav>
  )
}
