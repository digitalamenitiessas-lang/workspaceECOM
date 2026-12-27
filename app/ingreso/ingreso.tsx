'use client'

import { useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { ingresar, soyNuevo } from '@/lib/acciones'

type P = { id: number; nombre: string; organizacion: string; area: string; cargo: string; equipo: boolean }

const sinTildes = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const iniciales = (n: string) => n.split(' ').map((x) => x[0]).slice(0, 2).join('').toUpperCase()

export function Ingreso({ personas }: { personas: P[] }) {
  const router = useRouter()
  const [busca, setBusca] = useState('')
  const [elegido, setElegido] = useState<P | null>(null)
  const [pin, setPin] = useState('')
  const [pinModo, setPinModo] = useState<'nuevo' | 'existente' | null>(null)
  const [error, setError] = useState('')
  const [nuevo, setNuevo] = useState(false)
  const [pendiente, empezar] = useTransition()

  const filtradas = useMemo(() => {
    const b = sinTildes(busca.trim())
    return b ? personas.filter((p) => sinTildes(`${p.nombre} ${p.area} ${p.cargo}`).includes(b)) : personas
  }, [busca, personas])

  function entrar(p: P, conPin?: string) {
    setError('')
    empezar(async () => {
      const r = await ingresar(p.id, conPin)
      if (r.ok) { router.replace('/'); router.refresh(); return }
      if ('pedirPin' in r && r.pedirPin) { setElegido(p); setPinModo(r.pedirPin) }
      setError(r.error)
    })
  }

  if (elegido && pinModo) {
    return (
      <div className="tarjeta max-w-md p-6">
        <div className="text-sm font-semibold text-gris">Equipo Digital Amenities</div>
        <div className="mt-1 text-2xl font-extrabold text-marino">{elegido.nombre}</div>
        <p className="mt-3 text-sm text-gris">
          {pinModo === 'nuevo' ? 'Es tu primer ingreso: elegí un PIN de 4 a 8 números. Te lo va a pedir solo a vos.' : 'Escribí tu PIN.'}
        </p>
        <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); entrar(elegido, pin) }}>
          <input autoFocus inputMode="numeric" type="password" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
            className="campo text-lg tracking-[0.4em]" maxLength={8} placeholder="••••" />
          <button className="boton-primario" disabled={pendiente || pin.length < 4}>Entrar</button>
        </form>
        {error && <p className="mt-3 text-sm font-semibold text-peligro">{error}</p>}
        <button className="boton-suave mt-4 px-0" onClick={() => { setElegido(null); setPinModo(null); setPin(''); setError('') }}>← No soy yo</button>
      </div>
    )
  }

  if (nuevo) return <Nuevo volver={() => setNuevo(false)} alEntrar={() => { router.replace('/'); router.refresh() }} />

  const grupos = [
    { t: 'ECOM', xs: filtradas.filter((p) => p.organizacion !== 'DA') },
    { t: 'Digital Amenities', xs: filtradas.filter((p) => p.organizacion === 'DA') },
  ]

  return (
    <div>
      <input autoFocus value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Escribí tu nombre…"
        className="w-full max-w-xl rounded-2xl border-0 bg-white px-5 py-4 text-lg text-tinta shadow-lg outline-none ring-4 ring-white/10 focus:ring-magenta/40"
        onKeyDown={(e) => { if (e.key === 'Enter' && filtradas.length === 1) entrar(filtradas[0]) }} />
      {error && <p className="mt-3 font-semibold text-magenta-100">{error}</p>}
      <div className="mt-8 space-y-8">
        {grupos.map((g) => g.xs.length > 0 && (
          <div key={g.t}>
            <div className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-white/60">{g.t}</div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {g.xs.map((p) => (
                <button key={p.id} disabled={pendiente} onClick={() => entrar(p)}
                  className="group flex items-center gap-3 rounded-2xl bg-white/[0.07] p-4 text-left text-white ring-1 ring-white/10 transition hover:bg-white hover:text-marino">
                  <span className={`grid size-11 shrink-0 place-items-center rounded-xl text-sm font-extrabold ${p.equipo ? 'bg-white/15 group-hover:bg-marino group-hover:text-white' : 'bg-linear-to-br from-rojo to-vino text-white'}`}>{iniciales(p.nombre)}</span>
                  <span className="min-w-0">
                    <span className="block truncate font-bold">{p.nombre}</span>
                    {!p.equipo && <span className="block truncate text-sm opacity-70">{p.cargo || p.area}</span>}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ))}
        {filtradas.length === 0 && <p className="text-white/70">No aparece ese nombre.</p>}
        <button onClick={() => setNuevo(true)} className="rounded-2xl border-2 border-dashed border-white/25 px-5 py-4 font-bold text-white hover:border-magenta hover:text-magenta-100">
          + Soy nuevo/a
        </button>
      </div>
    </div>
  )
}

function Nuevo({ volver, alEntrar }: { volver: () => void; alEntrar: () => void }) {
  const [nombre, setNombre] = useState('')
  const [area, setArea] = useState('')
  const [org, setOrg] = useState('ECOM')
  const [error, setError] = useState('')
  const [parecido, setParecido] = useState<{ id: number; nombre: string } | null>(null)
  const [pendiente, empezar] = useTransition()

  return (
    <form className="tarjeta max-w-md space-y-4 p-6" onSubmit={(e) => {
      e.preventDefault(); setError('')
      empezar(async () => {
        const r = await soyNuevo(nombre, org, area)
        if (r.ok) return alEntrar()
        if ('parecido' in r && r.parecido) setParecido(r.parecido)
        setError(r.error)
      })
    }}>
      <div className="text-2xl font-extrabold text-marino">Bienvenido/a</div>
      <div><label className="etiqueta">Nombre y apellido</label><input autoFocus className="campo" value={nombre} onChange={(e) => setNombre(e.target.value)} /></div>
      <div><label className="etiqueta">Área</label><input className="campo" value={area} onChange={(e) => setArea(e.target.value)} placeholder="Ej.: Mutuales, PON, Infraestructura" /></div>
      <div><label className="etiqueta">Organización</label>
        <select className="campo" value={org} onChange={(e) => setOrg(e.target.value)}>
          <option value="ECOM">ECOM</option><option value="Banco">Banco del Chaco</option><option value="Otra">Otra</option>
        </select>
      </div>
      {parecido && (
        <div className="rounded-xl bg-alerta-100 p-3 text-sm">
          Ya hay alguien que se llama <b>{parecido.nombre}</b>. ¿Sos vos? Volvé y tocá tu nombre.
        </div>
      )}
      {error && <p className="text-sm font-semibold text-peligro">{error}</p>}
      <div className="flex gap-2">
        <button className="boton-primario" disabled={pendiente}>Entrar</button>
        <button type="button" className="boton-suave" onClick={volver}>Volver</button>
      </div>
    </form>
  )
}
