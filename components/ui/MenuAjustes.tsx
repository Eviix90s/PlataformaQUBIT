"use client";

import { useId, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Moon, Settings, SlidersHorizontal, Sun } from "lucide-react";
import { guardarConfig } from "@/lib/config";
import { suscribirHtml } from "./ToggleTema";

const foco = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const TEMAS = [
  { claro: true, texto: "Claro", Icono: Sun },
  { claro: false, texto: "Oscuro", Icono: Moon },
];

/** Engrane del encabezado: cambia entre tema claro y oscuro sin salir de la página y lleva a Ajustes. */
export default function MenuAjustes({ className = "", actual = false }: { className?: string; actual?: boolean }) {
  const [abierto, setAbierto] = useState(false);
  const panel = useId();
  const claro = useSyncExternalStore(
    suscribirHtml,
    () => document.documentElement.classList.contains("light"),
    () => true,
  );
  const poner = (aClaro: boolean) => {
    document.documentElement.classList.toggle("light", aClaro);
    guardarConfig({ tema: aClaro ? "claro" : "oscuro" });
  };

  return (
    <div
      className="inline-flex"
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setAbierto(false)}
      onKeyDown={(e) => e.key === "Escape" && setAbierto(false)}
    >
      <button type="button" aria-label="Ajustes" title="Ajustes" aria-expanded={abierto} aria-controls={panel} aria-current={actual ? "page" : undefined} onClick={() => setAbierto(!abierto)} className={className}>
        <Settings aria-hidden="true" className="size-5" />
      </button>
      {abierto && (
        // Se ancla al encabezado (sticky), no al botón: así no se sale de la pantalla en celular.
        <div id={panel} tabIndex={-1} className="absolute right-2 top-full z-20 mt-2 w-64 max-w-[calc(100vw-1rem)] rounded-xl border border-border bg-surface p-3 shadow-xl outline-none">
          <p id={`${panel}-tema`} className="mb-2 px-1 text-xs font-bold uppercase tracking-wider text-text-3">
            Tema
          </p>
          <div role="group" aria-labelledby={`${panel}-tema`} className="grid grid-cols-2 gap-1 rounded-lg border border-border bg-bg p-1">
            {TEMAS.map(({ claro: esClaro, texto, Icono }) => (
              <button
                key={texto}
                type="button"
                aria-pressed={claro === esClaro}
                onClick={() => poner(esClaro)}
                className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-md text-sm font-semibold ${foco} ${claro === esClaro ? "bg-accent text-on-accent" : "text-text-2 hover:text-text"}`}
              >
                <Icono aria-hidden="true" className="size-4" />
                {texto}
              </button>
            ))}
          </div>
          <Link href="/ajustes" onClick={() => setAbierto(false)} className={`mt-2 flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-text-2 hover:bg-surface-2 hover:text-text ${foco}`}>
            <SlidersHorizontal aria-hidden="true" className="size-4" />
            Ir a Ajustes
          </Link>
        </div>
      )}
    </div>
  );
}
