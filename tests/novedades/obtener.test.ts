import { afterEach, describe, expect, it, vi } from 'vitest'
import { FUENTES } from '@/lib/novedades/fuentes'
import { juntarEventos, juntarNoticias, leerFuentes } from '@/lib/novedades/obtener'

const item = (t: string, l: string, d?: string) => `<item><title>${t}</title><link>${l}</link>${d ? `<pubDate>${d}</pubDate>` : ''}</item>`
const rss = (...items: string[]) => `<rss><channel>${items.join('')}</channel></rss>`

afterEach(() => vi.unstubAllGlobals())

describe('leerFuentes', () => {
  it('omite fuentes que lanzan o dan 500; el resto llega', async () => {
    const fetchMock = vi.fn(async (...[url]: [string, RequestInit?]) => {
      if (url === FUENTES[0].url) throw new Error('red')
      if (url === FUENTES[1].url) return new Response('x', { status: 500 })
      return new Response(rss(item('N', `https://x.com/${encodeURIComponent(url)}`)), { status: 200 })
    })
    vi.stubGlobal('fetch', fetchMock)
    const r = await leerFuentes()
    expect(r).toHaveLength(FUENTES.length - 2)
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ headers: { 'User-Agent': 'QUBIT/1.0 (lector RSS)' } })
  })
})

describe('juntarNoticias', () => {
  const n = (i: number, categoria: 'ia' | 'linux', fecha: string | null, enlace = `https://x.com/${categoria}${i}`) =>
    ({ titulo: `t${i}`, enlace, fuente: 'f', fecha, categoria, idioma: 'es' as const })

  it('"Todas" queda de la más nueva a la más vieja aunque se agrupe por categoría', () => {
    const r = juntarNoticias([[n(1, 'ia', '2026-01-01T00:00:00.000Z'), n(2, 'linux', '2026-06-01T00:00:00.000Z'), n(3, 'ia', null), n(4, 'linux', '2026-03-01T00:00:00.000Z')]])
    expect(r.map((x) => x.titulo)).toEqual(['t2', 't4', 't1', 't3'])
  })

  it('quita repetidos, máx 6 por categoría, más nuevas primero y sin fecha al final', () => {
    const ia = Array.from({ length: 9 }, (_, i) => n(i, 'ia', `2026-12-0${i + 1}T00:00:00.000Z`))
    const r = juntarNoticias([[...ia, n(99, 'ia', null), n(100, 'ia', '2026-12-09T00:00:00.000Z', ia[0].enlace)], [n(1, 'linux', null), n(2, 'linux', '2026-01-01T00:00:00.000Z')]])
    const rIa = r.filter((x) => x.categoria === 'ia')
    expect(rIa).toHaveLength(6)
    expect(rIa[0].fecha).toBe('2026-12-09T00:00:00.000Z')
    expect(new Set(r.map((x) => x.enlace)).size).toBe(r.length)
    expect(r.filter((x) => x.categoria === 'linux').map((x) => x.fecha)).toEqual(['2026-01-01T00:00:00.000Z', null])
  })
})

describe('juntarEventos', () => {
  it('une por enlace sin repetir', () => {
    const e = (enlace: string) => ({ titulo: enlace, enlace, fechas: '', lugar: 'Online', origen: 'devpost' as const })
    expect(juntarEventos([[e('a'), e('b')], [e('b'), e('c')]]).map((x) => x.enlace)).toEqual(['a', 'b', 'c'])
  })

  it('mezcla los temas: con 7 de IA y 2 de ciberseguridad, hay ciberseguridad entre los primeros 6', () => {
    const e = (enlace: string) => ({ titulo: enlace, enlace, fechas: '', lugar: 'En línea', origen: 'devpost' as const })
    const ia = Array.from({ length: 7 }, (_, i) => e(`ia${i}`))
    const r = juntarEventos([ia, [e('c0'), e('c1')]]).map((x) => x.enlace)
    expect(r.slice(0, 6)).toEqual(['ia0', 'c0', 'ia1', 'c1', 'ia2', 'ia3'])
    expect(r).toHaveLength(9)
  })
})
