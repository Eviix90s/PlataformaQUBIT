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

export const PROTECTORES_MES = 3;
const esFinDeSemana = (t: number) => [0, 6].includes(new Date(t).getUTCDay());

/**
 * Racha con protectores: si un día no hubo estudio y hay racha que cuidar, se gasta solo un protector (3 por mes
 * calendario) y la racha sigue; el día protegido no suma. Sin protectores, la racha vuelve a cero.
 * Hoy sin actividad todavía no cuenta como falta: el día no ha terminado.
 * Sábado y domingo son opcionales: estudiar suma, pero no hacerlo ni rompe la racha ni gasta protector.
 */
export function estadoRacha(diasActivos: string[], hoy: string): { racha: number; mejor: number; usados: number; protegidos: string[] } {
  const dias = new Set(diasActivos.map(dia));
  const fin = dia(hoy);
  const porMes = new Map<string, number>();
  const protegidos: string[] = [];
  let n = 0;
  let mejor = 0;
  // Hacia adelante desde el primer día: así los protectores se gastan en el orden en que pasaron las faltas.
  for (let t = Math.min(...dias); t <= fin; t += DIA_MS) {
    if (dias.has(t)) {
      mejor = Math.max(mejor, ++n);
      continue;
    }
    if (t === fin) break;
    if (esFinDeSemana(t)) continue;
    const fecha = new Date(t).toISOString().slice(0, 10);
    const mes = fecha.slice(0, 7);
    const usados = porMes.get(mes) ?? 0;
    if (n > 0 && usados < PROTECTORES_MES) {
      porMes.set(mes, usados + 1);
      protegidos.push(fecha);
    } else n = 0;
  }
  return { racha: n, mejor, usados: porMes.get(hoy.slice(0, 7)) ?? 0, protegidos };
}

export const racha = (diasActivos: string[], hoy: string) => estadoRacha(diasActivos, hoy).racha;

export function insigniasGanadas(e: EstadoProgreso, indice: IndiceModulos, hoy: string): string[] {
  // Una insignia de racha ya ganada se conserva aunque la racha se pierda después: un logro no se quita.
  const ids = new Set<string>(e.insignias.filter((i) => i.startsWith("racha-")));
  if (Object.keys(e.lecciones).length > 0) ids.add("primera-leccion");
  if (Object.keys(e.lecciones).length >= 5) ids.add("cinco-lecciones");
  if (Object.values(e.actividades).filter((a) => a.correcto).length >= 10) ids.add("diez-aciertos");
  if (racha(e.diasActivos, hoy) >= 3) ids.add("racha-3");
  if (racha(e.diasActivos, hoy) >= 7) ids.add("racha-7");
  if (racha(e.diasActivos, hoy) >= 30) ids.add("racha-30");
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
