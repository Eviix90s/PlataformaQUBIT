import { notFound } from "next/navigation";
import { Clock, Layers, PlayCircle, Target } from "lucide-react";
import Tarjeta from "@/components/ui/Tarjeta";
import { clavesConArchivo, obtenerCursos } from "@/lib/contenido/cargar";
import { ETIQUETA_NEUTRA, FONDO_CURSO, ICONO_CURSO, candidatosDe, duracion, estiloPortada, minutosDe, totalLecciones } from "./datos";
import HeroAvance from "./HeroAvance";
import Modulos from "./Modulos";

/** Vista general de un curso: hero con lema y avance, objetivos y temario. */
export default function VistaCurso({ cursoId }: { cursoId: string }) {
  const curso = obtenerCursos().find((c) => c.id === cursoId);
  if (!curso) notFound(); // sin dynamicParams (cacheComponents): un id desconocido muestra la página 404 aquí

  const conArchivo = clavesConArchivo();
  const pronto = curso.estado === "pronto";
  const Icono = ICONO_CURSO[curso.id];
  const lecciones = totalLecciones(curso);
  const modulos = curso.modulos.map((m) => ({
    ...m,
    lecciones: m.lecciones.map((l) => {
      const key = `${curso.id}/${m.id}/${l.id}`;
      return { key, titulo: l.titulo, minutos: l.minutos, disponible: conArchivo.has(key) };
    }),
  }));
  const titulo = curso.lema === curso.titulo ? curso.titulo : `${curso.titulo}: ${curso.lema}`;

  return (
    <main className="w-full pb-16">
      {/* Cabecera de lado a lado de la pantalla, pegada al encabezado. */}
      <section aria-labelledby="curso-titulo" className="relative overflow-hidden border-b border-border bg-surface">
        {FONDO_CURSO[curso.id] && (
          <>
            {/* La imagen ocupa la derecha y se funde con la tarjeta hacia el texto; en celular queda tenue detrás de todo. */}
            <div aria-hidden="true" data-fondo-curso className="absolute inset-y-0 right-0 w-full bg-cover md:w-[78%]" style={estiloPortada(FONDO_CURSO[curso.id]!)} />
            <div aria-hidden="true" className="absolute inset-0 bg-surface/85 md:bg-transparent md:bg-linear-to-r md:from-surface md:from-26% md:via-surface/45 md:via-38% md:to-transparent md:to-52%" />
          </>
        )}
        <div className={`relative w-full px-4 py-8 md:px-8 md:py-12 xl:px-12 ${FONDO_CURSO[curso.id] ? "lg:py-16" : ""}`}>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-2 px-3 py-1 text-xs font-semibold text-text-2">
            <Icono aria-hidden="true" className="size-3.5" />
            Curso para docentes · TecNM Tlalnepantla
          </span>
          {pronto && <span className={ETIQUETA_NEUTRA}>Próximamente</span>}
        </div>
        <h1 id="curso-titulo" className="max-w-3xl font-display text-3xl font-semibold leading-tight tracking-tight md:text-4xl">
          {titulo}
        </h1>
        <p className="mt-3 max-w-2xl text-text-2">{curso.descripcion}</p>
        <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-text-2">
          <li className="flex items-center gap-2">
            <Layers aria-hidden="true" className="size-4 text-accent" />
            {curso.modulos.length} {curso.modulos.length === 1 ? "módulo" : "módulos"}
          </li>
          {lecciones > 0 && (
            <>
              <li className="flex items-center gap-2">
                <PlayCircle aria-hidden="true" className="size-4 text-accent" />
                {lecciones} lecciones
              </li>
              <li className="flex items-center gap-2">
                <Clock aria-hidden="true" className="size-4 text-accent" />
                {duracion(minutosDe(curso.modulos.flatMap((m) => m.lecciones)))} de contenido
              </li>
            </>
          )}
        </ul>
        {pronto ? (
          <p className="mt-6 max-w-xl text-sm text-text-2">
            Este curso está en preparación. Aquí puedes ver su temario mientras tanto.
          </p>
        ) : (
          <HeroAvance curso={curso.titulo} candidatos={candidatosDe(curso, conArchivo)} />
        )}
        </div>
      </section>

      {/* Sin ancho máximo: el temario aprovecha toda la pantalla. */}
      <div className="mt-8 grid w-full gap-8 px-4 md:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:items-start xl:px-12">
        <section aria-labelledby="objetivos">
          <h2 id="objetivos" className="mb-4 text-lg font-bold">
            ¿Qué lograrás?
          </h2>
          <Tarjeta>
            <ul className="flex flex-col gap-3">
              {curso.objetivos.map((o) => (
                <li key={o} className="flex gap-3 text-sm text-text-2">
                  <Target aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent" />
                  {o}
                </li>
              ))}
            </ul>
          </Tarjeta>
        </section>
        <section aria-labelledby="temario">
          <h2 id="temario" className="mb-4 text-lg font-bold">
            Temario
          </h2>
          <Modulos modulos={modulos} pronto={pronto} />
        </section>
      </div>
    </main>
  );
}
