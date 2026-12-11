import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ChevronRight, Clock } from "lucide-react";
import { pintarSimples } from "@/components/leccion/BloquesSimples";
import IndiceModulo from "@/components/leccion/IndiceModulo";
import NavegacionLeccion from "@/components/leccion/NavegacionLeccion";
import { portadaDeLeccion } from "@/components/curso/datos";
import BarraLeccion from "@/components/leccion/BarraLeccion";
import FondoLeccion from "@/components/leccion/FondoLeccion";
import RenderBloques from "@/components/leccion/RenderBloques";
import { clavesConArchivo, obtenerCurso, obtenerLeccion, rutasDeLecciones } from "@/lib/contenido/cargar";
import { esActividad, type CursoId } from "@/lib/contenido/tipos";

type Params = { cursoId: string; moduloId: string; leccionId: string };
type Props = { params: Promise<Params> };

// Página 100% estática: una ruta no listada espera el render completo en vez de servir el shell con 200,
// así notFound() responde un 404 real (R12).
export const ensureStatic = "navigation";
export const instant = false; // params se lee fuera de <Suspense> a propósito (ver arriba)

export function generateStaticParams() {
  return rutasDeLecciones();
}

/** Lecciones con archivo del curso, en orden; null si la ruta no es una de ellas. */
function ubicar({ cursoId, moduloId, leccionId }: Params) {
  const claves = rutasDeLecciones()
    .filter((r) => r.cursoId === cursoId)
    .map((r) => `${r.cursoId}/${r.moduloId}/${r.leccionId}`);
  const i = claves.indexOf(`${cursoId}/${moduloId}/${leccionId}`);
  return i < 0 ? null : { claves, i };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await params;
  if (!ubicar(p)) return { title: "Lección — QUBIT" };
  return { title: `${obtenerLeccion(p.cursoId as CursoId, p.moduloId, p.leccionId).titulo} — QUBIT` };
}

export default async function PaginaLeccion({ params }: Props) {
  // Se valida antes de cualquier <Suspense>: así una ruta desconocida responde 404 real (R12).
  const p = await params;
  const lugar = ubicar(p);
  if (!lugar) notFound();

  const cursoId = p.cursoId as CursoId;
  const curso = obtenerCurso(cursoId);
  const modulo = curso.modulos.find((m) => m.id === p.moduloId)!;
  const leccion = obtenerLeccion(cursoId, p.moduloId, p.leccionId);
  const key = lugar.claves[lugar.i];
  const conArchivo = clavesConArchivo();
  const ruta = (k?: string) => k && `/cursos/${k}`;
  const fondo = portadaDeLeccion(`${cursoId}/${p.moduloId}`);

  return (
    <main className="w-full pb-16">
      {/*
        Banner de lado a lado, igual que el del curso, con el avance adentro. Al bajar se queda pegado bajo el encabezado
        y solo se ve su franja de abajo (título y barra): top negativo = alto del encabezado + franja − alto del banner.
        Por eso el alto es fijo. shortcut: un título de más de 3 renglones se recortaría; si aparece uno, subir --alto.
      */}
      <section
        data-cabecera-leccion
        className={`sticky top-[calc(7.0625rem+var(--franja)-var(--alto))] z-[5] h-[var(--alto)] overflow-hidden border-b border-border bg-surface [--franja:5.75rem] lg:top-[calc(4.0625rem+var(--franja)-var(--alto))] ${fondo ? "[--alto:19rem] lg:[--alto:27rem]" : "[--alto:17rem] lg:[--alto:19rem]"}`}
      >
        {fondo && (
          <>
            <FondoLeccion fondo={fondo} />
            <div aria-hidden="true" className="absolute inset-0 bg-surface/85 md:bg-transparent md:bg-linear-to-r md:from-surface md:from-26% md:via-surface/45 md:via-38% md:to-transparent md:to-52%" />
          </>
        )}
        <div className="relative flex h-full w-full flex-col px-4 md:px-8 xl:px-12">
          <div className="flex min-h-0 flex-1 flex-col justify-center">
          <nav aria-label="Ruta de navegación">
            <ol className="flex flex-wrap items-center gap-1.5 text-sm text-text-2">
              <li>
                <Link
                  href={`/cursos/${cursoId}`}
                  className="rounded-sm font-semibold hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  {curso.titulo}
                </Link>
              </li>
              <li aria-hidden="true">
                <ChevronRight className="size-3.5 text-text-3" />
              </li>
              <li>
                <span className="font-semibold text-accent">{modulo.num}</span> {modulo.titulo}
              </li>
            </ol>
          </nav>
          <h1 id="leccion-titulo" className="mt-3 max-w-3xl font-display text-3xl font-semibold leading-tight tracking-tight md:text-5xl">
            {leccion.titulo}
          </h1>
          <p className="mt-3 flex items-center gap-1.5 text-sm text-text-2">
            <Clock aria-hidden="true" className="size-4 text-accent" />
            {leccion.minutos} min
          </p>
          </div>
          {/* Franja que queda a la vista al bajar: el título en corto y una barra de avance chica. */}
          <div className="flex h-[var(--franja)] shrink-0 flex-col justify-center">
            <p aria-hidden="true" className="mb-1.5 truncate text-sm font-semibold">
              {leccion.titulo}
            </p>
            <BarraLeccion leccionKey={key} ids={leccion.bloques.filter((b) => esActividad(b.discriminant)).map((b) => b.value.id)} className="w-full max-w-64" />
          </div>
        </div>
      </section>

      {/* Sin ancho máximo: índice del módulo a la izquierda y la lección ocupa el resto. */}
      <div className="grid w-full gap-6 px-4 pt-6 md:px-8 lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-10 xl:px-12">
        <IndiceModulo
          modulo={`${modulo.num} · ${modulo.titulo}`}
          actual={key}
          lecciones={modulo.lecciones.map((l) => {
            const k = `${cursoId}/${modulo.id}/${l.id}`;
            return { key: k, titulo: l.titulo, minutos: l.minutos, disponible: conArchivo.has(k) };
          })}
        />

        <article aria-labelledby="leccion-titulo" className="min-w-0">
          <RenderBloques leccionKey={key} bloques={leccion.bloques} simples={pintarSimples(leccion.bloques)} barra={false} />
          <NavegacionLeccion
            leccionKey={key}
            cursoHref={`/cursos/${cursoId}`}
            anterior={ruta(lugar.claves[lugar.i - 1])}
            siguiente={ruta(lugar.claves[lugar.i + 1])}
          />
        </article>
      </div>
    </main>
  );
}
