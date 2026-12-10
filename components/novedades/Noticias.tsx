"use client";

import { useState } from "react";
import { claseFiltro } from "@/components/ui/filtro";
import { CATEGORIAS_NOVEDAD, type Noticia } from "@/lib/novedades/tipos";
import { EnIngles, EnlaceExterno } from "./piezas";

const FILTROS = [{ id: "todas", nombre: "Todas" }, ...CATEGORIAS_NOVEDAD];
// Misma zona horaria en servidor y cliente: la hora no cambia según dónde se pinte.
const FECHA = new Intl.DateTimeFormat("es-MX", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Mexico_City",
});

/** Titulares de fuentes externas con filtro por categoría (mismo patrón que el catálogo del tablero). */
export default function Noticias({ noticias }: { noticias: Noticia[] }) {
  const [filtro, setFiltro] = useState("todas");
  const visibles = noticias.filter((n) => filtro === "todas" || n.categoria === filtro);
  const nombre = FILTROS.find((f) => f.id === filtro)?.nombre;

  return (
    <section aria-labelledby="noticias">
      <h2 id="noticias" className="mb-4 text-base font-bold">
        Noticias
      </h2>
      {noticias.length === 0 ? (
        <p className="text-sm text-text-2">No pudimos cargar noticias por ahora. Vuelve más tarde.</p>
      ) : (
        <>
          <div role="group" aria-label="Filtrar noticias por categoría" className="mb-4 flex flex-wrap gap-2">
            {FILTROS.map((f) => (
              <button key={f.id} type="button" aria-pressed={filtro === f.id} onClick={() => setFiltro(f.id)} className={claseFiltro(filtro === f.id)}>
                {f.nombre}
              </button>
            ))}
          </div>
          <p aria-live="polite" className="mb-3 text-sm text-text-3">
            {visibles.length} {visibles.length === 1 ? "noticia" : "noticias"}
            {filtro !== "todas" && <span className="sr-only"> en {nombre}</span>}
          </p>
          {visibles.length === 0 ? (
            <p className="text-sm text-text-2">No hay noticias de {nombre} por ahora.</p>
          ) : (
            <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
              {visibles.map((n) => (
                <li key={n.enlace} className="flex gap-3 p-4">
                  <span
                    aria-hidden="true"
                    className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-surface-2 text-sm font-semibold text-text-2"
                  >
                    {n.fuente.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-text-3">
                      <span className="font-semibold text-text-2">{n.fuente}</span>
                      {n.fecha && (
                        // Node y el navegador pueden traer versiones de ICU con espacios distintos en "p.m.".
                        <time dateTime={n.fecha} suppressHydrationWarning>
                          {FECHA.format(new Date(n.fecha))}
                        </time>
                      )}
                      {n.idioma === "en" && <EnIngles />}
                    </p>
                    <h3 className="mt-1 break-words text-sm font-semibold leading-snug">
                      <EnlaceExterno
                        href={n.enlace}
                        lang={n.idioma === "en" ? "en" : undefined}
                        className="rounded-sm underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      >
                        {n.titulo}
                      </EnlaceExterno>
                    </h3>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
