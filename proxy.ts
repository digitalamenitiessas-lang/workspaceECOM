import { NextRequest, NextResponse } from 'next/server'

/**
 * Candado opcional del sitio. Con ACCESO_CLAVE configurada, solo entra quien
 * abrió una vez el enlace de invitación (…/?k=CLAVE): queda guardado en el
 * navegador por un año. Así el ingreso sigue siendo solo con el nombre, pero
 * alguien que encuentre la dirección sin el enlace no ve nada.
 * Los enlaces de asistentes y calendario tienen su propio token.
 */
export function proxy(req: NextRequest) {
  const clave = process.env.ACCESO_CLAVE
  if (!clave) return NextResponse.next()
  const { pathname, searchParams } = req.nextUrl
  if (pathname.startsWith('/api/duet') || pathname.startsWith('/api/calendario')) return NextResponse.next()
  const k = searchParams.get('k')
  if (k === clave) {
    const destino = req.nextUrl.clone()
    destino.searchParams.delete('k')
    const res = NextResponse.redirect(destino)
    res.cookies.set('ecom-acceso', clave, { httpOnly: true, sameSite: 'lax', secure: true, maxAge: 365 * 86400, path: '/' })
    return res
  }
  if (req.cookies.get('ecom-acceso')?.value === clave) return NextResponse.next()
  return new NextResponse('Pedí el enlace de acceso al equipo del proyecto.', { status: 401, headers: { 'content-type': 'text/plain; charset=utf-8' } })
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] }
