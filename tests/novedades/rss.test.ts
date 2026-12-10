import { describe, expect, it } from 'vitest'
import { leerDevpost } from '@/lib/novedades/devpost'
import { leerFeed } from '@/lib/novedades/rss'

const fuente = { nombre: 'Blog', categoria: 'ia' as const, idioma: 'es' as const }
const rss = (items: string) => `<?xml version="1.0"?><rss><channel>${items}</channel></rss>`

describe('leerFeed', () => {
  it('RSS con CDATA y entidades da el titular limpio', () => {
    const [n] = leerFeed(rss(`<item><title><![CDATA[IA & robots]]></title><link>https://a.com/1</link><pubDate>Wed, 09 Dec 2026 10:00:00 GMT</pubDate></item>
      <item><title>Uno &amp; dos</title><link>https://a.com/2</link></item>`), fuente)
    expect(n).toEqual({ titulo: 'IA & robots', enlace: 'https://a.com/1', fuente: 'Blog', fecha: '2026-12-09T10:00:00.000Z', categoria: 'ia', idioma: 'es' })
    expect(leerFeed(rss(`<item><title>Uno &amp; dos</title><link>https://a.com/2</link></item>`), fuente)[0].titulo).toBe('Uno & dos')
  })

  it('Atom toma el enlace de href', () => {
    const xml = `<feed><entry><title>Hola</title><link rel="alternate" href="https://b.com/x"/><updated>2026-12-01T00:00:00Z</updated></entry></feed>`
    expect(leerFeed(xml, fuente)[0]).toMatchObject({ titulo: 'Hola', enlace: 'https://b.com/x', fecha: '2026-12-01T00:00:00.000Z' })
  })

  it('Google Noticias: separa " - Fuente"', () => {
    const [n] = leerFeed(rss(`<item><title>Título - El Universal</title><link>https://g.com/1</link></item>`), { ...fuente, esGoogleNoticias: true })
    expect(n).toMatchObject({ titulo: 'Título', fuente: 'El Universal' })
  })

  it('feed que no es de Google conserva titular y fuente propios', () => {
    const [n] = leerFeed(rss(`<item><title>GPT-5 - Review - Part 2</title><link>https://a.com/1</link></item>`), fuente)
    expect(n).toMatchObject({ titulo: 'GPT-5 - Review - Part 2', fuente: 'Blog' })
  })

  it('Atom prefiere rel alternate sobre otros enlaces', () => {
    const xml = `<feed><entry><title>Hola</title><link rel="replies" href="https://b.com/comentarios"/><link rel="alternate" href="https://b.com/x"/></entry></feed>`
    expect(leerFeed(xml, fuente)[0].enlace).toBe('https://b.com/x')
  })

  it('entidad numérica fuera de rango no rompe el feed', () => {
    const [n] = leerFeed(rss(`<item><title>Hola &#99999999; mundo</title><link>https://a.com/1</link></item>`), fuente)
    expect(n.titulo).toBe('Hola &#99999999; mundo')
  })

  it('descarta items sin enlace http(s) y da null con fecha inválida', () => {
    const r = leerFeed(rss(`<item><title>Sin</title></item><item><title>Raro</title><link>javascript:x</link></item>
      <item><title>Mala</title><link>https://a.com/3</link><pubDate>ayer</pubDate></item>`), fuente)
    expect(r).toHaveLength(1)
    expect(r[0].fecha).toBeNull()
  })
})

describe('enlace con CDATA', () => {
  it('un <link href> dentro de CDATA no pisa el <link> real del item', () => {
    const [n] = leerFeed(rss(`<item><title>T</title><link>https://a.com/real</link><content:encoded><![CDATA[<link rel="stylesheet" href="https://cdn.com/a.css">]]></content:encoded></item>`), fuente)
    expect(n.enlace).toBe('https://a.com/real')
  })
})

describe('leerDevpost', () => {
  it('solo en línea y con el lugar en español', () => {
    const h = (title: string, location: string) => ({ title, url: `https://${title}.devpost.com`, submission_period_dates: 'x', displayed_location: { location } })
    const r = leerDevpost({ hackathons: [h('a', 'Online'), h('b', 'Berlin, Germany'), h('c', 'online')] })
    expect(r.map((e) => [e.titulo, e.lugar])).toEqual([['a', 'En línea'], ['c', 'En línea']])
  })

  it('lee hackatones y tolera formas inválidas', () => {
    const json = { hackathons: [
      { title: 'A', url: 'https://a.devpost.com', submission_period_dates: 'Oct 27 - Dec 22, 2026', displayed_location: { location: 'Online' } },
      { title: 'B', url: 'https://b.devpost.com', submission_period_dates: 'Nov 1 - Dec 1, 2026', displayed_location: { location: 'Online' } },
    ] }
    const r = leerDevpost(json)
    expect(r).toHaveLength(2)
    expect(r[0]).toEqual({ titulo: 'A', enlace: 'https://a.devpost.com', fechas: 'Oct 27 - Dec 22, 2026', lugar: 'En línea', origen: 'devpost' })
    expect(leerDevpost({})).toEqual([])
    expect(leerDevpost(null)).toEqual([])
  })

  it('conserva los válidos y descarta un item malo o con url no http(s)', () => {
    const ok = { title: 'A', url: 'https://a.devpost.com', submission_period_dates: 'x', displayed_location: { location: 'Online' } }
    const r = leerDevpost({ hackathons: [ok, { ...ok, displayed_location: null }, { ...ok, url: 'javascript:alert(1)' }, { ...ok, title: 'B' }] })
    expect(r.map((e) => e.titulo)).toEqual(['A', 'B'])
  })
})
