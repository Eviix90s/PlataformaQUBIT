import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ChevronRight, Clock } from "lucide-react";
import { pintarSimples } from "@/components/leccion/BloquesSimples";
import IndiceModulo from "@/components/leccion/IndiceModulo";
import NavegacionLeccion from "@/components/leccion/NavegacionLeccion";
import RenderBloques from "@/components/leccion/RenderBloques";
import { clavesConArchivo, obtenerCurso, obtenerLeccion, rutasDeLecciones } from "@/lib/contenido/cargar";
import type { CursoId } from "@/lib/contenido/tipos";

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

  return (
    <main className="mx-auto w-full max-w-7xl px-4 pt-6 pb-16 md:px-6">
      <div className="grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-10">
        <IndiceModulo
          modulo={`${modulo.num} · ${modulo.titulo}`}
          actual={key}
          lecciones={modulo.lecciones.map((l) => {
            const k = `${cursoId}/${modulo.id}/${l.id}`;
            return { key: k, titulo: l.titulo, minutos: l.minutos, disponible: conArchivo.has(k) };
          })}
        />

        <article aria-labelledby="leccion-titulo" className="min-w-0 max-w-3xl">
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
          <h1 id="leccion-titulo" className="mt-3 font-display text-3xl font-semibold leading-tight tracking-tight md:text-4xl">
            {leccion.titulo}
          </h1>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-text-2">
            <Clock aria-hidden="true" className="size-4 text-accent" />
            {leccion.minutos} min
          </p>

          <RenderBloques leccionKey={key} bloques={leccion.bloques} simples={pintarSimples(leccion.bloques)} />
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
