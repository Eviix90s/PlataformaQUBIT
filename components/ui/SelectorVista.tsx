"use client";

import { useSyncExternalStore } from "react";
import { LayoutGrid, List } from "lucide-react";
import { claseFiltro } from "@/components/ui/filtro";
import { guardarConfig, leerConfig, suscribirConfig, type Config } from "@/lib/config";

const OPCIONES: { valor: Config["vista"]; texto: string; Icono: typeof List }[] = [
  { valor: "cuadricula", texto: "Cuadrícula", Icono: LayoutGrid },
  { valor: "lista", texto: "Lista", Icono: List },
];

/** Servidor y primer render: "cuadricula"; ya hidratado se lee lo guardado (y se sigue el evento de guardarConfig). */
export function useVista(): Config["vista"] {
  return useSyncExternalStore(suscribirConfig, () => leerConfig().vista, () => "cuadricula" as const);
}

/** Cuadrícula o lista: la misma preferencia guardada para el catálogo de cursos y las noticias. */
export default function SelectorVista() {
  const vista = useVista();
  return (
    <div role="group" aria-label="Vista" className="flex gap-2">
      {OPCIONES.map(({ valor, texto, Icono }) => (
        <button key={valor} type="button" aria-pressed={vista === valor} onClick={() => guardarConfig({ vista: valor })} className={claseFiltro(vista === valor)}>
          <Icono aria-hidden="true" className="size-4" />
          {texto}
        </button>
      ))}
    </div>
  );
}
