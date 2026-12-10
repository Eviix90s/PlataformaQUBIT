// Solo servidor: todo lo que se puede buscar hoy. Personas y publicaciones llegarán con las cuentas.
import { clavesConArchivo, obtenerCursos } from '@/lib/contenido/cargar'
import { obtenerCursosGratis, obtenerEventosCurados } from '@/lib/novedades/contenido'
import { obtenerEventosDevpost, obtenerEventosMexico, obtenerNoticias } from '@/lib/novedades/obtener'
import type { Entrada } from './filtrar'

export async function obtenerIndice(): Promise<Entrada[]> {
  const conArchivo = clavesConArchivo()
  const cursos: Entrada[] = obtenerCursos().flatMap((c) => [
    { tipo: 'curso' as const, titulo: c.titulo, detalle: c.estado === 'activo' ? c.lema : `${c.lema} · Próximamente`, href: `/cursos/${c.id}` },
    ...c.modulos.flatMap((m) => m.lecciones
      .filter((l) => conArchivo.has(`${c.id}/${m.id}/${l.id}`))
      .map((l) => ({ tipo: 'curso' as const, titulo: l.titulo, detalle: `${c.titulo} · ${m.titulo}`, href: `/cursos/${c.id}/${m.id}/${l.id}` }))),
  ])
  const [noticias, mexico, devpost] = await Promise.all([obtenerNoticias(), obtenerEventosMexico(), obtenerEventosDevpost()])
  return [
    ...cursos,
    ...noticias.map((n) => ({ tipo: 'noticia' as const, titulo: n.titulo, detalle: n.fuente, href: n.enlace, idioma: n.idioma })),
    ...[...obtenerEventosCurados(), ...mexico, ...devpost].map((e) => ({ tipo: 'evento' as const, titulo: e.titulo, detalle: `${e.fechas} · ${e.lugar}`, href: e.enlace })),
    ...obtenerCursosGratis().map((c) => ({ tipo: 'gratis' as const, titulo: c.titulo, detalle: c.plataforma, href: c.enlace, idioma: c.idioma })),
  ]
}
