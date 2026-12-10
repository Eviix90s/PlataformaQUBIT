export const XP_LECCION = 50;
export const XP_MODULO = 100;
export const XP_ACTIVIDAD = 10;
export const PENALIZACION_PISTA = 3;
export const NIVELES = [0, 150, 400, 700, 1050, 1450, 1950] as const;

export function xpActividad(pistasUsadas: number): number {
  return Math.max(XP_ACTIVIDAD - PENALIZACION_PISTA * pistasUsadas, 1);
}

export function nivelDe(xp: number): { nivel: number; base: number; siguiente: number | null; pct: number } {
  const umbrales: readonly number[] = NIVELES;
  const i = umbrales.reduce((acc, umbral, idx) => (umbral <= xp ? idx : acc), 0);
  const base = umbrales[i] ?? 0;
  const siguiente = umbrales[i + 1] ?? null;
  const pct = siguiente === null ? 100 : Math.round(((xp - base) / (siguiente - base)) * 100);
  return { nivel: i + 1, base, siguiente, pct };
}
