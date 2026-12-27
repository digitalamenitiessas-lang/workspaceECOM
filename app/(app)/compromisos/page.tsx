import Link from 'next/link'
import { requierePersona } from '@/lib/sesion'
import { compromisos, personas, ETAPAS, abierto, vencido, lado } from '@/lib/datos'
import { FilaCompromiso, Seccion, Vacio } from '@/components/ui'

type SP = Promise<Record<string, string | undefined>>

const VISTAS = [
  { v: 'abiertos', l: 'Abiertos' },
  { v: 'vencidos', l: 'Vencidos' },
  { v: 'entregados', l: 'Esperan conformidad' },
  { v: 'cerrados', l: 'Cerrados' },
  { v: 'todos', l: 'Todos' },
]

export default async function Compromisos({ searchParams }: { searchParams: SP }) {
  await requierePersona()
  const sp = await searchParams
  const vista = sp.vista ?? 'abiertos'
  const [todos, gente] = await Promise.all([compromisos(), personas()])
  const texto = (sp.q ?? '').toLowerCase()
  const lista = todos.filter((c) => {
    if (vista === 'abiertos' && !abierto(c)) return false
    if (vista === 'vencidos' && !vencido(c)) return false
    if (vista === 'entregados' && c.estado !== 'entregado') return false
    if (vista === 'cerrados' && !['aceptado', 'descartado'].includes(c.estado)) return false
    if (sp.lado && lado(c) !== sp.lado) return false
    if (sp.etapa && c.etapa !== sp.etapa) return false
    if (sp.persona === 'sin' && c.responsable_id) return false
    if (sp.persona && sp.persona !== 'sin' && String(c.responsable_id) !== sp.persona) return false
    if (texto && !`${c.codigo} ${c.titulo} ${c.esperado} ${c.detalle}`.toLowerCase().includes(texto)) return false
    return true
  })
  const enlace = (cambios: Record<string, string | undefined>) => {
    const p = new URLSearchParams()
    for (const [k, v] of Object.entries({ ...sp, ...cambios })) if (v) p.set(k, v)
    return `/compromisos?${p}`
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-marino">Compromisos</h1>
          <p className="mt-1 text-gris">Todo lo que alguien tiene que hacer o entregar, con su responsable y su fecha.</p>
        </div>
        <Link href="/compromisos/nuevo" className="boton-primario">+ Nuevo compromiso</Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {VISTAS.map((v) => (
          <Link key={v.v} href={enlace({ vista: v.v })}
            className={`rounded-full px-3 py-1.5 text-sm font-semibold ${vista === v.v ? 'bg-marino text-white' : 'bg-white text-marino ring-1 ring-borde hover:bg-marino-100'}`}>{v.l}</Link>
        ))}
      </div>

      <form className="tarjeta grid gap-3 p-4 sm:grid-cols-5" action="/compromisos">
        <input type="hidden" name="vista" value={vista} />
        <input name="q" defaultValue={sp.q} placeholder="Buscar…" className="campo sm:col-span-2" />
        <select name="lado" defaultValue={sp.lado ?? ''} className="campo">
          <option value="">ECOM y DA</option><option value="ECOM">Solo ECOM</option><option value="DA">Solo Digital Amenities</option>
        </select>
        <select name="etapa" defaultValue={sp.etapa ?? ''} className="campo">
          <option value="">Todas las etapas</option>{ETAPAS.map((e) => <option key={e.v} value={e.v}>{e.l}</option>)}
        </select>
        <select name="persona" defaultValue={sp.persona ?? ''} className="campo">
          <option value="">Cualquier responsable</option><option value="sin">Sin responsable</option>
          {gente.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
        </select>
        <div className="flex gap-2 sm:col-span-5">
          <button className="boton-marino">Filtrar</button>
          <Link href="/compromisos" className="boton-suave">Limpiar</Link>
          <span className="ml-auto self-center text-sm text-gris">{lista.length} de {todos.length}</span>
        </div>
      </form>

      {ETAPAS.map((e) => {
        const xs = lista.filter((c) => c.etapa === e.v)
        if (!xs.length) return null
        return (
          <Seccion key={e.v} titulo={e.l} extra={<span className="text-sm text-gris">{xs.length}</span>}>
            {xs.map((c) => <FilaCompromiso key={c.id} c={c} />)}
          </Seccion>
        )
      })}
      {!lista.length && <div className="tarjeta"><Vacio>No hay compromisos con ese filtro.</Vacio></div>}
    </div>
  )
}
