"use client";

import BarraProgreso from "@/components/ui/BarraProgreso";
import { useProgreso } from "@/lib/progreso/contexto";

/** Barra + "X de Y lecciones disponibles": el % cuenta solo lecciones con archivo, y eso se dice en pantalla. */
export default function AvanceLecciones({ claves, etiqueta }: { claves: string[]; etiqueta: string }) {
  const { estado } = useProgreso();
  const hechas = claves.filter((k) => estado.lecciones[k]).length;
  const pct = Math.round((hechas / claves.length) * 100);
  const detalle = `${hechas} de ${claves.length} ${claves.length === 1 ? "lección disponible" : "lecciones disponibles"}`;
  return (
    <div>
      <div className="flex items-center gap-3">
        <BarraProgreso value={pct} etiqueta={`${etiqueta}: ${detalle}`} />
        <span aria-hidden="true" className="w-10 shrink-0 text-right text-xs font-bold text-logro">
          {pct || 0}%
        </span>
      </div>
      {/* Ya va en el nombre de la barra: oculto al lector para no leerlo dos veces. */}
      <p aria-hidden="true" className="mt-1 text-xs text-text-3">
        {detalle}
      </p>
    </div>
  );
}
