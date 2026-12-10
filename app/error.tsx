"use client"; // los límites de error son componentes de cliente

import { ArrowRight, RotateCcw, TriangleAlert } from "lucide-react";
import Boton from "@/components/ui/Boton";

// Error inesperado en cualquier página; vive en el layout raíz como el 404: banner sí, encabezado no.
export default function ErrorDePagina({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-16 text-center">
      <span aria-hidden="true" className="grid size-14 place-items-center rounded-full border border-accent-brd bg-accent-dim text-accent">
        <TriangleAlert className="size-7" />
      </span>
      <p className="mt-5 text-xs font-bold uppercase tracking-wide text-text-3">Error inesperado</p>
      <h1 className="mt-1 text-balance font-display text-3xl font-semibold leading-tight md:text-4xl">Algo salió mal</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-text-2">
        No pudimos mostrar esta página. Intenta de nuevo; tu avance sigue guardado en este navegador.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Boton onClick={() => retry()}>
          <RotateCcw aria-hidden="true" className="size-4" />
          Reintentar
        </Boton>
        <Boton href="/tablero" variante="secundario">
          Volver a Mi aprendizaje
          <ArrowRight aria-hidden="true" className="size-4" />
        </Boton>
      </div>
    </main>
  );
}
