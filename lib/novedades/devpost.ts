import { z } from 'zod'
import type { Evento } from './tipos'

const esquemaItem = z.object({
  title: z.string(),
  url: z.url({ protocol: /^https?$/ }),
  submission_period_dates: z.string(),
  displayed_location: z.object({ location: z.string() }),
  // Una miniatura con otra forma no tira el hackatón: solo se queda sin imagen.
  thumbnail_url: z.string().nullish().catch(null),
})

// Devpost da URLs sin protocolo (//cdn…): se completan con https; lo que no acabe en https se descarta.
function imagenHttps(t: string | null | undefined): string | null {
  const u = t?.startsWith('//') ? `https:${t}` : t
  return u && /^https:\/\/\S+$/.test(u) ? u : null
}

export function leerDevpost(json: unknown): Evento[] {
  const lista = (json as { hackathons?: unknown } | null)?.hackathons
  if (!Array.isArray(lista)) return []
  // Un item con otra forma se omite sin tirar los demás.
  return lista.flatMap((x) => {
    const r = esquemaItem.safeParse(x)
    if (!r.success) return []
    const h = r.data
    // Solo en línea: un taller presencial en otro país no le sirve a quien consulta desde el campus.
    if (!/online/i.test(h.displayed_location.location)) return []
    return [{ titulo: h.title, enlace: h.url, fechas: h.submission_period_dates, lugar: /^online$/i.test(h.displayed_location.location.trim()) ? 'En línea' : h.displayed_location.location, origen: 'devpost' as const, imagen: imagenHttps(h.thumbnail_url) }]
  })
}
