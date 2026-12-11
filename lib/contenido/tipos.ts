export type CursoId = 'primeros-pasos' | 'ia-generativa' | 'ciberseguridad' | 'linux' | 'automatizacion'
export interface LeccionResumen { id: string; titulo: string; minutos: number }
export interface Modulo { id: string; num: string; titulo: string; descripcion: string; lecciones: LeccionResumen[] }
export interface Curso { id: CursoId; titulo: string; lema: string; descripcion: string; estado: 'activo' | 'pronto'; objetivos: string[]; modulos: Modulo[] }
export type Bloque =
  | { discriminant: 'texto';          value: { id: string; markdown: string } }
  | { discriminant: 'gancho';         value: { id: string; pregunta: string } }
  | { discriminant: 'aula';           value: { id: string; idea: string } }
  | { discriminant: 'video';          value: { id: string; titulo: string; url: string } }
  | { discriminant: 'imagen';         value: { id: string; src: string; alt: string; pie: string } } // captura de la plataforma, en public/
  | { discriminant: 'opcionMultiple'; value: { id: string; pregunta: string; opciones: { texto: string; correcta: boolean; retro: string }[] } }
  | { discriminant: 'verdaderoFalso'; value: { id: string; tarjetas: { afirmacion: string; verdadera: boolean; retro: string }[] } }
  | { discriminant: 'ordenar';        value: { id: string; instruccion: string; pasos: string[]; retro: string } } // pasos en orden correcto
  | { discriminant: 'relacionar';     value: { id: string; instruccion: string; pares: { izquierda: string; derecha: string }[]; retro: string } }
  | { discriminant: 'completar';      value: { id: string; texto: string; opciones: string[]; retro: string } } // huecos [[respuesta]]
  | { discriminant: 'acertijo';       value: { id: string; enigma: string; respuestas: string[]; pistas: string[]; retro: string } }
  | { discriminant: 'phishing';       value: { id: string; correos: { remitente: string; asunto: string; cuerpo: string; esPhishing: boolean; senales: string[] }[] } }
  | { discriminant: 'terminal';       value: { id: string; objetivo: string; pasos: { comando: string; salida: string; pista: string }[] } }
  | { discriminant: 'comparador';     value: { id: string; pregunta: string; a: { prompt: string; respuesta: string }; b: { prompt: string; respuesta: string }; mejor: 'a' | 'b'; retro: string } }
  | { discriminant: 'reflexion';      value: { id: string; pregunta: string } }
export type ValorDe<K extends Bloque['discriminant']> = Extract<Bloque, { discriminant: K }>['value']
export type TipoSimple = 'texto' | 'gancho' | 'aula' | 'video' | 'imagen' // sin interacción: se pintan en el servidor
export type TipoActividad = Exclude<Bloque['discriminant'], TipoSimple>
export interface Leccion extends LeccionResumen { cursoId: CursoId; moduloId: string; bloques: Bloque[] }

// Record exhaustivo: si falta o sobra un tipo de actividad, no compila.
const ACTIVIDADES: Record<TipoActividad, true> = {
  opcionMultiple: true, verdaderoFalso: true, ordenar: true, relacionar: true, completar: true,
  acertijo: true, phishing: true, terminal: true, comparador: true, reflexion: true,
}
export const TIPOS_ACTIVIDAD = Object.keys(ACTIVIDADES) as TipoActividad[]
export const esActividad = (t: string): t is TipoActividad => Object.hasOwn(ACTIVIDADES, t)
