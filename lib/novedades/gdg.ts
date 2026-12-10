import { z } from 'zod'
import type { Evento } from './tipos'

const esquemaItem = z.object({
  title: z.string().min(1),
  url: z.url({ protocol: /^https$/ }),
  start_date: z.iso.datetime({ offset: true }),
  city: z.string().nullish().catch(null),
  cropped_picture_url: z.string().nullish().catch(null),
  chapter: z.object({ country: z.string(), title: z.string() }),
})

const FECHA = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Mexico_City' })

/** Eventos de los GDG de México que aún no empiezan, del más próximo al más lejano. */
export function leerGdg(json: unknown, ahora = Date.now()): Evento[] {
  const lista = (json as { results?: unknown } | null)?.results
  if (!Array.isArray(lista)) return []
  return lista
    .flatMap((x) => {
      const r = esquemaItem.safeParse(x)
      if (!r.success || r.data.chapter.country !== 'MX' || Date.parse(r.data.start_date) < ahora) return []
      const e = r.data
      const imagen = e.cropped_picture_url && /^https:\/\/\S+$/.test(e.cropped_picture_url) ? e.cropped_picture_url : null
      return [{ titulo: e.title, enlace: e.url, fechas: FECHA.format(new Date(e.start_date)), lugar: [e.city, e.chapter.title].filter(Boolean).join(' · '), origen: 'gdg' as const, inicio: e.start_date, imagen }]
    })
    .sort((a, b) => Date.parse(a.inicio) - Date.parse(b.inicio))
}
