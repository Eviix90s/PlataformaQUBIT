// Solo servidor: lee fuentes externas (RSS y Devpost). No envía datos de usuarios.
import { cacheLife } from 'next/cache'
import { leerDevpost } from './devpost'
import { FUENTES, URLS_DEVPOST, URLS_GDG } from './fuentes'
import { leerGdg } from './gdg'
import { imagenDePagina, leerFeed } from './rss'
import { CATEGORIAS_NOVEDAD, type Evento, type Noticia } from './tipos'

const MAX_POR_CATEGORIA = 12
// Para que un medio que publica mucho no llene su categoría y los blogs oficiales, que publican poco, sí salgan.
const MAX_POR_FUENTE = 2
const CABECERAS = { 'User-Agent': 'QUBIT/1.0 (lector RSS)' }

async function pedir(url: string): Promise<Response> {
  const r = await fetch(url, { signal: AbortSignal.timeout(8000), headers: CABECERAS })
  if (!r.ok) throw new Error(`${url}: ${r.status}`)
  return r
}

// La og:image va en el <head>: basta el principio de la página.
const MAX_PAGINA = 200_000

/** Principio del HTML de una página. Lo que no es HTML (un PDF, un video) no se descarga: devuelve ''. */
async function inicioDePagina(url: string): Promise<string> {
  const r = await pedir(url)
  if (!r.body || !/text\/html/i.test(r.headers.get('content-type') ?? '')) {
    await r.body?.cancel()
    return ''
  }
  const lector = r.body.getReader()
  const texto = new TextDecoder()
  let html = ''
  while (html.length < MAX_PAGINA) {
    const { done, value } = await lector.read()
    if (done) break
    html += texto.decode(value, { stream: true })
  }
  await lector.cancel()
  return html.slice(0, MAX_PAGINA)
}

/** Una fuente que falla se omite; las demás llegan. */
export async function leerFuentes(): Promise<Noticia[][]> {
  const r = await Promise.allSettled(FUENTES.map(async (f) => leerFeed(await (await pedir(f.url)).text(), f)))
  return r.flatMap((x) => (x.status === 'fulfilled' ? [x.value] : []))
}

export function juntarNoticias(resultados: Noticia[][]): Noticia[] {
  const vistos = new Set<string>()
  const todas = resultados.flat().filter((n) => !vistos.has(n.enlace) && vistos.add(n.enlace))
  const ms = (n: Noticia) => (n.fecha ? Date.parse(n.fecha) : Number.MIN_SAFE_INTEGER)
  todas.sort((a, b) => ms(b) - ms(a))
  const porCategoria = CATEGORIAS_NOVEDAD.flatMap((c) => {
    const cuenta = new Map<string, number>()
    return todas
      .filter((n) => n.categoria === c.id && cuenta.set(n.fuente, (cuenta.get(n.fuente) ?? 0) + 1).get(n.fuente)! <= MAX_POR_FUENTE)
      .slice(0, MAX_POR_CATEGORIA)
  })
  // "Todas" muestra la lista completa: otra vez de la más nueva a la más vieja.
  return porCategoria.sort((a, b) => ms(b) - ms(a))
}

export function juntarEventos(resultados: Evento[][]): Evento[] {
  const vistos = new Set<string>()
  // Uno de cada tema por turno: si no, la lista de IA llena la página y la de ciberseguridad nunca se ve.
  const mezclados = Array.from({ length: Math.max(0, ...resultados.map((r) => r.length)) }, (_, i) => resultados.flatMap((r) => (i < r.length ? [r[i]] : []))).flat()
  return mezclados.filter((e) => !vistos.has(e.enlace) && vistos.add(e.enlace))
}

/** A las notas cuyo feed no trae imagen se les busca la og:image de su página; si falla, se quedan con la portada. */
export async function completarImagenes(noticias: Noticia[]): Promise<Noticia[]> {
  return Promise.all(noticias.map(async (n) => {
    if (n.imagen || !n.enlace.startsWith('https://')) return n
    try { return { ...n, imagen: imagenDePagina(await inicioDePagina(n.enlace)) } } catch { return n }
  }))
}

// Si todo falló no se guarda 1 h el vacío (ni se pisa la última lista buena): se reintenta pronto.
const VIDA = { stale: 300, revalidate: 3600, expire: 86400 }
const fijarVida = (hay: boolean) => (hay ? cacheLife(VIDA) : cacheLife('minutes'))

export async function obtenerNoticias(): Promise<Noticia[]> {
  'use cache'
  const r = await completarImagenes(juntarNoticias(await leerFuentes()))
  fijarVida(r.length > 0)
  return r
}

export async function obtenerEventosDevpost(): Promise<Evento[]> {
  'use cache'
  const r = await Promise.allSettled(URLS_DEVPOST.map(async (u) => leerDevpost(await (await pedir(u)).json())))
  const eventos = juntarEventos(r.flatMap((x) => (x.status === 'fulfilled' ? [x.value] : [])))
  fijarVida(eventos.length > 0)
  return eventos
}

export async function obtenerEventosMexico(): Promise<Evento[]> {
  'use cache'
  const r = await Promise.allSettled(URLS_GDG.map(async (u) => leerGdg(await (await pedir(u)).json())))
  const eventos = r.flatMap((x) => (x.status === 'fulfilled' ? x.value : [])).sort((a, b) => (a.inicio ?? '').localeCompare(b.inicio ?? ''))
  fijarVida(eventos.length > 0)
  return eventos
}
