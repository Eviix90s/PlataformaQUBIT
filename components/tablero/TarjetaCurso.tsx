import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ETIQUETA_NEUTRA, ICONO_CURSO, duracion, estiloPortada, minutosDe, portadaDeCurso, totalLecciones } from "@/components/curso/datos";
import AvanceLecciones from "@/components/progreso/AvanceLecciones";
import type { Curso } from "@/lib/contenido/tipos";

type Props = { curso: Curso; claves: string[]; vista: "cuadricula" | "lista"; idTitulo: string };

export default function TarjetaCurso({ curso, claves, vista, idTitulo }: Props) {
  const Icono = ICONO_CURSO[curso.id];
  const activo = curso.estado === "activo";
  const lecciones = totalLecciones(curso);
  const meta = [
    `${curso.modulos.length} ${curso.modulos.length === 1 ? "módulo" : "módulos"}`,
    lecciones > 0 && `${lecciones} lecciones`,
    lecciones > 0 && duracion(minutosDe(curso.modulos.flatMap((m) => m.lecciones))),
  ].filter(Boolean);
  const lista = vista === "lista";
  const foto = portadaDeCurso(curso.id);
  const marco = `relative overflow-hidden rounded-lg border border-border bg-surface ${
    activo
      ? "transition-colors hover:border-accent-brd has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-accent"
      : ""
  }`;
  const icono = (
    <span
      aria-hidden="true"
      className={`flex size-11 shrink-0 items-center justify-center rounded-md border ${
        activo ? `border-accent-brd text-accent ${foto && !lista ? "bg-surface" : "bg-accent-dim"}` : "border-border bg-surface text-text-3"
      }`}
    >
      <Icono className="size-5" />
    </span>
  );
  const avance = (
    <>
      <AvanceLecciones claves={claves} etiqueta={`Avance en ${curso.titulo}`} />
      <span aria-hidden="true" className="flex items-center gap-1 text-sm font-semibold text-accent">
        Entrar al curso <ArrowRight className="size-4" />
      </span>
    </>
  );
  const titulo = (
    <h3 id={idTitulo} className="font-display text-lg font-semibold leading-snug tracking-tight">
      {activo ? (
        // Enlace estirado: toda la tarjeta es clicable, pero hay un solo enlace con nombre claro.
        <Link href={`/cursos/${curso.id}`} className="outline-none after:absolute after:inset-0">
          {curso.titulo}
        </Link>
      ) : (
        curso.titulo
      )}
    </h3>
  );

  if (lista) {
    return (
      <article aria-labelledby={idTitulo} className={`${marco} flex flex-col gap-4 p-4 md:flex-row md:items-center md:gap-5`}>
        {icono}
        <div className="min-w-0 flex-1">
          {titulo}
          <p className="mt-1 text-sm text-text-2">{curso.descripcion}</p>
          <p className="mt-2 text-xs text-text-3">{meta.join(" · ")}</p>
        </div>
        <div className="flex flex-col gap-2 md:w-56 md:shrink-0">
          {activo ? (
            avance
          ) : (
            <span className={`${ETIQUETA_NEUTRA} self-start`}>Próximamente</span>
          )}
        </div>
      </article>
    );
  }

  return (
    <article aria-labelledby={idTitulo} className={`${marco} flex h-full flex-col`}>
      <div className={`relative flex items-start justify-between gap-3 border-b border-border-soft bg-surface-2 px-5 py-4 ${foto ? "h-36" : ""}`}>
        {foto && (
          // Vista previa de la portada del curso (decorativa). El ícono y la etiqueta van encima, con fondo sólido.
          <div
            aria-hidden="true"
            data-foto-curso
            className={`absolute inset-0 bg-cover ${activo ? "" : "opacity-50 grayscale"}`}
            style={estiloPortada(foto)}
          />
        )}
        <span className="relative">{icono}</span>
        {activo ? (
          <span className="relative inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-2 px-2.5 py-0.5 text-xs font-semibold text-text-2">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-logro" />
            {curso.id === "primeros-pasos" ? "Recomendado" : "Disponible"}
          </span>
        ) : (
          <span className={`${ETIQUETA_NEUTRA} relative`}>Próximamente</span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        {titulo}
        <p className="mt-1 flex-1 text-sm text-text-2">{curso.descripcion}</p>
        <p className="mt-3 text-xs text-text-3">{meta.join(" · ")}</p>
        <div className="mt-4">
          {activo ? (
            <div className="flex flex-col gap-2">{avance}</div>
          ) : (
            <p className="text-sm font-semibold text-text-3">Disponible pronto</p>
          )}
        </div>
      </div>
    </article>
  );
}
