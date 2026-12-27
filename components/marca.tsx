/* eslint-disable @next/next/no-img-element */

/**
 * Marca del espacio: el logo de ECOM y Digital Amenities, con una línea genérica.
 * `claro` usa el logo blanco (sobre fondo oscuro); si no, el logo a color.
 */
export function Marca({ claro = false, chico = false }: { claro?: boolean; chico?: boolean }) {
  return (
    <div className="flex shrink-0 items-center gap-3">
      <img src={claro ? '/marca/ecomsa.png' : '/marca/blow.png'} alt="ECOM" className={chico ? 'h-7 w-auto' : 'h-10 w-auto'} />
      <span className={`h-7 w-px ${claro ? 'bg-white/25' : 'bg-borde'} ${chico ? 'hidden lg:block' : ''}`} />
      <div className={`leading-tight ${chico ? 'hidden lg:block' : ''}`}>
        <div className={`font-bold tracking-tight ${chico ? 'text-sm' : 'text-base'} ${claro ? 'text-white' : 'text-grafito'}`}>Digital Amenities</div>
        <div className={`text-[10px] font-semibold uppercase tracking-[0.16em] ${claro ? 'text-white/60' : 'text-gris'}`}>Espacio de trabajo</div>
      </div>
    </div>
  )
}
