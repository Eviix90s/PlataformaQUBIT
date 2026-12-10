export type TipoResultado = 'curso' | 'noticia' | 'evento' | 'gratis'
export interface Entrada { tipo: TipoResultado; titulo: string; detalle: string; href: string; idioma?: 'es' | 'en' }

const plano = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** Sin acentos ni mayúsculas; todas las palabras deben estar en el título o el detalle. */
export function filtrar(indice: Entrada[], texto: string): Entrada[] {
  const palabras = plano(texto).split(/\s+/).filter(Boolean)
  if (palabras.length === 0) return []
  return indice.filter((e) => {
    const t = plano(`${e.titulo} ${e.detalle}`)
    return palabras.every((p) => t.includes(p))
  })
}
