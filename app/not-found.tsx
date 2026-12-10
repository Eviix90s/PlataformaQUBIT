import type { Metadata } from "next";
import { ArrowRight, Compass, House } from "lucide-react";
import Boton from "@/components/ui/Boton";

export const metadata: Metadata = { title: "Página no encontrada — QUBIT" };

// 404 de todo el sitio (rutas desconocidas y notFound()); vive en el layout raíz: banner sí, encabezado no.
export default function NoEncontrada() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-16 text-center">
      <span aria-hidden="true" className="grid size-14 place-items-center rounded-full border border-accent-brd bg-accent-dim text-accent">
        <Compass className="size-7" />
      </span>
      <p className="mt-5 text-xs font-bold uppercase tracking-wide text-text-3">Error 404</p>
      <h1 className="mt-1 text-balance font-display text-3xl font-semibold leading-tight md:text-4xl">No encontramos esta página</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-text-2">
        Puede que la dirección esté mal escrita o que la lección todavía esté en preparación. Tu avance sigue guardado.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Boton href="/tablero">
          Ir a Mi aprendizaje
          <ArrowRight aria-hidden="true" className="size-4" />
        </Boton>
        <Boton href="/" variante="secundario">
          <House aria-hidden="true" className="size-4" />
          Volver al inicio
        </Boton>
      </div>
    </main>
  );
}
