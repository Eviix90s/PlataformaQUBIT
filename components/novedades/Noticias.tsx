"use client";

import { useState, type ReactNode } from "react";
import { claseFiltro } from "@/components/ui/filtro";
import SelectorVista, { useVista } from "@/components/ui/SelectorVista";
import Tarjeta from "@/components/ui/Tarjeta";
import { CATEGORIAS_NOVEDAD, type Noticia } from "@/lib/novedades/tipos";
import MenuLateral from "./MenuLateral";
import { Miniatura } from "./Portada";
import { OFICIALES } from "@/lib/novedades/redes";
import { ETIQUETA, EnIngles, EnlaceExterno, RedesOficiales } from "./piezas";

const FILTROS = [{ id: "todas", nombre: "Todas" }, ...CATEGORIAS_NOVEDAD];
// Misma zona horaria en servidor y cliente: la hora no cambia según dónde se pinte.
const FECHA = new Intl.DateTimeFormat("es-MX", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Mexico_City",
});

/**
 * Menú lateral y feed "Explorar" comparten el filtro por categoría (mismo patrón que el catálogo del tablero).
 * Devuelve dos celdas de la rejilla de la página: el menú y la columna central; children va arriba del feed (el carrusel).
 */
export default function Noticias({ noticias, children }: { noticias: Noticia[]; children?: ReactNode }) {
  const [filtro, setFiltro] = useState("todas");
  const lista = useVista() === "lista";
  const visibles = noticias.filter((n) => filtro === "todas" || n.categoria === filtro);
  const nombre = FILTROS.find((f) => f.id === filtro)?.nombre;
  // Si el inicio de Explorar quedó arriba de la pantalla, el cambio de filtro lo trae de vuelta.
  const elegir = (id: string) => {
    setFiltro(id);
    const el = document.getElementById("explorar");
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: "start" });
  };

  return (
    <>
      <MenuLateral filtro={filtro} alCambiar={elegir} />
      <div className="flex min-w-0 flex-col gap-8">
        {children}
        <section aria-labelledby="explorar">
          <h2 id="explorar" className="mb-4 scroll-mt-32 text-base font-bold lg:scroll-mt-20">
            Explorar
          </h2>
          {noticias.length === 0 ? (
            <p className="text-sm text-text-2">No pudimos cargar noticias por ahora. Vuelve más tarde.</p>
          ) : (
            <>
              <div role="group" aria-label="Filtrar noticias por categoría" className="mb-4 flex flex-wrap gap-2 xl:hidden">
                {FILTROS.map((f) => (
                  <button key={f.id} type="button" aria-pressed={filtro === f.id} onClick={() => elegir(f.id)} className={claseFiltro(filtro === f.id)}>
                    {f.nombre}
                  </button>
                ))}
              </div>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <p aria-live="polite" className="text-sm text-text-3">
                  {visibles.length} {visibles.length === 1 ? "noticia" : "noticias"}
                  {filtro !== "todas" && <span className="sr-only"> en {nombre}</span>}
                </p>
                <SelectorVista />
              </div>
              {visibles.length === 0 ? (
                <p className="text-sm text-text-2">No hay noticias de {nombre} por ahora.</p>
              ) : (
                <ul className={lista ? "flex flex-col gap-3" : "grid gap-4 sm:grid-cols-2 3xl:grid-cols-3"}>
                  {visibles.map((n) => (
                    <li key={n.enlace}>
                      <Tarjeta className={`flex flex-col gap-4 ${lista ? "sm:flex-row sm:items-start" : "h-full"}`}>
                        <div className="min-w-0 flex-1">
                          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-text-3">
                            <span className="font-semibold text-text-2">{n.fuente}</span>
                            {n.fecha && (
                              // Node y el navegador pueden traer versiones de ICU con espacios distintos en "p.m.".
                              <time dateTime={n.fecha} suppressHydrationWarning>
                                {FECHA.format(new Date(n.fecha))}
                              </time>
                            )}
                            <span className={ETIQUETA}>{OFICIALES[n.fuente] ? "Oficial" : "Noticia"}</span>
                            {n.idioma === "en" && <EnIngles />}
                          </p>
                          <h3 className="mt-1.5 break-words text-base font-semibold leading-snug">
                            <EnlaceExterno
                              href={n.enlace}
                              lang={n.idioma === "en" ? "en" : undefined}
                              className="rounded-sm underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                            >
                              {n.titulo}
                            </EnlaceExterno>
                          </h3>
                          <div className="mt-2 flex min-h-7 items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-text-3">#{n.categoria === "ia" ? "ia-generativa" : n.categoria}</p>
                            {OFICIALES[n.fuente] && <RedesOficiales fuente={n.fuente} redes={OFICIALES[n.fuente]} />}
                          </div>
                        </div>
                        {/* Cuadrícula y celular: arriba y a todo lo ancho (16:9). Lista desde sm: a la derecha, de 7rem. */}
                        <Miniatura src={n.imagen} tipo={n.categoria} className={`order-first aspect-video w-full rounded-md ${lista ? "sm:order-none sm:aspect-square sm:size-28" : ""}`} />
                      </Tarjeta>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </section>
      </div>
    </>
  );
}
