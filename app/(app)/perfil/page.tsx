import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Ajustes from "@/components/perfil/Ajustes";
import Insignias from "@/components/progreso/Insignias";
import ResumenNivel from "@/components/progreso/ResumenNivel";
import { obtenerCursos } from "@/lib/contenido/cargar";

export const metadata: Metadata = { title: "Perfil y configuración — QUBIT" };

export default function Perfil() {
  const cursos = obtenerCursos().map(({ id, titulo }) => ({ id, titulo }));
  return (
    <main className="mx-auto w-full max-w-[1760px] px-4 pt-6 pb-16 md:px-8 xl:px-12">
      <Link
        href="/tablero"
        className="mb-5 inline-flex items-center gap-1.5 rounded-sm text-sm font-semibold text-text-2 hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Mi aprendizaje
      </Link>
      <h1 className="mb-6 font-display text-2xl font-semibold tracking-tight">Perfil y configuración</h1>

      <div className="grid gap-8 lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start">
        <ResumenNivel />
        <div className="flex min-w-0 flex-col gap-8">
          <section aria-labelledby="configuracion">
            <h2 id="configuracion" className="mb-4 text-lg font-bold">
              Configuración
            </h2>
            <Ajustes />
          </section>
          <section aria-labelledby="logros">
            <h2 id="logros" className="mb-4 text-lg font-bold">
              Insignias
            </h2>
            <Insignias cursos={cursos} className="sm:grid-cols-2" />
          </section>
        </div>
      </div>
    </main>
  );
}
