import type { Metadata } from "next";
import { Newspaper } from "lucide-react";
import Carrusel from "@/components/novedades/Carrusel";
import { CursosGratis, ProximosEventos } from "@/components/novedades/Lateral";
import Noticias from "@/components/novedades/Noticias";
import { obtenerDestacados } from "@/lib/novedades/contenido";
import { obtenerNoticias } from "@/lib/novedades/obtener";

export const metadata: Metadata = { title: "Novedades — QUBIT" };

// Noticias y Devpost van con 'use cache' (1 h): entran al HTML prerenderado y no piden <Suspense>.
export default async function Novedades() {
  return (
    <main className="grid w-full gap-7 px-4 pt-8 pb-16 md:px-8 xl:px-12 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[14rem_minmax(0,1fr)_20rem] lg:items-start">
      <div className="flex items-center gap-3 xl:col-span-2">
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-md border border-accent-brd bg-accent-dim text-accent"
        >
          <Newspaper className="size-5" />
        </span>
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Novedades</h1>
          <p className="text-sm text-text-3">Lo nuevo en QUBIT, noticias tech, eventos y cursos gratis.</p>
        </div>
      </div>

      {/* Noticias pone el menú lateral (columna 1, desde xl) y la columna central: el carrusel arriba del feed. */}
      <Noticias noticias={await obtenerNoticias()}>
        <Carrusel destacados={obtenerDestacados()} />
      </Noticias>

      {/* Desde lg la columna empieza a la altura del título, se queda fija al bajar y mide lo que la ventana (cabe entera
          también al inicio de la página): los eventos a la vista y los cursos con su propio scroll. */}
      <aside
        aria-label="Eventos y cursos gratis"
        className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-[5.0625rem] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:h-[calc(100dvh-7.0625rem)] xl:col-start-3"
      >
        <ProximosEventos />
        <CursosGratis />
      </aside>
    </main>
  );
}
