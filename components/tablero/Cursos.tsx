"use client";

import { useState } from "react";
import Link from "next/link";
import { CATEGORIA, empezado } from "@/components/curso/datos";
import TarjetaCurso from "@/components/tablero/TarjetaCurso";
import { claseFiltro } from "@/components/ui/filtro";
import SelectorVista, { useVista } from "@/components/ui/SelectorVista";
import type { Curso } from "@/lib/contenido/tipos";
import { useProgreso } from "@/lib/progreso/contexto";

const CATEGORIAS = ["Todas", ...Object.values(CATEGORIA)];

export default function Cursos({ cursos, claves }: { cursos: Curso[]; claves: Record<string, string[]> }) {
  const { estado, listo } = useProgreso();
  const [filtro, setFiltro] = useState("Todas");
  const vista = useVista();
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

      <section id="explorar" className="scroll-mt-32 lg:scroll-mt-20" aria-labelledby="explorar-cursos">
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
          <SelectorVista />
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
