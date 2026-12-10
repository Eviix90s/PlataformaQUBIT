"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { guardarConfig } from "@/lib/config";

const html = () => document.documentElement;

/** Avisa cuando cambian el tema (clase light) o el tamaño de texto (data-texto) del <html>. */
export function suscribirHtml(avisar: () => void) {
  const observador = new MutationObserver(avisar);
  observador.observe(html(), { attributes: true, attributeFilter: ["class", "data-texto"] });
  return () => observador.disconnect();
}

export default function ToggleTema() {
  const claro = useSyncExternalStore(
    suscribirHtml,
    () => html().classList.contains("light"),
    () => true,
  );

  function alternar() {
    const siguiente = !claro;
    html().classList.toggle("light", siguiente);
    guardarConfig({ tema: siguiente ? "claro" : "oscuro" });
  }

  const Icono = claro ? Moon : Sun;
  return (
    <button
      type="button"
      onClick={alternar}
      aria-label={claro ? "Cambiar a tema oscuro" : "Cambiar a tema claro"}
      className="inline-flex size-10 items-center justify-center rounded-lg border border-border bg-surface text-text-2 hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <Icono aria-hidden="true" className="size-5" />
    </button>
  );
}
