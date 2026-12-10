"use client";

import { useSyncExternalStore } from "react";
import { Pause, Play } from "lucide-react";
import { guardarConfig, leerConfig, suscribirConfig } from "@/lib/config";

/** Pausa o reanuda rotador, íconos flotantes y escena 3D (WCAG 2.2.2). Es la misma preferencia que Perfil → Animaciones. */
export default function PausaAnimaciones({ className = "" }: { className?: string }) {
  const activas = useSyncExternalStore(suscribirConfig, () => leerConfig().animaciones, () => true);
  const Icono = activas ? Pause : Play;
  return (
    <button
      type="button"
      aria-label="Pausar animaciones"
      aria-pressed={!activas}
      onClick={() => guardarConfig({ animaciones: !activas })}
      className={`inline-flex size-10 items-center justify-center rounded-lg border border-border bg-surface text-text-2 hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${className}`}
    >
      <Icono aria-hidden="true" className="size-1/2" />
    </button>
  );
}
