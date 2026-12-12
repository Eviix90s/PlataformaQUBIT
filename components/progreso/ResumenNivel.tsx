"use client";

import Link from "next/link";
import { Flame } from "lucide-react";
import Foto from "@/components/perfil/Foto";
import BarraProgreso from "@/components/ui/BarraProgreso";
import Tarjeta from "@/components/ui/Tarjeta";
import { useNombre } from "@/lib/cuenta/contexto";
import { nombreCompleto, usePerfil } from "@/lib/perfil";
import { useProgreso } from "@/lib/progreso/contexto";

/** Resumen del Tablero: foto y nombre (del perfil, del correo de la cuenta o "Modo invitado"), nivel, XP y racha. */
export default function ResumenNivel() {
  const { xp, nivel, racha } = useProgreso();
  const perfil = usePerfil();
  const nombre = useNombre(nombreCompleto(perfil), "Modo invitado");
  return (
    <Tarjeta>
      <div className="flex items-center gap-3">
        <Foto foto={perfil.foto} className="size-12 rounded-full" />
        <div className="min-w-0">
          <p className="break-words font-bold leading-tight">{nombre}</p>
          <p className="text-xs text-text-3">{perfil.alias ? `@${perfil.alias}` : "Tu avance se guarda en este navegador."}</p>
          <Link href="/perfil" className="rounded-sm text-xs font-semibold underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
            Ver mi perfil
          </Link>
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
