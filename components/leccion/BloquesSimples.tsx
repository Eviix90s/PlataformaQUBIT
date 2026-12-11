import type { ComponentType, ReactNode } from "react";
import Markdown from "react-markdown";
import { ExternalLink, MessageCircleQuestion, School } from "lucide-react";
import ImagenAmpliable from "./ImagenAmpliable";
import { esActividad, type Bloque, type TipoSimple, type ValorDe } from "@/lib/contenido/tipos";

// Componentes de servidor: llegan ya pintados a RenderBloques, así react-markdown no viaja al navegador.
type PropsDe<K extends TipoSimple> = { valor: ValorDe<K> };

const ETIQUETA = "mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide";

/** Pregunta de entrada que abre la lección. */
export function Gancho({ valor }: PropsDe<"gancho">) {
  return (
    <div className="rounded-lg border border-border bg-surface-2 p-5">
      <p className={`${ETIQUETA} text-text-3`}>
        <MessageCircleQuestion aria-hidden="true" className="size-4" />
        Para empezar
      </p>
      <p className="font-display text-lg font-semibold leading-snug md:text-xl">{valor.pregunta}</p>
    </div>
  );
}

// El h1 de la página es el título de la lección: los encabezados del Markdown bajan un nivel.
const ENCABEZADOS = { h1: "h2", h2: "h3", h3: "h4", h4: "h5", h5: "h6" } as const;

/** Explicación breve en Markdown. skipHtml: las etiquetas HTML crudas se descartan (su texto se conserva). */
export function Texto({ valor }: PropsDe<"texto">) {
  return (
    <div className="text-[15px] leading-relaxed text-text-2 [&_:is(h2,h3,h4,h5,h6)]:font-display [&_:is(h2,h3,h4,h5,h6)]:font-semibold [&_:is(h2,h3,h4,h5,h6)]:text-text [&_a]:font-semibold [&_a]:text-accent [&_a]:underline [&_h2]:text-xl [&_h3]:text-lg [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_strong]:text-text [&_ul]:list-disc [&_ul]:pl-5 [&>*+*]:mt-4">
      <Markdown skipHtml components={ENCABEZADOS}>
        {valor.markdown}
      </Markdown>
    </div>
  );
}

/** "Llévalo a tu aula": una idea aplicable en la materia del docente. */
export function Aula({ valor }: PropsDe<"aula">) {
  return (
    <div className="rounded-lg border border-accent-brd bg-accent-dim p-5">
      <p className={`${ETIQUETA} text-accent`}>
        <School aria-hidden="true" className="size-4" />
        Llévalo a tu aula
      </p>
      <p className="text-[15px] leading-relaxed">{valor.idea}</p>
    </div>
  );
}

export function Video({ valor }: PropsDe<"video">) {
  return (
    <figure>
      <iframe
        src={valor.url}
        title={valor.titulo}
        loading="lazy"
        allow="encrypted-media; picture-in-picture; fullscreen"
        referrerPolicy="strict-origin-when-cross-origin"
        className="aspect-video w-full rounded-lg border border-border bg-surface-2"
      />
      <figcaption className="mt-2 text-sm">
        <a
          href={valor.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-sm font-semibold text-accent underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Ver «{valor.titulo}» en otra pestaña
          <ExternalLink aria-hidden="true" className="size-3.5" />
        </a>
      </figcaption>
    </figure>
  );
}

/** Captura de la plataforma con su explicación. Todas las capturas se guardan a 1568 × 720. */
export function Imagen({ valor }: PropsDe<"imagen">) {
  return (
    <figure>
      <ImagenAmpliable src={valor.src} alt={valor.alt} />
      <figcaption className="mt-2 text-sm text-text-3">{valor.pie}</figcaption>
    </figure>
  );
}

const SIMPLES: { [K in TipoSimple]: ComponentType<PropsDe<K>> } = { texto: Texto, gancho: Gancho, aula: Aula, video: Video, imagen: Imagen };

/** Bloques sin interacción de la lección, pintados en el servidor, por id de bloque (para RenderBloques). */
export function pintarSimples(bloques: Bloque[]): Record<string, ReactNode> {
  return Object.fromEntries(
    bloques
      .filter((b) => !esActividad(b.discriminant))
      .map((b) => {
        const Simple = SIMPLES[b.discriminant as TipoSimple] as ComponentType<{ valor: Bloque["value"] }>;
        return [b.value.id, <Simple key={b.value.id} valor={b.value} />];
      }),
  );
}
