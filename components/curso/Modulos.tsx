"use client";

import Link from "next/link";
import { Check, CheckCircle2, Circle, CircleDashed } from "lucide-react";
import AvanceLecciones from "@/components/progreso/AvanceLecciones";
import { useProgreso } from "@/lib/progreso/contexto";
import { ETIQUETA_NEUTRA, duracion, minutosDe } from "./datos";

export type ModuloVista = {
  id: string;
  num: string;
  titulo: string;
  descripcion: string;
  lecciones: { key: string; titulo: string; minutos: number; disponible: boolean }[];
};

/** Temario: módulos con avance (solo lecciones con archivo) y lecciones con check al completarse. */
export default function Modulos({ modulos, pronto }: { modulos: ModuloVista[]; pronto: boolean }) {
  const { estado } = useProgreso();
  const hecha = (key: string) => Boolean(estado.lecciones[key]);
  const siguiente = modulos.flatMap((m) => m.lecciones).find((l) => l.disponible && !hecha(l.key))?.key;

  return (
    <ol className="flex flex-col gap-3">
      {modulos.map((m) => {
        const disponibles = m.lecciones.filter((l) => l.disponible);
        const hechas = disponibles.filter((l) => hecha(l.key)).length;
        const completo = disponibles.length > 0 && hechas === disponibles.length;
        const sinArchivo = pronto || disponibles.length === 0;
        return (
          <li key={m.id} className="rounded-lg border border-border bg-surface">
            <div className="flex items-start gap-4 p-4 md:p-5">
              <span
                aria-hidden="true"
                className={`flex size-10 shrink-0 items-center justify-center rounded-sm border text-sm font-bold ${
                  completo
                    ? "border-logro bg-logro text-on-logro"
                    : hechas > 0
                      ? "border-accent-brd bg-accent-dim text-accent"
                      : "border-border bg-bg text-text-3"
                }`}
              >
                {completo ? <Check className="size-5" /> : m.num}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <h3 className="font-semibold leading-snug">{m.titulo}</h3>
                  {sinArchivo ? (
                    <span className={ETIQUETA_NEUTRA}>{pronto ? "Próximamente" : "En preparación"}</span>
                  ) : (
                    <span className={`text-xs font-semibold ${completo ? "text-logro" : "text-text-3"}`}>
                      {completo ? "Completo" : hechas > 0 ? "En curso" : "Sin iniciar"}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-text-2">{m.descripcion}</p>
                {m.lecciones.length > 0 && (
                  <p className="mt-1 text-xs text-text-3">
                    {m.lecciones.length} lecciones · {duracion(minutosDe(m.lecciones))}
                  </p>
                )}
                {!sinArchivo && (
                  <div className="mt-3 max-w-md">
                    <AvanceLecciones claves={disponibles.map((l) => l.key)} etiqueta={`Avance de ${m.titulo}`} />
                  </div>
                )}
              </div>
            </div>

            {m.lecciones.length > 0 && (
              <ol className="border-t border-border-soft p-2">
                {m.lecciones.map((l) => {
                  const lista = hecha(l.key);
                  const meta = (
                    <span className="flex shrink-0 flex-col items-end gap-0.5 text-xs">
                      {lista && <span className="font-semibold text-logro">Completada</span>}
                      {l.key === siguiente && <span className="font-semibold text-accent">Sigue aquí</span>}
                      <span className="text-text-3">{l.minutos} min</span>
                    </span>
                  );
                  return (
                    <li key={l.key}>
                      {l.disponible && !pronto ? (
                        <Link
                          href={`/cursos/${l.key}`}
                          className="flex items-center gap-3 rounded-md px-3 py-2.5 hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent"
                        >
                          {lista ? (
                            <CheckCircle2 aria-hidden="true" className="size-5 shrink-0 text-logro" />
                          ) : (
                            <Circle aria-hidden="true" className="size-5 shrink-0 text-text-3" />
                          )}
                          <span className="min-w-0 flex-1 text-sm font-medium">{l.titulo}</span>
                          {meta}
                        </Link>
                      ) : (
                        <div className="flex items-center gap-3 px-3 py-2.5 text-text-2">
                          <CircleDashed aria-hidden="true" className="size-5 shrink-0 text-text-3" />
                          <span className="min-w-0 flex-1 text-sm">
                            {l.titulo}
                            {!pronto && (
                              <span className={`ml-2 inline-block whitespace-nowrap align-middle ${ETIQUETA_NEUTRA}`}>
                                En preparación
                              </span>
                            )}
                          </span>
                          <span className="shrink-0 text-xs text-text-3">{l.minutos} min</span>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
          </li>
        );
      })}
    </ol>
  );
}
