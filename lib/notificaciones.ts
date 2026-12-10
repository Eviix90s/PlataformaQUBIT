// Solo servidor: avisos de la campana que son iguales para todos (los logros los agrega el navegador con el progreso local).
import { obtenerDestacados, obtenerEventosCurados } from '@/lib/novedades/contenido'
import { obtenerEventosMexico } from '@/lib/novedades/obtener'

export interface Aviso { id: string; tipo: 'plataforma' | 'evento' | 'curso' | 'logro'; titulo: string; detalle: string; href: string }

const TIPO = { aviso: 'plataforma', evento: 'evento', curso: 'curso' } as const

/** Destacados (los más nuevos primero) y luego los eventos en México, del más cercano al más lejano. */
export async function obtenerAvisos(): Promise<Aviso[]> {
  const destacados = obtenerDestacados()
    .sort((a, b) => b.fecha.localeCompare(a.fecha))
    .map((d) => ({ id: `destacado-${d.id}`, tipo: TIPO[d.tipo], titulo: d.titulo, detalle: d.resumen, href: d.enlace ?? '/novedades' }))
  const eventos = [...obtenerEventosCurados(), ...(await obtenerEventosMexico())]
    .sort((a, b) => (a.inicio ?? '').localeCompare(b.inicio ?? ''))
    .map((e) => ({ id: `evento-${e.enlace}`, tipo: 'evento' as const, titulo: e.titulo, detalle: `${e.fechas} · ${e.lugar}`, href: e.enlace }))
  return [...destacados, ...eventos]
}
