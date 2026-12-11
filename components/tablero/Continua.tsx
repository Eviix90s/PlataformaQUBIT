"use client";

import { CheckCircle2, Play, PlayCircle } from "lucide-react";
import { empezado, estiloPortada, portadaDeLeccion, type Candidato } from "@/components/curso/datos";
import AvanceLecciones from "@/components/progreso/AvanceLecciones";
import Boton from "@/components/ui/Boton";
import { useProgreso } from "@/lib/progreso/contexto";

type CursoActivo = { id: string; titulo: string; candidatos: Candidato[] };

/**
 * Elige de qué curso mostrar "Continúa": primero uno empezado y sin terminar; si no, el primero sin terminar
 * (Primeros pasos va primero en el catálogo, así que es la invitación de quien acaba de llegar); si todo está hecho, el último.
 */
export function ContinuaCursos({ cursos }: { cursos: CursoActivo[] }) {
  const { estado } = useProgreso();
  const pendiente = (c: CursoActivo) => c.candidatos.some((l) => !estado.lecciones[l.key]);
  const curso = cursos.find((c) => empezado(estado, c.id) && pendiente(c)) ?? cursos.find(pendiente) ?? cursos.at(-1);
  if (!curso) return null;
  // Sin nada hecho en toda la plataforma: además del botón, se ofrece saltarse el recorrido.
  const recienLlegado = cursos.every((c) => !empezado(estado, c.id));
  return <Continua cursoId={curso.id} curso={curso.titulo} candidatos={curso.candidatos} explorar={recienLlegado} />;
}

/** "Continúa donde te quedaste": primera lección con archivo que no está completada (R3). */
export default function Continua({ cursoId, curso, candidatos, explorar = false }: { cursoId: string; curso: string; candidatos: Candidato[]; explorar?: boolean }) {
  const { estado, listo } = useProgreso();
  const siguiente = candidatos.find((c) => !estado.lecciones[c.key]);
  const empezando = candidatos.every((c) => !estado.lecciones[c.key]);
  const [Icono, titulo] = siguiente
    ? [PlayCircle, empezando ? "Empieza aquí" : "Continúa donde te quedaste"]
    : [CheckCircle2, "¡Vas al día!"];
  // Foto del módulo de la lección que sigue (o la del curso, si ya no queda ninguna). Decorativa.
  const foto = listo ? portadaDeLeccion(siguiente?.key ?? cursoId) : undefined;

  return (
    <section aria-labelledby="continua-titulo" aria-busy={!listo} className="relative overflow-hidden rounded-lg border border-border bg-surface p-5 md:p-7">
      {foto && (
        <>
          <div aria-hidden="true" data-foto-continua className="absolute inset-y-0 right-0 w-full bg-cover md:w-[62%]" style={estiloPortada(foto)} />
          {/* Mismo desvanecido que el banner de la lección: el texto queda sobre fondo liso. */}
          <div aria-hidden="true" className="absolute inset-0 bg-surface/85 md:bg-transparent md:bg-linear-to-r md:from-surface md:from-40% md:via-surface/45 md:via-50% md:to-transparent md:to-62%" />
        </>
      )}
      <div className="relative">
      {/* Hasta leer el avance guardado: mismo alto y nada de "Empieza aquí" por error. */}
      <h2
        id="continua-titulo"
        className={listo ? `mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider ${siguiente ? "text-accent" : "text-logro"}` : "sr-only"}
      >
        {listo ? (
          <>
            <Icono aria-hidden="true" className="size-4" />
            {titulo}
          </>
        ) : (
          "Cargando tu avance"
        )}
      </h2>
      <p className="text-sm font-semibold text-text-2">{curso}</p>
      {!listo ? (
        <div aria-hidden="true" className="mt-2 flex flex-col gap-3">
          <span className="h-7 w-2/3 rounded-sm bg-surface-2" />
          <span className="h-4 w-1/3 rounded-sm bg-surface-2" />
          <span className="mt-2 h-10 w-44 rounded-full bg-surface-2" />
        </div>
      ) : siguiente ? (
        <>
          <p className="mt-1 font-display text-xl font-semibold leading-tight tracking-tight md:text-2xl">{siguiente.titulo}</p>
          <p className="mt-1 text-sm text-text-2">Módulo {siguiente.modulo.replace(/^M/, "")} · siguiente lección</p>
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-4">
            <Boton href={`/cursos/${siguiente.key}`} className="rounded-full! px-6!">
              <Play aria-hidden="true" className="size-4" />
              {empezando ? "Empezar el curso" : "Continuar"}
            </Boton>
            {explorar && (
              <Boton href="#explorar" variante="secundario" className="rounded-full! px-6!">
                Explorar por mi cuenta
              </Boton>
            )}
            <div className="min-w-40 max-w-60 flex-1">
              <AvanceLecciones claves={candidatos.map((c) => c.key)} etiqueta={`Avance en ${curso}`} />
            </div>
          </div>
        </>
      ) : (
        <>
          <p className="mt-1 max-w-prose text-text-2">
            Completaste todas las lecciones disponibles. Pronto agregaremos más; mientras, puedes repasar el temario.
          </p>
          <Boton href={`/cursos/${cursoId}`} variante="secundario" className="mt-5 rounded-full! px-6!">
            Ver el curso
          </Boton>
        </>
      )}
      </div>
    </section>
  );
}
