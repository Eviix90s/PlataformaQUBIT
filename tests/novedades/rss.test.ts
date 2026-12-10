import { describe, expect, it } from 'vitest'
import { leerDevpost } from '@/lib/novedades/devpost'
import { leerFeed, imagenDePagina } from '@/lib/novedades/rss'
import { leerGdg } from '@/lib/novedades/gdg'

const fuente = { nombre: 'Blog', categoria: 'ia' as const, idioma: 'es' as const }
const rss = (items: string) => `<?xml version="1.0"?><rss><channel>${items}</channel></rss>`

describe('leerFeed', () => {
  it('RSS con CDATA y entidades da el titular limpio', () => {
    const [n] = leerFeed(rss(`<item><title><![CDATA[IA & robots]]></title><link>https://a.com/1</link><pubDate>Wed, 09 Dec 2026 10:00:00 GMT</pubDate></item>
      <item><title>Uno &amp; dos</title><link>https://a.com/2</link></item>`), fuente)
    expect(n).toEqual({ titulo: 'IA & robots', enlace: 'https://a.com/1', fuente: 'Blog', fecha: '2026-12-09T10:00:00.000Z', categoria: 'ia', idioma: 'es', imagen: null })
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
    expect(r[0]).toEqual({ titulo: 'A', enlace: 'https://a.devpost.com', fechas: 'Oct 27 - Dec 22, 2026', lugar: 'En línea', origen: 'devpost', imagen: null })
    expect(leerDevpost({})).toEqual([])
    expect(leerDevpost(null)).toEqual([])
  })

  it('conserva los válidos y descarta un item malo o con url no http(s)', () => {
    const ok = { title: 'A', url: 'https://a.devpost.com', submission_period_dates: 'x', displayed_location: { location: 'Online' } }
    const r = leerDevpost({ hackathons: [ok, { ...ok, displayed_location: null }, { ...ok, url: 'javascript:alert(1)' }, { ...ok, title: 'B' }] })
    expect(r.map((e) => e.titulo)).toEqual(['A', 'B'])
  })
})

describe('imagen de noticias', () => {
  const img = (extra: string) => leerFeed(rss(`<item><title>T</title><link>https://a.com/1</link>${extra}</item>`), fuente)[0].imagen
  it('media:content, media:thumbnail y enclosure de imagen', () => {
    expect(img('<media:content url="https://i.com/a.jpg?x=1&amp;y=2" medium="image"/>')).toBe('https://i.com/a.jpg?x=1&y=2')
    expect(img('<media:thumbnail url="https://i.com/t.jpg"/>')).toBe('https://i.com/t.jpg')
    expect(img('<enclosure url="https://i.com/e.png" type="image/png"/>')).toBe('https://i.com/e.png')
  })
  it('img dentro de CDATA de content:encoded', () => {
    expect(img('<content:encoded><![CDATA[<p><img src="https://i.com/c.jpg" alt="x"></p>]]></content:encoded>')).toBe('https://i.com/c.jpg')
  })
  it('http, javascript y enclosure de audio dan null', () => {
    expect(img('<media:content url="http://i.com/a.jpg" medium="image"/>')).toBeNull()
    expect(img('<content:encoded><![CDATA[<img src="javascript:x">]]></content:encoded>')).toBeNull()
    expect(img('<enclosure url="https://i.com/a.mp3" type="audio/mpeg"/>')).toBeNull()
  })
})

describe('imagen de Devpost', () => {
  const h = (extra: object) => ({ title: 'A', url: 'https://a.devpost.com', submission_period_dates: 'x', displayed_location: { location: 'Online' }, ...extra })
  it('// pasa a https y lo no https da null', () => {
    const r = leerDevpost({ hackathons: [h({ thumbnail_url: '//d1.cloudfront.net/x.png' }), h({ thumbnail_url: 'http://d1.com/x.png' }), h({})] })
    expect(r.map((e) => e.imagen)).toEqual(['https://d1.cloudfront.net/x.png', null, null])
  })
  it('una thumbnail_url que no es texto deja imagen null sin tirar el hackatón', () => {
    const r = leerDevpost({ hackathons: [h({ thumbnail_url: 42 }), h({ thumbnail_url: { url: 'https://x.com/a.png' } })] })
    expect(r.map((e) => [e.titulo, e.imagen])).toEqual([['A', null], ['A', null]])
  })
})

describe('imagenDePagina', () => {
  it('lee og:image en cualquier orden de atributos y descarta lo que no es https', () => {
    expect(imagenDePagina('<meta property="og:image" content="https://a.com/i.png">')).toBe('https://a.com/i.png')
    expect(imagenDePagina("<meta content='https://a.com/i.png?a=1&amp;b=2' name='twitter:image' />")).toBe('https://a.com/i.png?a=1&b=2')
    expect(imagenDePagina('<meta property="og:image" content="javascript:alert(1)">')).toBeNull()
    expect(imagenDePagina('<p>sin meta</p>')).toBeNull()
  })
})

describe('leerGdg', () => {
  const ev = (o: object) => ({ title: 'DevFest', url: 'https://gdg.community.dev/e/1', start_date: '2026-12-18T12:30:00-07:00', city: 'Tepic', cropped_picture_url: 'https://img.com/e.png', chapter: { country: 'MX', title: 'GDG Tepic' }, ...o })
  const ahora = Date.parse('2026-12-10T00:00:00Z')
  it('solo México y solo eventos que no han empezado, del más próximo al más lejano', () => {
    const r = leerGdg({ results: [ev({ title: 'B', start_date: '2027-01-05T10:00:00-06:00' }), ev({ title: 'A' }), ev({ title: 'US', chapter: { country: 'US', title: 'GDG Miami' } }), ev({ title: 'Pasado', start_date: '2026-12-01T10:00:00-06:00' }), { title: 'roto' }] }, ahora)
    expect(r.map((e) => e.titulo)).toEqual(['A', 'B'])
    expect(r[0]).toMatchObject({ fechas: '18 de diciembre de 2026', lugar: 'Tepic · GDG Tepic', origen: 'gdg', imagen: 'https://img.com/e.png' })
  })
  it('sin ciudad ni imagen válida sigue saliendo; una respuesta con otra forma da lista vacía', () => {
    expect(leerGdg({ results: [ev({ city: null, cropped_picture_url: 'http://img.com/e.png' })] }, ahora)[0]).toMatchObject({ lugar: 'GDG Tepic', imagen: null })
    expect(leerGdg({ error: 'x' }, ahora)).toEqual([])
  })
})
