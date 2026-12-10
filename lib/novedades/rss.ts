// Lector mínimo de RSS 2.0 y Atom sin dependencias. Solo titular, fuente, fecha y enlace: nunca el texto del artículo.
import type { CategoriaNovedad, Noticia } from './tipos'

const ENTIDADES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }

function limpiar(s: string): string {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
      if (e[0] === '#') {
        try { return String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) } catch { return m }
      }
      return ENTIDADES[e.toLowerCase()] ?? m
    })
    .trim()
}

function etiqueta(bloque: string, nombre: string): string | undefined {
  return bloque.match(new RegExp(`<${nombre}(?:\\s[^>]*)?>([\\s\\S]*?)</${nombre}>`, 'i'))?.[1]
}

function enlaceDe(bloque: string): string {
  // Sin CDATA: un <link> dentro de <content:encoded> no es el enlace del item.
  const enlaces = [...bloque.replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, '').matchAll(/<link\b([^>]*)>/gi)].map((m) => m[1])
  const href = (a: string) => a.match(/\bhref=["']([^"']+)["']/i)?.[1]
  const rel = (a: string) => a.match(/\brel=["']([^"']+)["']/i)?.[1]
  const atom = href(enlaces.find((a) => href(a) && (!rel(a) || rel(a) === 'alternate')) ?? enlaces.find((a) => href(a)) ?? '')
  return limpiar(atom ?? etiqueta(bloque, 'link') ?? '')
}

const atributo = (a: string, n: string) => a.match(new RegExp(`\\b${n}=["']([^"']+)["']`, 'i'))?.[1]

// Solo https: http mezclaría contenido inseguro y javascript:/data: no son imágenes.
export function soloHttps(url: string | undefined): string | null {
  const u = url ? limpiar(url) : ''
  return /^https:\/\/\S+$/i.test(u) ? u : null
}

// Orden: media:content (imagen) → media:thumbnail → enclosure de imagen → primer <img> del contenido (aquí sí se lee dentro del CDATA).
function imagenDe(bloque: string): string | null {
  const attrs = (tag: string) => [...bloque.matchAll(new RegExp(`<${tag}\\b([^>]*)>`, 'gi'))].map((m) => m[1])
  const esImagen = (a: string) => { const t = atributo(a, 'type'), m = atributo(a, 'medium'); return (!t || /^image\//i.test(t)) && (!m || m === 'image') }
  const url = (tag: string, filtro: (a: string) => boolean = () => true) => attrs(tag).filter(filtro).map((a) => soloHttps(atributo(a, 'url'))).find(Boolean) ?? null
  return url('media:content', esImagen)
    ?? url('media:thumbnail')
    ?? url('enclosure', (a) => /^image\//i.test(atributo(a, 'type') ?? ''))
    ?? soloHttps(bloque.match(/<img\b[^>]*?\bsrc=["']([^"']+)["']/i)?.[1])
}

/** og:image de una página (solo se lee esa etiqueta del <head>, nunca el texto de la nota). */
export function imagenDePagina(html: string): string | null {
  const meta = [...html.matchAll(/<meta\b[^>]*>/gi)].map((m) => m[0]).find((m) => /\b(?:property|name)=["'](?:og:image|twitter:image)["']/i.test(m))
  return soloHttps(meta && atributo(meta, 'content'))
}

function fechaIso(texto: string | undefined): string | null {
  const t = texto ? Date.parse(limpiar(texto)) : NaN
  return Number.isNaN(t) ? null : new Date(t).toISOString()
}

export function leerFeed(xml: string, fuente: { nombre: string; categoria: CategoriaNovedad; idioma: 'es' | 'en'; esGoogleNoticias?: boolean }): Noticia[] {
  const noticias: Noticia[] = []
  for (const [, bloque] of xml.matchAll(/<(?:item|entry)\b[^>]*>([\s\S]*?)<\/(?:item|entry)>/gi)) {
    const enlace = enlaceDe(bloque)
    if (!/^https?:\/\//i.test(enlace)) continue
    let titulo = limpiar(etiqueta(bloque, 'title') ?? '')
    let nombre = fuente.nombre
    // Google Noticias termina el titular con " - Fuente".
    const corte = fuente.esGoogleNoticias ? titulo.lastIndexOf(' - ') : -1
    if (corte > 0 && corte < titulo.length - 3) {
      nombre = titulo.slice(corte + 3)
      titulo = titulo.slice(0, corte)
    }
    if (!titulo) continue
    noticias.push({
      titulo, enlace, fuente: nombre,
      fecha: fechaIso(etiqueta(bloque, 'pubDate') ?? etiqueta(bloque, 'updated') ?? etiqueta(bloque, 'published')),
      categoria: fuente.categoria, idioma: fuente.idioma, imagen: imagenDe(bloque),
    })
  }
  return noticias
}
