"use client";

import { createContext, useContext, useState, useSyncExternalStore, type ReactNode } from "react";
import { nivelDe } from "@/lib/xp";
import { completarLeccion, estadoRacha, guardarReflexion, insigniasGanadas, registrarActividad, xpTotal } from "./acciones";
import { CLAVE, crearAlmacenLocal } from "./local";
import { ESTADO_VACIO, type AlmacenProgreso, type EstadoProgreso, type IndiceModulos } from "./tipos";

interface ValorProgreso {
  estado: EstadoProgreso;
  xp: number;
  nivel: ReturnType<typeof nivelDe>;
  racha: number;
  /** Protectores de racha gastados este mes y los días que cubrieron. */
  protectoresUsados: number;
  /** La racha más larga que ha tenido. */
  mejorRacha: number;
  diasProtegidos: string[];
  /** Fecha local de hoy, 'YYYY-MM-DD'; vacía hasta leer lo guardado. */
  hoy: string;
  /** false hasta leer lo guardado (servidor e hidratación): mostrar un estado de carga, no "sin avance". */
  listo: boolean;
  registrarActividad(actividadId: string, correcto: boolean, pistasUsadas?: number): void;
  completarLeccion(leccionKey: string): void;
  guardarReflexion(actividadId: string, texto: string): void;
  reiniciar(): void;
  subidaNivel: number | null;
  cerrarSubidaNivel(): void;
}

// Fecha local del usuario, 'YYYY-MM-DD'. A mano: la primera llamada a toLocaleDateString arranca Intl (varios ms al cargar).
const hoy = () => {
  const d = new Date();
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
};

/**
 * El progreso vive fuera de React y cada componente lo lee con useSyncExternalStore: al hidratar ve lo mismo que el
 * servidor (vacío) y enseguida lo guardado. Con useState en el proveedor, lo guardado llegaba como un cambio de contexto
 * y, si la página seguía hidratándose (p. ej. esperaba el código de una actividad), React descartaba el HTML del
 * servidor y volvía a pintar la lección completa.
 */
function crearProgreso(indice: IndiceModulos) {
  const oyentes = new Set<() => void>();
  let local: AlmacenProgreso | undefined;
  let actual: ValorProgreso | undefined; // sin leer hasta que el navegador lo pide

  const valor = (estado: EstadoProgreso, fecha: string, subidaNivel: number | null): ValorProgreso => {
    const xp = xpTotal(estado, indice);
    const r = fecha ? estadoRacha(estado.diasActivos, fecha) : { racha: 0, mejor: 0, usados: 0, protegidos: [] };
    return { estado, xp, nivel: nivelDe(xp), racha: r.racha, mejorRacha: r.mejor, protectoresUsados: r.usados, diasProtegidos: r.protegidos, hoy: fecha, listo: fecha !== "", subidaNivel, ...acciones };
  };
  const leer = () => (actual ??= valor((local = crearAlmacenLocal()).leer(), hoy(), null));
  const publicar = (v: ValorProgreso) => {
    actual = v;
    oyentes.forEach((avisar) => avisar());
  };
  const aplicar = (accion: (e: EstadoProgreso, fecha: string) => EstadoProgreso, conAviso = true) => {
    const fecha = hoy();
    const previo = leer();
    const nuevo = accion(previo.estado, fecha);
    const siguiente = { ...nuevo, insignias: insigniasGanadas(nuevo, indice, fecha) };
    const nivel = nivelDe(xpTotal(siguiente, indice)).nivel;
    local!.guardar(siguiente);
    publicar(valor(siguiente, fecha, !conAviso ? null : nivel > previo.nivel.nivel ? nivel : previo.subidaNivel));
  };
  // Identidad estable: quien solo usa las acciones (cada actividad, vía RenderBloques) no se repinta al cambiar el estado.
  const acciones = {
    registrarActividad: (actividadId: string, correcto: boolean, pistasUsadas = 0) =>
      aplicar((e, fecha) => registrarActividad(e, { actividadId, correcto, pistasUsadas, hoy: fecha })),
    completarLeccion: (leccionKey: string) => aplicar((e, fecha) => completarLeccion(e, leccionKey, fecha)),
    guardarReflexion: (actividadId: string, texto: string) => aplicar((e) => guardarReflexion(e, actividadId, texto)),
    reiniciar: () => aplicar(() => structuredClone(ESTADO_VACIO), false),
    cerrarSubidaNivel: () => publicar({ ...leer(), subidaNivel: null }),
  };
  const servidor = valor(ESTADO_VACIO, "", null); // el prerender no lee la hora ni lo guardado
  // Otra pestaña guardó (o borró todo, key null): se relee para mostrarlo y para no escribir encima con la copia vieja.
  const alGuardarOtraPestana = (e: StorageEvent) => {
    if (actual && (e.key === CLAVE || e.key === null)) publicar(valor(local!.leer(), hoy(), actual.subidaNivel));
  };

  return {
    suscribir(avisar: () => void) {
      if (!oyentes.size) {
        addEventListener("storage", alGuardarOtraPestana);
        // Sin oyentes no llegó el evento storage (la pestaña pasó por Entrar, 404…): se relee lo guardado.
        if (actual) actual = valor(local!.leer(), hoy(), actual.subidaNivel);
      }
      oyentes.add(avisar);
      return () => {
        oyentes.delete(avisar);
        if (!oyentes.size) removeEventListener("storage", alGuardarOtraPestana);
      };
    },
    leer,
    servidor: () => servidor,
  };
}

const Contexto = createContext<ReturnType<typeof crearProgreso> | null>(null);

export function ProveedorProgreso({ indice, children }: { indice: IndiceModulos; children: ReactNode }) {
  const [progreso] = useState(() => crearProgreso(indice));
  return <Contexto.Provider value={progreso}>{children}</Contexto.Provider>;
}

export function useProgreso(): ValorProgreso {
  const progreso = useContext(Contexto);
  if (!progreso) throw new Error("useProgreso debe usarse dentro de <ProveedorProgreso>");
  return useSyncExternalStore(progreso.suscribir, progreso.leer, progreso.servidor);
}
