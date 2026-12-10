export interface EstadoProgreso {
  version: 1;
  actividades: Record<string, { correcto: boolean; xp: number; fecha: string }>;
  lecciones: Record<string, string>; // leccionKey -> fecha de término
  reflexiones: Record<string, string>;
  diasActivos: string[]; // 'YYYY-MM-DD', sin repetir, ordenados
  insignias: string[];
}

export type IndiceModulos = Record<string, string[]>; // 'cursoId/moduloId' -> leccionKeys

export const ESTADO_VACIO: EstadoProgreso = Object.freeze({
  version: 1,
  actividades: Object.freeze({}),
  lecciones: Object.freeze({}),
  reflexiones: Object.freeze({}),
  diasActivos: Object.freeze([]) as unknown as string[],
  insignias: Object.freeze([]) as unknown as string[],
}) as EstadoProgreso;

export interface AlmacenProgreso {
  leer(): EstadoProgreso;
  guardar(e: EstadoProgreso): void;
}
