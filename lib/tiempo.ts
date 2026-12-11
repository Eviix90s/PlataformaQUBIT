// Tiempo en la plataforma, por día. Vive solo en este navegador (localStorage); con cuentas se guardará por usuario.
import { useSyncExternalStore } from "react";

const CLAVE = "cgia-tiempo";
const VACIO: Record<string, number> = {};

/** Fecha local 'YYYY-MM-DD' (la misma forma que usa el progreso). */
export function fechaLocal(d = new Date()): string {
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
}

// useSyncExternalStore pide la misma referencia mientras no cambie el dato guardado.
let cache: { crudo: string | null; tiempo: Record<string, number> } = { crudo: null, tiempo: VACIO };

/** Minutos por día: 'YYYY-MM-DD' → minutos. Lo inválido se descarta (el almacenamiento lo puede editar cualquiera). */
export function leerTiempo(): Record<string, number> {
  let crudo: string | null = null;
  try {
    crudo = localStorage.getItem(CLAVE);
  } catch {
    // almacenamiento bloqueado: sin tiempo
  }
  if (crudo === cache.crudo) return cache.tiempo;
  let g: unknown = null;
  try {
    g = JSON.parse(crudo ?? "null");
  } catch {
    // JSON roto: sin tiempo
  }
  const tiempo: Record<string, number> = {};
  if (g && typeof g === "object")
    for (const [fecha, min] of Object.entries(g)) if (/^\d{4}-\d{2}-\d{2}$/.test(fecha) && Number.isInteger(min) && min > 0) tiempo[fecha] = Math.min(min, 1440);
  cache = { crudo, tiempo };
  return tiempo;
}

/** Suma un minuto al día de hoy. */
export function sumarMinuto(hoy = fechaLocal()): void {
  const tiempo = { ...leerTiempo(), [hoy]: Math.min((leerTiempo()[hoy] ?? 0) + 1, 1440) };
  try {
    localStorage.setItem(CLAVE, JSON.stringify(tiempo));
  } catch {
    return; // modo privado o cuota llena: ese minuto no se cuenta
  }
  dispatchEvent(new Event(CLAVE));
}

function suscribir(avisar: () => void) {
  addEventListener(CLAVE, avisar);
  addEventListener("storage", avisar);
  return () => {
    removeEventListener(CLAVE, avisar);
    removeEventListener("storage", avisar);
  };
}

export const useTiempo = () => useSyncExternalStore(suscribir, leerTiempo, () => VACIO);

/** "25 min", "1 h", "1 h 30 min". */
export const duracion = (min: number) => (min < 60 ? `${min} min` : min % 60 === 0 ? `${min / 60} h` : `${Math.floor(min / 60)} h ${min % 60} min`);
