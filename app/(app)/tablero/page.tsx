import type { Metadata } from "next";
import { BookOpen } from "lucide-react";
import { candidatosDe } from "@/components/curso/datos";
import Insignias from "@/components/progreso/Insignias";
import ResumenNivel from "@/components/progreso/ResumenNivel";
import Continua from "@/components/tablero/Continua";
import Cursos from "@/components/tablero/Cursos";
import Tarjeta from "@/components/ui/Tarjeta";
import { clavesConArchivo, obtenerCursos } from "@/lib/contenido/cargar";

export const metadata: Metadata = { title: "Mi aprendizaje — QUBIT" };

export default function Tablero() {
  const cursos = obtenerCursos();
  const conArchivo = clavesConArchivo();
  const activo = cursos.find((c) => c.estado === "activo");
  const claves = Object.fromEntries(cursos.map((c) => [c.id, candidatosDe(c, conArchivo).map((l) => l.key)]));

  return (
    <main className="mx-auto grid w-full max-w-[1760px] gap-7 px-4 pt-8 pb-16 md:px-8 xl:px-12 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
      <div className="flex items-center gap-3 lg:col-span-2">
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-md border border-accent-brd bg-accent-dim text-accent"
        >
          <BookOpen className="size-5" />
        </span>
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Mi aprendizaje</h1>
          <p className="text-sm text-text-3">Tu avance, lo que sigue y tus logros.</p>
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-8">
        {activo && (
          <Continua cursoId={activo.id} curso={activo.titulo} candidatos={candidatosDe(activo, conArchivo)} />
        )}
        <Cursos cursos={cursos} claves={claves} />
      </div>

      <aside aria-label="Tu nivel y tus insignias" className="flex flex-col gap-4">
        <ResumenNivel />
        <Tarjeta>
          <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-text-3">Insignias</h2>
          <Insignias cursos={cursos.map(({ id, titulo }) => ({ id, titulo }))} max={4} />
        </Tarjeta>
      </aside>
    </main>
  );
}
