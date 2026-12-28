'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { SelectorArchivos, adjuntar } from '@/components/selector-archivos'
import type { Compromiso } from '@/lib/datos'
import { cambiarEstado, cambiarFecha, reasignar, registrarEscalamiento, registrarRecordatorio } from '@/lib/acciones'
import { enlaceMail, enlaceWhatsApp, textoEscalamiento, textoRecordatorio } from '@/lib/textos'

type Props = {
  c: Compromiso
  yo: { id: number; nombre: string }
  url: string
  puede: { estado: boolean; aceptar: boolean; editar: boolean; equipo: boolean }
  escalable: boolean
  referente: { nombre: string; telefono: string; email: string } | null
  gente: { id: number; nombre: string }[]
}

export function Acciones({ c, yo, url, puede, escalable, referente, gente }: Props) {
  const [pendiente, empezar] = useTransition()
  const [error, setError] = useState('')
  const [abierto, setAbierto] = useState<string | null>(null)
  const [nota, setNota] = useState('')
  const [enlace, setEnlace] = useState('')
  const [archivos, setArchivos] = useState<File[]>([])
  const router = useRouter()
  const [copiado, setCopiado] = useState('')
  const abiertoEstado = ['pendiente', 'en_curso', 'bloqueado'].includes(c.estado)
  const esResp = c.responsable_id === yo.id

  const correr = (f: () => Promise<{ ok: boolean; error?: string } | any>, despues?: () => void) => {
    setError('')
    empezar(async () => {
      const r = await f()
      if (r && r.ok === false) setError(r.error); else { setNota(''); setEnlace(''); setArchivos([]); setAbierto(null); despues?.() }
    })
  }

  const recordatorio = textoRecordatorio(c, c.responsable, yo.nombre, url)
  const escalamiento = textoEscalamiento(c, c.responsable, referente?.nombre ?? null, url)

  function enviar(canal: 'WhatsApp' | 'mail' | 'copiado', texto: string, destino: { telefono?: string; email?: string }, escalar = false) {
    if (canal === 'WhatsApp' && destino.telefono) window.open(enlaceWhatsApp(destino.telefono, texto), '_blank')
    if (canal === 'mail' && destino.email) window.location.href = enlaceMail(destino.email, `${c.codigo} · ${c.titulo}`, texto)
    if (canal === 'copiado') { navigator.clipboard?.writeText(texto).catch(() => {}); setCopiado(escalar ? 'esc' : 'rec') }
    correr(() => (escalar ? registrarEscalamiento(c.codigo, canal) : registrarRecordatorio(c.codigo, canal)))
  }

  return (
    <aside className="space-y-4">
      {abiertoEstado && !esResp && (
        <Panel titulo="Recordar" subtitulo={c.responsable ? `A ${c.responsable}. Queda registrado con día y hora.` : 'Primero asigná un responsable.'}>
          <pre className="max-h-56 overflow-auto whitespace-pre-wrap rounded-xl bg-fondo p-3 font-sans text-sm text-tinta">{recordatorio}</pre>
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="boton-primario" disabled={pendiente || !c.responsable_tel} onClick={() => enviar('WhatsApp', recordatorio, { telefono: c.responsable_tel })}>WhatsApp</button>
            <button className="boton-borde" disabled={pendiente || !c.responsable_email} onClick={() => enviar('mail', recordatorio, { email: c.responsable_email })}>Mail</button>
            <button className="boton-borde" disabled={pendiente || !c.responsable} onClick={() => enviar('copiado', recordatorio, {})}>{copiado === 'rec' ? '¡Copiado!' : 'Copiar'}</button>
          </div>
          {c.responsable && !c.responsable_tel && !c.responsable_email && (
            <p className="mt-2 text-xs text-gris">Sin teléfono ni mail cargado: copiá el texto, o cargalos en Personas para mandarlo directo.</p>
          )}
        </Panel>
      )}

      {abiertoEstado && escalable && referente && (
        <Panel titulo="Escalar" subtitulo={`Ya se recordó ${c.recordatorios} ${c.recordatorios === 1 ? 'vez' : 'veces'}. Avisale a ${referente.nombre}.`} tono="peligro">
          <pre className="max-h-48 overflow-auto whitespace-pre-wrap rounded-xl bg-fondo p-3 font-sans text-sm">{escalamiento}</pre>
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="boton-marino" disabled={pendiente || !referente.telefono} onClick={() => enviar('WhatsApp', escalamiento, { telefono: referente.telefono }, true)}>WhatsApp</button>
            <button className="boton-borde" disabled={pendiente || !referente.email} onClick={() => enviar('mail', escalamiento, { email: referente.email }, true)}>Mail</button>
            <button className="boton-borde" disabled={pendiente} onClick={() => enviar('copiado', escalamiento, {}, true)}>{copiado === 'esc' ? '¡Copiado!' : 'Copiar'}</button>
          </div>
        </Panel>
      )}

      {puede.estado && abiertoEstado && (
        <Panel titulo={esResp ? 'Ya lo tengo' : 'Marcar entregado'} subtitulo="Contá qué se entregó y adjuntá los archivos. Queda todo registrado acá.">
          {abierto === 'entregar' ? (
            <div className="space-y-2">
              <textarea className="campo" rows={3} value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Ej.: Van los TXT de octubre y noviembre." />
              <SelectorArchivos archivos={archivos} cambiar={setArchivos} />
              <input className="campo" value={enlace} onChange={(e) => setEnlace(e.target.value)} placeholder="Enlace a una carpeta compartida (opcional)" />
              <div className="flex gap-2">
                <button className="boton-primario" disabled={pendiente || !nota.trim()} onClick={() => correr(() => adjuntar(c.codigo, { modo: 'entrega', texto: nota, enlace }, archivos), () => router.refresh())}>{pendiente && archivos.length ? 'Subiendo…' : 'Entregar'}</button>
                <button className="boton-suave" onClick={() => setAbierto(null)}>Cancelar</button>
              </div>
            </div>
          ) : <button className="boton-primario w-full" onClick={() => setAbierto('entregar')}>Marcar como entregado</button>}
        </Panel>
      )}

      {c.estado === 'entregado' && puede.aceptar && (
        <Panel titulo="Conformidad" subtitulo="¿Lo entregado es lo que se esperaba?" tono="magenta">
          <textarea className="campo" rows={2} value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Comentario (obligatorio si se reabre)" />
          <div className="mt-2 flex gap-2">
            <button className="boton-primario" disabled={pendiente} onClick={() => correr(() => cambiarEstado(c.codigo, 'aceptado', nota || 'Conforme.'))}>Doy conformidad</button>
            <button className="boton-borde" disabled={pendiente || !nota.trim()} onClick={() => correr(() => cambiarEstado(c.codigo, 'pendiente', nota))}>Reabrir</button>
          </div>
        </Panel>
      )}

      {puede.estado && (
        <Panel titulo="Más">
          <div className="flex flex-wrap gap-2">
            {abiertoEstado && c.estado !== 'en_curso' && <button className="boton-borde" disabled={pendiente} onClick={() => correr(() => cambiarEstado(c.codigo, 'en_curso', 'Empezó a trabajarse.'))}>En curso</button>}
            {abiertoEstado && c.estado !== 'bloqueado' && <button className="boton-borde" onClick={() => setAbierto(abierto === 'bloquear' ? null : 'bloquear')}>Bloqueado</button>}
            <button className="boton-borde" onClick={() => setAbierto(abierto === 'fecha' ? null : 'fecha')}>Cambiar fecha</button>
            <button className="boton-borde" onClick={() => setAbierto(abierto === 'reasignar' ? null : 'reasignar')}>{c.responsable ? 'Reasignar' : 'Asignar'}</button>
            {puede.equipo && abiertoEstado && <button className="boton-suave text-gris" onClick={() => setAbierto(abierto === 'descartar' ? null : 'descartar')}>Descartar</button>}
            {!abiertoEstado && c.estado !== 'entregado' && <button className="boton-borde" onClick={() => correr(() => cambiarEstado(c.codigo, 'pendiente', 'Se reabrió.'))}>Reabrir</button>}
          </div>
          {abierto === 'bloquear' && <MiniForm placeholder="¿Qué lo bloquea?" boton="Marcar bloqueado" alEnviar={(t) => correr(() => cambiarEstado(c.codigo, 'bloqueado', t))} pendiente={pendiente} />}
          {abierto === 'descartar' && <MiniForm placeholder="¿Por qué se descarta?" boton="Descartar" alEnviar={(t) => correr(() => cambiarEstado(c.codigo, 'descartado', t))} pendiente={pendiente} />}
          {abierto === 'fecha' && <FormFecha actual={c.vence} pendiente={pendiente} alEnviar={(f, m) => correr(() => cambiarFecha(c.codigo, f, m))} />}
          {abierto === 'reasignar' && <FormReasignar gente={gente} actual={c.responsable_id} pendiente={pendiente} alEnviar={(id, m) => correr(() => reasignar(c.codigo, id, m))} />}
        </Panel>
      )}
      {error && <p className="rounded-xl bg-peligro-100 px-3 py-2 text-sm font-semibold text-peligro">{error}</p>}
    </aside>
  )
}

function Panel({ titulo, subtitulo, children, tono }: { titulo: string; subtitulo?: string; children: React.ReactNode; tono?: 'peligro' | 'magenta' }) {
  const borde = tono === 'peligro' ? 'border-l-4 border-l-peligro' : tono === 'magenta' ? 'border-l-4 border-l-magenta' : ''
  return (
    <section className={`tarjeta p-4 ${borde}`}>
      <h3 className="font-extrabold text-marino">{titulo}</h3>
      {subtitulo && <p className="mb-3 mt-0.5 text-sm text-gris">{subtitulo}</p>}
      {!subtitulo && <div className="mb-3" />}
      {children}
    </section>
  )
}

function MiniForm({ placeholder, boton, alEnviar, pendiente }: { placeholder: string; boton: string; alEnviar: (t: string) => void; pendiente: boolean }) {
  const [t, setT] = useState('')
  return (
    <div className="mt-3 space-y-2">
      <textarea className="campo" rows={2} value={t} onChange={(e) => setT(e.target.value)} placeholder={placeholder} />
      <button className="boton-marino" disabled={pendiente || !t.trim()} onClick={() => alEnviar(t)}>{boton}</button>
    </div>
  )
}

function FormFecha({ actual, alEnviar, pendiente }: { actual: string | null; alEnviar: (f: string | null, m: string) => void; pendiente: boolean }) {
  const [f, setF] = useState(actual ?? '')
  const [m, setM] = useState('')
  return (
    <div className="mt-3 space-y-2">
      <input type="date" className="campo" value={f} onChange={(e) => setF(e.target.value)} />
      <input className="campo" value={m} onChange={(e) => setM(e.target.value)} placeholder="Por qué cambia" />
      <button className="boton-marino" disabled={pendiente} onClick={() => alEnviar(f || null, m)}>Guardar fecha</button>
    </div>
  )
}

function FormReasignar({ gente, actual, alEnviar, pendiente }: { gente: { id: number; nombre: string }[]; actual: number | null; alEnviar: (id: number | null, m: string) => void; pendiente: boolean }) {
  const [id, setId] = useState(actual ? String(actual) : '')
  const [m, setM] = useState('')
  return (
    <div className="mt-3 space-y-2">
      <select className="campo" value={id} onChange={(e) => setId(e.target.value)}>
        <option value="">— Sin responsable —</option>
        {gente.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
      </select>
      <input className="campo" value={m} onChange={(e) => setM(e.target.value)} placeholder="Comentario (opcional)" />
      <button className="boton-marino" disabled={pendiente} onClick={() => alEnviar(id ? Number(id) : null, m)}>Guardar</button>
    </div>
  )
}
