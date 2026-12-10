"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { LayoutGrid, List } from "lucide-react";
import { CATEGORIA, empezado } from "@/components/curso/datos";
import TarjetaCurso from "@/components/tablero/TarjetaCurso";
import { claseFiltro } from "@/components/ui/filtro";
import { guardarConfig, leerConfig, suscribirConfig, type Config } from "@/lib/config";
import type { Curso } from "@/lib/contenido/tipos";
import { useProgreso } from "@/lib/progreso/contexto";

const CATEGORIAS = ["Todas", ...Object.values(CATEGORIA)];
const OPCIONES_VISTA: { valor: Config["vista"]; texto: string; Icono: typeof List }[] = [
  { valor: "cuadricula", texto: "Cuadrícula", Icono: LayoutGrid },
  { valor: "lista", texto: "Lista", Icono: List },
];

export default function Cursos({ cursos, claves }: { cursos: Curso[]; claves: Record<string, string[]> }) {
  const { estado, listo } = useProgreso();
  const [filtro, setFiltro] = useState("Todas");
  // Servidor y primer render: "cuadricula"; ya hidratado se lee lo guardado (y se sigue el evento de guardarConfig).
  const vista = useSyncExternalStore(suscribirConfig, () => leerConfig().vista, () => "cuadricula" as const);
  const propios = cursos.filter((c) => empezado(estado, c.id));
  const visibles = cursos.filter((c) => filtro === "Todas" || CATEGORIA[c.id] === filtro);
  const lista = vista === "lista";
  const contenedor = lista ? "flex flex-col gap-3" : "grid gap-4 sm:grid-cols-2 3xl:grid-cols-4";
  const tarjetas = (items: Curso[], prefijo: string) => (
    <ul className={contenedor}>
      {items.map((c) => (
        <li key={c.id}>
          <TarjetaCurso curso={c} claves={claves[c.id] ?? []} vista={vista} idTitulo={`${prefijo}-${c.id}`} />
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <section aria-labelledby="mis-cursos" aria-busy={!listo}>
        <h2 id="mis-cursos" className="mb-4 text-base font-bold">
          Mis cursos
        </h2>
        {propios.length > 0 ? (
          tarjetas(propios, "mis")
        ) : (
          listo && (
            <p className="text-sm text-text-2">
              Aún no empiezas un curso.{" "}
              <Link href="#explorar" className="font-semibold text-accent underline underline-offset-2">
                Explorar cursos
              </Link>
            </p>
          )
        )}
      </section>

      <section id="explorar" className="scroll-mt-32 sm:scroll-mt-20" aria-labelledby="explorar-cursos">
        <h2 id="explorar-cursos" className="mb-4 text-base font-bold">
          Explorar cursos
        </h2>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div role="group" aria-label="Filtrar por categoría" className="flex flex-wrap gap-2">
            {CATEGORIAS.map((c) => (
              <button key={c} type="button" aria-pressed={filtro === c} onClick={() => setFiltro(c)} className={claseFiltro(filtro === c)}>
                {c}
              </button>
            ))}
          </div>
          <div role="group" aria-label="Vista" className="flex gap-2">
            {OPCIONES_VISTA.map(({ valor, texto, Icono }) => (
              <button
                key={valor}
                type="button"
                aria-pressed={vista === valor}
                onClick={() => guardarConfig({ vista: valor })}
                className={claseFiltro(vista === valor)}
              >
                <Icono aria-hidden="true" className="size-4" />
                {texto}
              </button>
            ))}
          </div>
        </div>
        <p aria-live="polite" className="mb-3 text-sm text-text-3">
          {visibles.length} {visibles.length === 1 ? "curso" : "cursos"}
          {filtro !== "Todas" && <span className="sr-only"> en {filtro}</span>}
        </p>
        {tarjetas(visibles, "cat")}
      </section>
    </>
  );
}
