import Link from 'next/link'
import { requierePersona } from '@/lib/sesion'
import { entregas, compromisos, abierto, lado, quienEntrego as quien } from '@/lib/datos'
import { SubirEntrega, type Opcion } from './subir'
import { Seccion, Vacio, Estado, Avatar } from '@/components/ui'
import { ListaArchivos } from '@/components/archivos'
import { fechaHora } from '@/lib/textos'

type SP = Promise<Record<string, string | undefined>>


const LADOS = [
  { v: '', l: 'Todo' },
  { v: 'DA', l: 'Lo que entregó DA' },
  { v: 'ECOM', l: 'Lo que entregó ECOM' },
]

export default async function Entregas({ searchParams }: { searchParams: SP }) {
  const yo = await requierePersona()
  const sp = await searchParams
  const [todas, lista0] = await Promise.all([entregas(), compromisos()])
  // A la gente de ECOM le mostramos sus pedidos; al equipo, todo lo abierto
  const opciones: Opcion[] = lista0.filter((c) => abierto(c) && (yo.equipo || lado(c) === 'ECOM' || c.responsable_id === yo.id))
    .map((c) => ({ codigo: c.codigo, titulo: c.titulo, mio: c.responsable_id === yo.id,
      puede: yo.equipo || yo.referente || c.responsable_id === yo.id || c.pedido_por_id === yo.id }))
    .sort((a, b) => a.codigo.localeCompare(b.codigo))
  const texto = (sp.q ?? '').trim().toLowerCase()
  const lista = todas.filter((e) => {
    if (sp.lado && quien(e) !== sp.lado) return false
    if (texto) {
      const enArchivos = (e.archivos ?? []).some((a) => a.nombre.toLowerCase().includes(texto))
      if (![e.codigo, e.titulo, e.texto, e.persona ?? ''].some((x) => x.toLowerCase().includes(texto)) && !enArchivos) return false
    }
    return true
  })
  const archivos = lista.reduce((n, e) => n + (e.archivos?.length ?? 0), 0)
  const link = (lado: string) => {
    const p = new URLSearchParams()
    if (lado) p.set('lado', lado)
    if (sp.q) p.set('q', sp.q)
    const s = p.toString()
    return s ? `/entregas?${s}` : '/entregas'
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-marino">Entregas</h1>
        <p className="mt-1 text-gris">Todo lo que se entregó o se subió, de los dos lados: documentos, consultas, accesos y archivos. Lo último arriba.</p>
      </div>

      <SubirEntrega opciones={opciones} />

      <div className="flex flex-wrap items-center gap-2">
        {LADOS.map((x) => (
          <Link key={x.v} href={link(x.v)}
            className={`rounded-full px-3 py-1.5 text-sm font-semibold transition ${(sp.lado ?? '') === x.v ? 'bg-marino text-white' : 'bg-white text-marino ring-1 ring-borde hover:bg-marino-100'}`}>
            {x.l}
          </Link>
        ))}
        <form action="/entregas" className="w-full sm:ml-auto sm:w-64">
          {sp.lado && <input type="hidden" name="lado" value={sp.lado} />}
          <input name="q" defaultValue={sp.q ?? ''} placeholder="Buscar por nombre, código o archivo"
            className="w-full rounded-xl border border-borde bg-white px-3 py-2 text-sm outline-none focus:border-marino" />
        </form>
      </div>

      <Seccion titulo={`${lista.length} ${lista.length === 1 ? 'entrega' : 'entregas'}`} extra={<span className="text-xs font-semibold text-gris">{archivos} {archivos === 1 ? 'archivo' : 'archivos'}</span>}>
        {lista.length === 0 ? (
          <Vacio>{texto || sp.lado ? 'No hay nada con ese filtro.' : 'Todavía no se entregó nada. Cuando alguien marque un compromiso como entregado o suba archivos, aparece acá.'}</Vacio>
        ) : (
          <ul className="divide-y divide-borde">
            {lista.map((e) => (
              <li key={e.id} className="min-w-0 py-4 first:pt-1">
                <div className="flex min-w-0 items-start gap-3">
                  <Avatar nombre={e.persona ?? quien(e)} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className={`chip ${quien(e) === 'DA' ? 'bg-marino text-white' : 'bg-linear-to-r from-rojo to-vino text-white'}`}>{quien(e)}</span>
                      <span className="text-sm font-semibold text-marino">{e.persona ?? (quien(e) === 'DA' ? 'Digital Amenities' : 'ECOM')}</span>
                      <span className="text-xs text-gris">{e.tipo === 'entrega' ? 'entregó' : 'subió archivos'} · {fechaHora(e.creado)}</span>
                    </div>
                    <Link href={`/compromisos/${e.codigo}`} className="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm hover:underline">
                      <span className="shrink-0 font-mono text-xs text-gris">{e.codigo}</span>
                      <span className="min-w-0 font-semibold text-marino">{e.titulo}</span>
                      <span className="shrink-0"><Estado estado={e.c_estado} /></span>
                    </Link>
                    {e.texto && <p className="mt-1.5 line-clamp-3 whitespace-pre-line text-sm text-tinta/80">{e.texto}</p>}
                    {e.datos?.enlace && (
                      <a href={e.datos.enlace} target="_blank" rel="noreferrer" className="mt-1.5 inline-block break-all text-sm font-semibold text-magenta hover:underline">Abrir el enlace</a>
                    )}
                    {!!e.archivos?.length && <div className="mt-2"><ListaArchivos archivos={e.archivos} /></div>}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Seccion>
    </div>
  )
}
