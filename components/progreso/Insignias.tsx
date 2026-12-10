"use client";

import { Flag, Flame, Layers, Lock, Trophy } from "lucide-react";
import { useProgreso } from "@/lib/progreso/contexto";

// Las 3 genéricas siempre se ven (bloqueadas en gris) para que el docente sepa qué puede ganar.
const GENERICAS = [
  { id: "primera-leccion", nombre: "Primera lección", como: "Completa tu primera lección.", Icono: Flag },
  { id: "primer-modulo", nombre: "Primer módulo", como: "Termina todas las lecciones de un módulo.", Icono: Layers },
  { id: "racha-3", nombre: "Racha de 3 días", como: "Estudia tres días seguidos.", Icono: Flame },
];

/** Nombre para la campana; las de curso completo no traen aquí el título del curso. */
export const nombreInsignia = (id: string) => GENERICAS.find((g) => g.id === id)?.nombre ?? "Curso completo";

export default function Insignias({ cursos, className = "" }: { cursos: { id: string; titulo: string }[]; className?: string }) {
  const { estado } = useProgreso();
  const ganadas = new Set(estado.insignias);
  const items = [
    ...GENERICAS.map((g) => ({ ...g, ganada: ganadas.has(g.id) })),
    ...cursos
      .filter((c) => ganadas.has(`curso-${c.id}`))
      .map((c) => ({ id: `curso-${c.id}`, nombre: `Curso completo: ${c.titulo}`, como: "", Icono: Trophy, ganada: true })),
  ].sort((a, b) => Number(b.ganada) - Number(a.ganada));

  return (
    <ul aria-label="Insignias" className={`grid gap-2 ${className}`}>
      {items.map(({ id, nombre, como, Icono, ganada }) => (
        <li key={id} className="flex items-center gap-3 rounded-md border border-border-soft p-3">
          <span
            aria-hidden="true"
            className={`flex size-10 shrink-0 items-center justify-center rounded-sm border ${
              ganada ? "border-logro/35 bg-logro/10 text-logro" : "border-border bg-surface-2 text-text-3"
            }`}
          >
            {ganada ? <Icono className="size-5" /> : <Lock className="size-4" />}
          </span>
          <span className="min-w-0">
            <span className={`block text-sm font-semibold ${ganada ? "" : "text-text-2"}`}>{nombre}</span>
            <span className="block text-xs text-text-3">{ganada ? "Ganada" : `Bloqueada · ${como}`}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
