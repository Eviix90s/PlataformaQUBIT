import { ESTADO_VACIO, type AlmacenProgreso, type EstadoProgreso } from "./tipos";

export const CLAVE = "cgia-progreso";
const esRegistro = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const sonTextos = (v: unknown) => Object.values(v as object).every((x) => typeof x === "string");
const listaDeTextos = (v: unknown) => Array.isArray(v) && v.every((x) => typeof x === "string");

function esEstadoValido(e: unknown): e is EstadoProgreso {
  if (!esRegistro(e) || e.version !== 1) return false;
  const { actividades, lecciones, reflexiones, diasActivos, insignias } = e;
  return (
    esRegistro(actividades) &&
    Object.values(actividades).every(
      (a) => esRegistro(a) && typeof a.correcto === "boolean" && typeof a.xp === "number" && typeof a.fecha === "string",
    ) &&
    esRegistro(lecciones) && sonTextos(lecciones) &&
    esRegistro(reflexiones) && sonTextos(reflexiones) &&
    listaDeTextos(diasActivos) &&
    listaDeTextos(insignias)
  );
}

const vacio = (): EstadoProgreso => structuredClone(ESTADO_VACIO);

export function crearAlmacenLocal(storage?: Storage): AlmacenProgreso {
  // localStorage puede lanzar al solo acceder (modo privado / datos bloqueados)
  const obtener = () => {
    try {
      return storage ?? globalThis.localStorage;
    } catch {
      return undefined;
    }
  };
  return {
    leer() {
      try {
        const crudo = obtener()?.getItem(CLAVE);
        if (!crudo) return vacio();
        const e: unknown = JSON.parse(crudo);
        return esEstadoValido(e) ? e : vacio();
      } catch {
        return vacio();
      }
    },
    guardar(e) {
      try {
        obtener()?.setItem(CLAVE, JSON.stringify(e));
      } catch {
        // cuota llena o modo privado: se sigue sin persistir
      }
    },
  };
}
