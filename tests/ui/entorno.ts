import { vi } from "vitest";

// jsdom no trae matchMedia: se simula la preferencia del sistema y el ancho de ventana.
export function entorno({ reducido = false, ancho = 1440 } = {}) {
  const cumple = (q: string) => (q.includes("reduce") ? reducido : q.includes("min-width: 48rem") && ancho >= 768);
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: cumple(q), media: q }));
  vi.stubGlobal("innerWidth", ancho);
}

/** Deja progreso guardado en cgia-progreso antes de montar el proveedor. */
export function progresoGuardado(lecciones: Record<string, string>, insignias: string[] = []) {
  localStorage.setItem(
    "cgia-progreso",
    JSON.stringify({ version: 1, actividades: {}, lecciones, reflexiones: {}, diasActivos: [], insignias }),
  );
}
