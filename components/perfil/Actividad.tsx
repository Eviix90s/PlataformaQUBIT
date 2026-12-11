"use client";

import { useState } from "react";
import { Camera, Hand, Lock, Trophy, type LucideIcon } from "lucide-react";
import { GENERICAS } from "@/components/progreso/Insignias";
import BarraProgreso from "@/components/ui/BarraProgreso";
import { usePerfil } from "@/lib/perfil";
import { useProgreso } from "@/lib/progreso/contexto";
import type { IndiceModulos } from "@/lib/progreso/tipos";

const PESTANAS = ["Insignias", "Publicaciones", "Comentarios", "Reacciones"] as const;
type Pestana = (typeof PESTANAS)[number];
// Llegan con la comunidad (cuentas): por ahora solo dicen qué habrá ahí.
const VACIO: Record<Exclude<Pestana, "Insignias">, string> = {
  Publicaciones: "Aún no hay publicaciones. Podrás publicar cuando llegue la comunidad de QUBIT.",
  Comentarios: "Aún no hay comentarios. Aquí verás lo que comentes en las publicaciones de otros.",
  Reacciones: "Aún no hay reacciones. Aquí verás las publicaciones a las que les des me gusta.",
};

interface Insignia { id: string; nombre: string; como: string; Icono: LucideIcon; actual: number; meta: number; unidad: string; ganada: boolean }

/** Todas las insignias con su avance: las de estudio salen del progreso guardado y las de perfil, del perfil. */
function useInsignias(indice: IndiceModulos, cursos: { id: string; titulo: string }[]): Insignia[] {
  const { estado, racha } = useProgreso();
  const perfil = usePerfil();
  const hechas = (claves: string[]) => claves.filter((k) => k in estado.lecciones).length;
  const lecciones = Object.keys(estado.lecciones).length;
  const aciertos = Object.values(estado.actividades).filter((a) => a.correcto).length;
  const modulos = Object.values(indice).filter((ls) => ls.length > 0);
  const mejorModulo = Math.max(0, ...modulos.map((ls) => Math.round((hechas(ls) / ls.length) * 100)));
  const avance: Record<string, [number, number, string]> = {
    "primera-leccion": [lecciones, 1, "lección"],
    "primer-modulo": [mejorModulo, 100, "% del módulo más avanzado"],
    "cinco-lecciones": [lecciones, 5, "lecciones"],
    "diez-aciertos": [aciertos, 10, "aciertos"],
    "racha-3": [racha, 3, "días"],
    "racha-7": [racha, 7, "días"],
    "racha-30": [racha, 30, "días"],
  };
  const ganadas = new Set(estado.insignias);
  const deEstudio = GENERICAS.map((g) => {
    const [actual, meta, unidad] = avance[g.id] ?? [0, 1, ""];
    const ganada = ganadas.has(g.id);
    return { ...g, actual: ganada ? meta : Math.min(actual, meta), meta, unidad, ganada };
  });
  const dePerfil = [
    { id: "hola-mundo", nombre: "Hola, mundo", como: "Escribe tu “Acerca de mí” en el perfil.", Icono: Hand, ganada: perfil.acerca !== "" },
    { id: "foto-lista", nombre: "Foto lista", como: "Sube una foto a tu perfil.", Icono: Camera, ganada: perfil.foto !== "" },
  ].map((i) => ({ ...i, actual: Number(i.ganada), meta: 1, unidad: "" }));
  const deCurso = cursos.flatMap((c) => {
    const claves = Object.entries(indice).flatMap(([modulo, ls]) => (modulo.startsWith(`${c.id}/`) ? ls : []));
    if (claves.length === 0) return []; // curso sin lecciones publicadas: todavía no se puede ganar
    return [{ id: `curso-${c.id}`, nombre: `Curso completo: ${c.titulo}`, como: "Termina todas las lecciones del curso.", Icono: Trophy, actual: hechas(claves), meta: claves.length, unidad: "lecciones", ganada: ganadas.has(`curso-${c.id}`) }];
  });
  // Ganadas primero; el orden entre iguales se conserva.
  return [...deEstudio, ...dePerfil, ...deCurso].sort((a, b) => Number(b.ganada) - Number(a.ganada));
}

function Mosaico({ insignias }: { insignias: Insignia[] }) {
  const [elegida, setElegida] = useState<string | null>(null);
  const detalle = insignias.find((i) => i.id === elegida);
  const pct = (i: Insignia) => Math.round((i.actual / i.meta) * 100);
  return (
    <>
      <p className="mb-4 text-sm text-text-2">
        <span className="font-display font-semibold text-text">{insignias.filter((i) => i.ganada).length}</span> de {insignias.length} ganadas. Toca una insignia para ver cómo conseguirla.
      </p>
      <ul aria-label="Insignias" className="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-3">
        {insignias.map((i) => (
          <li key={i.id}>
            <button
              type="button"
              aria-pressed={elegida === i.id}
              onClick={() => setElegida(elegida === i.id ? null : i.id)}
              className={`flex w-full flex-col items-center gap-2 rounded-lg border p-3 text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                elegida === i.id ? "border-accent" : "border-border-soft hover:border-border"
              }`}
            >
              <span
                aria-hidden="true"
                className={`relative grid size-16 place-items-center overflow-hidden rounded-xl border ${
                  i.ganada ? "border-logro/35 bg-logro/10 text-logro" : "border-border bg-surface-2 text-text-3"
                }`}
              >
                <i.Icono className="size-7" />
                {!i.ganada && <Lock className="absolute right-1 top-1 size-3" />}
                {!i.ganada && <span className="absolute inset-x-0 bottom-0 h-1 bg-logro" style={{ width: `${pct(i)}%` }} />}
              </span>
              <span className={`break-words text-xs font-semibold leading-tight ${i.ganada ? "" : "text-text-2"}`}>{i.nombre}</span>
              <span className="sr-only">{i.ganada ? "Ganada" : `Bloqueada, ${pct(i)}%`}</span>
            </button>
          </li>
        ))}
      </ul>
      <div aria-live="polite">
        {detalle && (
          <div className="mt-4 rounded-lg border border-border bg-surface p-4">
            <p className="font-semibold">{detalle.nombre}</p>
            <p className="mt-1 text-sm text-text-2">{detalle.como}</p>
            <BarraProgreso value={pct(detalle)} etiqueta={`Avance de ${detalle.nombre}`} className="mt-3" />
            <p className="mt-2 flex justify-between gap-2 text-xs text-text-3">
              <span>{detalle.ganada ? "Ganada" : detalle.unidad ? `${detalle.actual} de ${detalle.meta} ${detalle.unidad}` : "Pendiente"}</span>
              <span className="font-display">{pct(detalle)}%</span>
            </p>
          </div>
        )}
      </div>
    </>
  );
}

/** "Actividad" del perfil: insignias con su avance y, cuando haya comunidad, publicaciones, comentarios y reacciones. */
export default function Actividad({ indice, cursos }: { indice: IndiceModulos; cursos: { id: string; titulo: string }[] }) {
  const [activa, setActiva] = useState<Pestana>("Insignias");
  const insignias = useInsignias(indice, cursos);
  return (
    <>
      <div role="tablist" aria-label="Actividad" className="mb-5 flex flex-wrap gap-1 border-b border-border">
        {PESTANAS.map((p) => (
          <button
            key={p}
            type="button"
            role="tab"
            id={`actividad-${p}`}
            aria-selected={activa === p}
            aria-controls="panel-actividad"
            onClick={() => setActiva(p)}
            className={`-mb-px min-h-10 border-b-2 px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
              activa === p ? "border-accent text-text" : "border-transparent text-text-2 hover:text-text"
            }`}
          >
            {p}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="panel-actividad" aria-labelledby={`actividad-${activa}`}>
        {activa === "Insignias" ? (
          <Mosaico insignias={insignias} />
        ) : (
          <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-text-2">
            <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-text-3">Próximamente</span>
            {VACIO[activa]}
          </p>
        )}
      </div>
    </>
  );
}
