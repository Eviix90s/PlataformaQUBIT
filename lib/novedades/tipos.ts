export type CategoriaNovedad = 'ia' | 'ciberseguridad' | 'automatizacion' | 'linux'

export interface Noticia {
  titulo: string
  enlace: string
  fuente: string
  fecha: string | null
  categoria: CategoriaNovedad
  idioma: 'es' | 'en'
  imagen: string | null
}

export interface Evento {
  titulo: string
  enlace: string
  fechas: string
  lugar: string
  origen: 'devpost' | 'curado' | 'gdg'
  inicio?: string
  imagen: string | null
}

export const CATEGORIAS_NOVEDAD: { id: CategoriaNovedad; nombre: string }[] = [
  { id: 'ia', nombre: 'IA Generativa' },
  { id: 'ciberseguridad', nombre: 'Ciberseguridad' },
  { id: 'automatizacion', nombre: 'Automatización' },
  { id: 'linux', nombre: 'Linux' },
]
