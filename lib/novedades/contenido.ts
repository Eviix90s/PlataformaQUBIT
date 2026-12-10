// Solo servidor: contenido propio de /novedades (YAML en content/novedades/), validado con zod.
import { join } from 'node:path'
import { z } from 'zod'
import { leer } from '@/lib/contenido/cargar'
import type { CategoriaNovedad, Evento } from './tipos'

const RAIZ = join(process.cwd(), 'content', 'novedades')
const fecha = z.iso.date('debe ser una fecha real YYYY-MM-DD')
const https = z.string().regex(/^https:\/\//, 'debe empezar con https://')
const imagenEvento = https.regex(/^\S+$/, 'sin espacios')
const categoria = z.enum(['ia', 'ciberseguridad', 'automatizacion', 'linux']) satisfies z.ZodType<CategoriaNovedad>

const esquemaDestacado = z.object({
  id: z.string().min(1),
  tipo: z.enum(['aviso', 'evento', 'curso']),
  titulo: z.string().min(1),
  resumen: z.string().min(1).max(160),
  fecha,
  categoria: categoria.optional(),
  // Se pinta como href: ruta interna o https con dominio. Sin espacios ni tabs: el navegador los quita y "/\t/x" se volvería "//x" (otro sitio).
  enlace: z.string().regex(/^(\/(?![/\\])\S*|https:\/\/\S+)$/, 'debe ser una ruta interna (/...) o empezar con https://').optional(),
  textoEnlace: z.string().min(1).optional(),
  imagen: z.string().regex(/^(\/novedades\/[\w./-]+\.(png|jpe?g|webp|avif)|https:\/\/\S+)$/, 'debe ser /novedades/archivo.png|jpg|webp|avif o https://').optional(),
}).strict()

const esquemaEvento = z.object({
  titulo: z.string().min(1),
  enlace: https,
  inicio: fecha,
  fechas: z.string().min(1),
  lugar: z.string().min(1),
  organizador: z.string().min(1),
  imagen: imagenEvento.optional(),
}).strict()

const esquemaCursoGratis = z.object({
  titulo: z.string().min(1),
  plataforma: z.string().min(1),
  idioma: z.enum(['es', 'en']),
  enlace: https,
  categoria,
  logo: https.optional(),
}).strict()

export type Destacado = z.infer<typeof esquemaDestacado>
export type CursoGratis = z.infer<typeof esquemaCursoGratis>

// El archivo es parámetro solo para pruebas.
export function obtenerDestacados(archivo = join(RAIZ, 'destacados.yaml')): Destacado[] {
  return leer(archivo, z.array(esquemaDestacado))
}

export function obtenerEventosCurados(archivo = join(RAIZ, 'eventos.yaml')): Evento[] {
  return leer(archivo, z.array(esquemaEvento)).map((e) => ({ titulo: e.titulo, enlace: e.enlace, fechas: e.fechas, lugar: e.lugar, inicio: e.inicio, origen: 'curado' as const, imagen: e.imagen ?? null }))
}

export function obtenerCursosGratis(archivo = join(RAIZ, 'cursos-gratis.yaml')): CursoGratis[] {
  return leer(archivo, z.array(esquemaCursoGratis))
}
