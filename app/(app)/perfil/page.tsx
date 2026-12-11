import type { Metadata } from "next";
import Actividad from "@/components/perfil/Actividad";
import Cabecera, { Portada } from "@/components/perfil/Cabecera";
import Experiencia from "@/components/perfil/Experiencia";
import { indiceModulos, obtenerCursos } from "@/lib/contenido/cargar";

export const metadata: Metadata = { title: "Perfil — QUBIT" };

export default function Perfil() {
  const cursos = obtenerCursos().map(({ id, titulo }) => ({ id, titulo }));
  return (
    <main className="w-full pb-16">
      <Portada />
      {/* Mismo ancho que el Tablero. Desde lg: tarjeta del perfil a la izquierda y experiencia y actividad a la derecha. */}
      <div className="mx-auto grid w-full max-w-[1760px] gap-8 px-4 md:px-8 lg:grid-cols-[24rem_minmax(0,1fr)] lg:items-start xl:px-12">
        <Cabecera />
        <div className="flex min-w-0 flex-col gap-8 lg:pt-8">
          {/* scroll-mt: el encabezado fijo mide 113 px bajo lg y 65 px desde lg. */}
          <section id="experiencia" aria-labelledby="titulo-experiencia" className="scroll-mt-32 lg:scroll-mt-20">
            <h2 id="titulo-experiencia" className="mb-4 text-lg font-bold">
              Experiencia
            </h2>
            <Experiencia />
          </section>
          <section aria-labelledby="titulo-actividad">
            <h2 id="titulo-actividad" className="mb-4 text-lg font-bold">
              Actividad
            </h2>
            <Actividad indice={indiceModulos()} cursos={cursos} />
          </section>
        </div>
      </div>
    </main>
  );
}
