"use client";

import { Flame, User } from "lucide-react";
import BarraProgreso from "@/components/ui/BarraProgreso";
import Tarjeta from "@/components/ui/Tarjeta";
import { useProgreso } from "@/lib/progreso/contexto";

/** Perfil de invitado con nivel, XP y racha (Tablero y Perfil). */
export default function ResumenNivel() {
  const { xp, nivel, racha } = useProgreso();
  return (
    <Tarjeta>
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="flex size-12 shrink-0 items-center justify-center rounded-full bg-linear-135 from-logro to-violet text-on-logro"
        >
          <User className="size-6" />
        </span>
        <div>
          <p className="font-bold leading-tight">Modo invitado</p>
          <p className="text-xs text-text-3">Tu avance se guarda en este navegador.</p>
        </div>
      </div>

      <div className="mt-5 flex items-baseline justify-between gap-2 text-sm">
        <span className="font-display font-bold text-warn">{`Nivel ${nivel.nivel}`}</span>
        <span className="text-text-3">
          {nivel.siguiente === null ? `${xp} XP · nivel máximo` : `${xp} / ${nivel.siguiente} XP`}
        </span>
      </div>
      <BarraProgreso
        value={nivel.pct}
        etiqueta={nivel.siguiente === null ? "Nivel máximo alcanzado" : `Avance hacia el nivel ${nivel.nivel + 1}`}
        className="mt-2"
      />
      <p className="mt-2 text-xs text-text-3">
        {nivel.siguiente === null
          ? "Llegaste al nivel más alto."
          : `Te faltan ${nivel.siguiente - xp} XP para el nivel ${nivel.nivel + 1}.`}
      </p>

      <p className="mt-5 flex items-center gap-2 border-t border-border-soft pt-4 text-sm">
        <Flame aria-hidden="true" className="size-4 shrink-0 text-warn" />
        {`Racha de estudio: ${racha} ${racha === 1 ? "día" : "días"}`}
      </p>
    </Tarjeta>
  );
}
