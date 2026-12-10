import { XP_LECCION, XP_MODULO, xpActividad } from "@/lib/xp";
import type { EstadoProgreso, IndiceModulos } from "./tipos";

const conDia = (dias: string[], hoy: string) =>
  dias.includes(hoy) ? dias : [...dias, hoy].sort();

export function registrarActividad(
  e: EstadoProgreso,
  a: { actividadId: string; correcto: boolean; pistasUsadas: number; hoy: string },
): EstadoProgreso {
  if (e.actividades[a.actividadId]?.correcto) return e; // ya resuelta: no duplica XP
  const xp = a.correcto ? xpActividad(a.pistasUsadas) : 0;
  return {
    ...e,
    actividades: { ...e.actividades, [a.actividadId]: { correcto: a.correcto, xp, fecha: a.hoy } },
    diasActivos: conDia(e.diasActivos, a.hoy),
  };
}

export function completarLeccion(e: EstadoProgreso, leccionKey: string, hoy: string): EstadoProgreso {
  if (e.lecciones[leccionKey]) return e;
  return { ...e, lecciones: { ...e.lecciones, [leccionKey]: hoy }, diasActivos: conDia(e.diasActivos, hoy) };
}

export function guardarReflexion(e: EstadoProgreso, actividadId: string, texto: string): EstadoProgreso {
  return { ...e, reflexiones: { ...e.reflexiones, [actividadId]: texto } };
}

const moduloCompleto = (e: EstadoProgreso, lecciones: string[]) =>
  lecciones.length > 0 && lecciones.every((l) => l in e.lecciones);

export function xpTotal(e: EstadoProgreso, indice: IndiceModulos): number {
  const deActividades = Object.values(e.actividades).reduce((s, a) => s + (a.correcto ? a.xp : 0), 0);
  const modulos = Object.values(indice).filter((ls) => moduloCompleto(e, ls)).length;
  return deActividades + Object.keys(e.lecciones).length * XP_LECCION + modulos * XP_MODULO;
}

const dia = (s: string) => Date.parse(`${s}T00:00:00Z`);
const DIA_MS = 86_400_000;

export function racha(diasActivos: string[], hoy: string): number {
  const dias = new Set(diasActivos.map(dia));
  let t = dia(hoy);
  if (!dias.has(t)) t -= DIA_MS; // sin actividad hoy: la racha aún vale si ayer hubo
  let n = 0;
  while (dias.has(t)) {
    n++;
    t -= DIA_MS;
  }
  return n;
}

export function insigniasGanadas(e: EstadoProgreso, indice: IndiceModulos, hoy: string): string[] {
  const ids = new Set<string>();
  if (Object.keys(e.lecciones).length > 0) ids.add("primera-leccion");
  if (racha(e.diasActivos, hoy) >= 3) ids.add("racha-3");
  const porCurso: Record<string, boolean> = {};
  for (const [modulo, lecciones] of Object.entries(indice)) {
    const curso = modulo.split("/")[0];
    const completo = moduloCompleto(e, lecciones);
    if (completo) ids.add("primer-modulo");
    porCurso[curso] = (porCurso[curso] ?? true) && completo;
  }
  for (const [curso, completo] of Object.entries(porCurso)) if (completo) ids.add(`curso-${curso}`);
  return [...ids].sort();
}
