import { z } from 'zod'
import type { Bloque, Curso } from './tipos'

const s = z.string().min(1)
const id = s
const MAX_PALABRAS = 150

const contarPalabras = (t: string) => t.split(/\s+/).filter(Boolean).length

const bloque = z.discriminatedUnion('discriminant', [
  z.object({ discriminant: z.literal('texto'), value: z.object({
    id, markdown: s.refine((t) => contarPalabras(t) <= MAX_PALABRAS, `el texto supera ${MAX_PALABRAS} palabras`),
  }) }),
  z.object({ discriminant: z.literal('gancho'), value: z.object({ id, pregunta: s }) }),
  z.object({ discriminant: z.literal('aula'), value: z.object({ id, idea: s }) }),
  // Solo https: la URL va al src de un iframe (javascript: o data: ejecutarían código en la página).
  z.object({ discriminant: z.literal('video'), value: z.object({ id, titulo: s, url: z.url({ protocol: /^https$/ }) }) }),
  // Solo archivos propios de public/: la ruta va a un src; alt describe la captura y pie la explica.
  z.object({ discriminant: z.literal('imagen'), value: z.object({ id, src: z.string().regex(/^\/[\w/-]+\.(webp|png|jpe?g)$/, 'debe ser una ruta de public/, como /primeros-pasos/barra.webp'), alt: s, pie: s }) }),
  z.object({ discriminant: z.literal('opcionMultiple'), value: z.object({
    id, pregunta: s,
    opciones: z.array(z.object({ texto: s, correcta: z.boolean(), retro: s })).min(2)
      .refine((o) => o.some((x) => x.correcta), 'ninguna opción está marcada como correcta'),
  }) }),
  z.object({ discriminant: z.literal('verdaderoFalso'), value: z.object({
    id, tarjetas: z.array(z.object({ afirmacion: s, verdadera: z.boolean(), retro: s })).min(1),
  }) }),
  z.object({ discriminant: z.literal('ordenar'), value: z.object({
    id, instruccion: s, pasos: z.array(s).min(2), retro: s,
  }) }),
  // Relacionar califica por posición: un texto repetido en un lado haría injusta la calificación.
  z.object({ discriminant: z.literal('relacionar'), value: z.object({
    id, instruccion: s, pares: z.array(z.object({ izquierda: s, derecha: s })).min(2), retro: s,
  }).superRefine((v, ctx) => {
    for (const lado of ['izquierda', 'derecha'] as const) {
      const textos = v.pares.map((p) => p[lado].trim())
      const rep = textos.find((t, i) => textos.indexOf(t) !== i)
      if (rep !== undefined) ctx.addIssue({ code: 'custom', path: ['pares'], message: `relacionar "${v.id}": ${lado} repetida "${rep}"` })
    }
  }) }),
  // Cada [[respuesta]] debe estar en opciones (sin espacios sobrantes, como al calificar); si no, nunca se resolvería.
  z.object({ discriminant: z.literal('completar'), value: z.object({
    id, texto: s.refine((t) => /\[\[.+?\]\]/.test(t), 'el texto no tiene huecos [[respuesta]]'),
    opciones: z.array(s).min(1), retro: s,
  }).superRefine((v, ctx) => {
    const banco = v.opciones.map((o) => o.trim())
    for (const [, r] of v.texto.matchAll(/\[\[(.+?)\]\]/g)) {
      const i = banco.indexOf(r.trim())
      if (i < 0) ctx.addIssue({ code: 'custom', path: ['opciones'], message: `completar "${v.id}": la respuesta "${r.trim()}" no está en opciones` })
      else banco.splice(i, 1) // cada opción cubre un solo hueco
    }
  }) }),
  z.object({ discriminant: z.literal('acertijo'), value: z.object({
    id, enigma: s, respuestas: z.array(s).min(1), pistas: z.array(s), retro: s,
  }) }),
  // Tras comprobar se muestran las señales: un correo de phishing sin ellas no enseña por qué lo era.
  z.object({ discriminant: z.literal('phishing'), value: z.object({
    id, correos: z.array(z.object({
      remitente: s, asunto: s, cuerpo: s, esPhishing: z.boolean(), senales: z.array(s),
    })).min(1),
  }).superRefine((v, ctx) => v.correos.forEach((c, i) => {
    if (c.esPhishing && c.senales.length === 0) {
      ctx.addIssue({ code: 'custom', path: ['correos', i, 'senales'], message: `phishing "${v.id}": el correo "${c.asunto}" es phishing y no tiene senales` })
    }
  })) }),
  // La terminal compara sin espacios sobrantes: un comando de puros espacios nunca se podría escribir.
  z.object({ discriminant: z.literal('terminal'), value: z.object({
    id, objetivo: s, pasos: z.array(z.object({ comando: s, salida: z.string(), pista: s })).min(1, 'la terminal necesita al menos un paso'),
  }).superRefine((v, ctx) => v.pasos.forEach((p, i) => {
    if (!p.comando.trim()) ctx.addIssue({ code: 'custom', path: ['pasos', i, 'comando'], message: `terminal "${v.id}": el paso ${i + 1} no tiene comando` })
  })) }),
  z.object({ discriminant: z.literal('comparador'), value: z.object({
    id, pregunta: s, a: z.object({ prompt: s, respuesta: s }), b: z.object({ prompt: s, respuesta: s }),
    mejor: z.enum(['a', 'b']), retro: s,
  }) }),
  z.object({ discriminant: z.literal('reflexion'), value: z.object({ id, pregunta: s }) }),
])

// El archivo de lección solo trae bloques; título, minutos e ids vienen de curso.yaml y de la ruta.
export const esquemaLeccion = z.object({
  bloques: z.array(bloque).min(1).superRefine((bs, ctx) => {
    const vistos = new Set<string>()
    bs.forEach((b, i) => {
      if (vistos.has(b.value.id)) {
        ctx.addIssue({ code: 'custom', path: [i, 'value', 'id'], message: `id de bloque repetido: "${b.value.id}"` })
      }
      vistos.add(b.value.id)
    })
  }),
}) satisfies z.ZodType<{ bloques: Bloque[] }, unknown>

export const esquemaCurso = z.object({
  id: z.enum(['primeros-pasos', 'ia-generativa', 'ciberseguridad', 'linux', 'automatizacion']),
  titulo: s, lema: s, descripcion: s,
  estado: z.enum(['activo', 'pronto']),
  objetivos: z.array(s).min(1),
  modulos: z.array(z.object({
    id, num: s, titulo: s, descripcion: s,
    lecciones: z.array(z.object({ id, titulo: s, minutos: z.number().int().positive() })),
  })).min(1),
}).superRefine((c, ctx) => {
  const dup = (ids: string[], path: (string | number)[], que: string) => {
    const vistos = new Set<string>()
    for (const x of ids) {
      if (vistos.has(x)) ctx.addIssue({ code: 'custom', path, message: `${que} repetido: "${x}"` })
      vistos.add(x)
    }
  }
  dup(c.modulos.map((m) => m.id), ['modulos'], 'id de módulo')
  c.modulos.forEach((m, i) => dup(m.lecciones.map((l) => l.id), ['modulos', i, 'lecciones'], 'id de lección'))
}) satisfies z.ZodType<Curso, unknown>
