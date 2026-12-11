"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, ChevronDown, Circle, CircleDashed, ListOrdered } from "lucide-react";
import { ETIQUETA_NEUTRA } from "@/components/curso/datos";
import { useProgreso } from "@/lib/progreso/contexto";

type Props = {
  modulo: string;
  actual: string;
  lecciones: { key: string; titulo: string; minutos: number; disponible: boolean }[];
};

const foco = "focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent";

/** Índice del módulo: lista fija en escritorio; en celular se despliega con un botón. */
export default function IndiceModulo({ modulo, actual, lecciones }: Props) {
  const [abierto, setAbierto] = useState(false);
  const { estado } = useProgreso();
  const n = lecciones.findIndex((l) => l.key === actual) + 1;

  return (
    <nav aria-label="Índice del módulo" className="lg:sticky lg:top-[10.75rem] lg:self-start">
      <button
        type="button"
        aria-expanded={abierto}
        aria-controls="indice-modulo"
        onClick={() => setAbierto(!abierto)}
        className={`flex min-h-11 w-full items-center gap-3 rounded-lg border border-border bg-surface px-4 py-2 text-left text-sm lg:hidden ${foco}`}
      >
        <ListOrdered aria-hidden="true" className="size-4 shrink-0 text-accent" />
        <span className="flex-1 font-semibold">Lecciones del módulo</span>
        <span className="text-xs text-text-3">
          Lección {n} de {lecciones.length}
        </span>
        <ChevronDown aria-hidden="true" className={`size-4 shrink-0 text-text-3 ${abierto ? "rotate-180" : ""}`} />
      </button>

      <div id="indice-modulo" className={`${abierto ? "mt-2" : "hidden"} rounded-lg border border-border bg-surface lg:block`}>
        <p className="border-b border-border-soft px-4 py-3 text-xs font-bold uppercase tracking-wide text-text-3">{modulo}</p>
        <ol className="p-2">
          {lecciones.map((l) => {
            const hecha = Boolean(estado.lecciones[l.key]);
            const esActual = l.key === actual;
            return (
              <li key={l.key}>
                {l.disponible ? (
                  <Link
                    href={`/cursos/${l.key}`}
                    aria-current={esActual ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm ${
                      esActual ? "bg-surface-2 font-semibold text-text shadow-[inset_2px_0_0_var(--accent)]" : "hover:bg-surface-2"
                    } ${foco}`}
                  >
                    {hecha ? (
                      <CheckCircle2 aria-hidden="true" className="size-4 shrink-0 text-logro" />
                    ) : (
                      <Circle aria-hidden="true" className="size-4 shrink-0 text-text-3" />
                    )}
                    <span className="min-w-0 flex-1">
                      {l.titulo}
                      {hecha && <span className="sr-only"> (completada)</span>}
                    </span>
                    <span className="shrink-0 text-xs text-text-3">{l.minutos} min</span>
                  </Link>
                ) : (
                  <div className="flex items-center gap-3 px-3 py-2.5 text-sm text-text-2">
                    <CircleDashed aria-hidden="true" className="size-4 shrink-0 text-text-3" />
                    <span className="min-w-0 flex-1">
                      {l.titulo}
                      <span className={`ml-2 inline-block whitespace-nowrap align-middle ${ETIQUETA_NEUTRA}`}>En preparación</span>
                    </span>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}
