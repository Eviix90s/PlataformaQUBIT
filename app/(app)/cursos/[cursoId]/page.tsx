import type { Metadata } from "next";
import { notFound } from "next/navigation";
import VistaCurso from "@/components/curso/VistaCurso";
import { obtenerCursos } from "@/lib/contenido/cargar";

type Props = { params: Promise<{ cursoId: string }> };

// Página 100% estática: una ruta no listada espera el render completo en vez de servir el shell con 200,
// así notFound() responde un 404 real (R12).
export const ensureStatic = "navigation";
export const instant = false; // params se lee fuera de <Suspense> a propósito (ver arriba)

export function generateStaticParams() {
  return obtenerCursos().map((c) => ({ cursoId: c.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { cursoId } = await params;
  return { title: `${obtenerCursos().find((c) => c.id === cursoId)?.titulo ?? "Curso"} — QUBIT` };
}

export default async function PaginaCurso({ params }: Props) {
  // Se valida antes de cualquier <Suspense>: así un id desconocido responde 404 real, no 200 (R12).
  const { cursoId } = await params;
  if (!obtenerCursos().some((c) => c.id === cursoId)) notFound();
  return <VistaCurso cursoId={cursoId} />;
}
