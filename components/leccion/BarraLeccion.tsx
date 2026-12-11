"use client";

import BarraProgreso from "@/components/ui/BarraProgreso";
import { useProgreso } from "@/lib/progreso/contexto";

/** Avance de una lección: actividades resueltas de las que tiene (ids de bloque) o, si no tiene, si ya se terminó. */
export function avanceLeccion(estado: ReturnType<typeof useProgreso>["estado"], leccionKey: string, ids: string[]) {
  const hechas = ids.filter((id) => estado.actividades[`${leccionKey}#${id}`]?.correcto === true).length;
  const completa = Boolean(estado.lecciones[leccionKey]);
  const pct = ids.length ? Math.round((hechas / ids.length) * 100) : completa ? 100 : 0;
  const detalle = ids.length ? `Actividades resueltas: ${hechas} de ${ids.length}` : "Avance de la lección";
  return { hechas, completa, pct, detalle };
}

/** Barra larga con el porcentaje y, si hay actividades, cuántas van. Va en el banner de la lección. */
export default function BarraLeccion({ leccionKey, ids, className = "" }: { leccionKey: string; ids: string[]; className?: string }) {
  const { estado } = useProgreso();
  const { pct, detalle } = avanceLeccion(estado, leccionKey, ids);
  return (
    <div className={className}>
      <div className="flex items-center gap-3">
        <BarraProgreso value={pct} etiqueta={detalle} />
        <span aria-hidden="true" className="w-10 shrink-0 text-right text-xs font-bold text-logro">
          {pct}%
        </span>
      </div>
      {ids.length > 0 && (
        <p aria-hidden="true" className="mt-1 text-xs text-text-3">
          {detalle}
        </p>
      )}
    </div>
  );
}
