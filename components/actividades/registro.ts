import type { ComponentType } from "react";
import dynamic from "next/dynamic";
import type { TipoActividad, ValorDe } from "@/lib/contenido/tipos";

/** Contrato de toda actividad. Si una actividad usa ← / →, debe llamar e.preventDefault() para no cambiar de lección. */
export interface PropsActividad<V> {
  actividadId: string;
  valor: V;
  resuelta: boolean; // del estado: ya correcta antes
  alResolver(correcto: boolean, pistasUsadas?: number): void;
}

// Bajo demanda (con SSR): cada lección descarga solo el código de los tipos que usa.
// Los bloques sin interacción (texto, gancho, aula, video) se pintan en el servidor: ver BloquesSimples.
export const REGISTRO: { [K in TipoActividad]: ComponentType<PropsActividad<ValorDe<K>>> } = {
  opcionMultiple: dynamic(() => import("./OpcionMultiple")),
  verdaderoFalso: dynamic(() => import("./VerdaderoFalso")),
  ordenar: dynamic(() => import("./Ordenar")),
  relacionar: dynamic(() => import("./Relacionar")),
  completar: dynamic(() => import("./Completar")),
  acertijo: dynamic(() => import("./Acertijo")),
  phishing: dynamic(() => import("./Phishing")),
  terminal: dynamic(() => import("./Terminal")),
  comparador: dynamic(() => import("./Comparador")),
  reflexion: dynamic(() => import("./Reflexion")),
};
