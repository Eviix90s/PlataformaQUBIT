// Solo servidor: lee YAML de disco y lo valida. Sin React ni APIs dinámicas de Next.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'
import type { z } from 'zod'
import type { IndiceModulos } from '@/lib/progreso/tipos'
import { esquemaCurso, esquemaLeccion } from './esquema'
import type { Curso, CursoId, Leccion } from './tipos'

const RAIZ = join(process.cwd(), 'content', 'cursos')
// Primeros pasos va primero: es la puerta de entrada (recomendado, no obligatorio).
const ORDEN: CursoId[] = ['primeros-pasos', 'ia-generativa', 'ciberseguridad', 'linux', 'automatizacion']

export function leer<T extends z.ZodType>(archivo: string, esquema: T): z.infer<T> {
  let datos: unknown
  try {
    datos = parse(readFileSync(archivo, 'utf8'))
  } catch (e) {
    throw new Error(`Contenido inválido en ${archivo}
  ${(e as Error).message}`)
  }
  const r = esquema.safeParse(datos)
  if (!r.success) {
    const detalle = r.error.issues.map((i) => `  - ${i.path.join('.') || '(raíz)'}: ${i.message}`).join('\n')
    throw new Error(`Contenido inválido en ${archivo}\n${detalle}`)
  }
  return r.data
}

export function obtenerCurso(id: CursoId, raiz = RAIZ): Curso {
  const archivo = join(raiz, id, 'curso.yaml')
  const curso = leer(archivo, esquemaCurso)
  if (curso.id !== id) throw new Error(`Contenido inválido en ${archivo}
  id "${curso.id}" no coincide con la carpeta "${id}"`)
  return curso
}

// Los cursos ausentes se omiten aquí; validarContenido() exige que existan todos.
export function obtenerCursos(raiz = RAIZ): Curso[] {
  return ORDEN.filter((id) => existsSync(join(raiz, id, 'curso.yaml'))).map((id) => obtenerCurso(id, raiz))
}

export function obtenerLeccion(cursoId: CursoId, moduloId: string, leccionId: string, raiz = RAIZ): Leccion {
  const archivo = join(raiz, cursoId, moduloId, `${leccionId}.yaml`)
  const resumen = obtenerCurso(cursoId, raiz).modulos.find((m) => m.id === moduloId)?.lecciones.find((l) => l.id === leccionId)
  if (!resumen) throw new Error(`Lección huérfana: ${archivo} no tiene entrada en ${join(raiz, cursoId, 'curso.yaml')}`)
  return { ...resumen, cursoId, moduloId, bloques: leer(archivo, esquemaLeccion).bloques as Leccion['bloques'] }
}

export function rutasDeLecciones(raiz = RAIZ) {
  return obtenerCursos(raiz).flatMap((c) => c.modulos.flatMap((m) => m.lecciones
    .filter((l) => existsSync(join(raiz, c.id, m.id, `${l.id}.yaml`)))
    .map((l) => ({ cursoId: c.id, moduloId: m.id, leccionId: l.id }))))
}

/** leccionKeys ('curso/modulo/leccion') que ya tienen archivo de contenido. */
export function clavesConArchivo(raiz = RAIZ): Set<string> {
  return new Set(rutasDeLecciones(raiz).map((r) => `${r.cursoId}/${r.moduloId}/${r.leccionId}`))
}

export function indiceModulos(raiz = RAIZ): IndiceModulos {
  const indice: IndiceModulos = {}
  for (const c of obtenerCursos(raiz)) {
    for (const m of c.modulos) indice[`${c.id}/${m.id}`] = m.lecciones.map((l) => `${c.id}/${m.id}/${l.id}`)
  }
  return indice
}

/** Valida todo el contenido; lanza un error que nombra cada archivo defectuoso (huérfanos incluidos). */
export function validarContenido(raiz = RAIZ): void {
  const errores: string[] = []
  const probar = (f: () => unknown) => { try { f() } catch (e) { errores.push((e as Error).message) } }
  for (const id of ORDEN) {
    const curso = join(raiz, id, 'curso.yaml')
    if (!existsSync(curso)) { errores.push(`Falta ${curso}`); continue }
    probar(() => obtenerCurso(id, raiz))
    for (const m of readdirSync(join(/*turbopackIgnore: true*/ raiz, id), { withFileTypes: true }).filter((d) => d.isDirectory())) {
      for (const f of readdirSync(join(/*turbopackIgnore: true*/ raiz, id, m.name)).filter((n) => n.endsWith('.yaml'))) {
        probar(() => obtenerLeccion(id, m.name, f.slice(0, -'.yaml'.length), raiz))
      }
    }
  }
  if (errores.length) throw new Error(errores.join('\n\n'))
}
