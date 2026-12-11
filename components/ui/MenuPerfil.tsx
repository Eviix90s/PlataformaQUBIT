"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { LogOut, Pencil, User } from "lucide-react";
import Foto from "@/components/perfil/Foto";
import { nombreCompleto, usePerfil } from "@/lib/perfil";

const ENLACE =
  "flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-text-2 hover:bg-surface-2 hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** Ícono de perfil del encabezado: menú rápido para ver o editar el perfil y para salir a la página de entrada. */
export default function MenuPerfil({ className = "", actual = false }: { className?: string; actual?: boolean }) {
  const [abierto, setAbierto] = useState(false);
  const panel = useId();
  const perfil = usePerfil();
  const cerrar = () => setAbierto(false);

  return (
    <div
      className="inline-flex"
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && cerrar()}
      onKeyDown={(e) => e.key === "Escape" && cerrar()}
    >
      <button type="button" aria-label="Perfil" title="Perfil" aria-expanded={abierto} aria-controls={panel} aria-current={actual ? "page" : undefined} onClick={() => setAbierto(!abierto)} className={`${className} overflow-hidden`}>
        {perfil.foto ? <Foto foto={perfil.foto} className="size-full rounded-[7px]" /> : <User aria-hidden="true" className="size-5" />}
      </button>
      {abierto && (
        // Se ancla al encabezado (sticky), no al botón: así no se sale de la pantalla en celular.
        <div id={panel} tabIndex={-1} className="absolute right-2 top-full z-20 mt-2 w-64 max-w-[calc(100vw-1rem)] rounded-xl border border-border bg-surface p-3 shadow-xl outline-none">
          <div className="mb-2 flex items-center gap-3 border-b border-border-soft px-1 pb-3">
            <Foto foto={perfil.foto} className="size-10 rounded-lg" />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold">{nombreCompleto(perfil) || "Modo invitado"}</p>
              <p className="truncate text-xs text-text-3">{perfil.alias ? `@${perfil.alias}` : "Tu avance se guarda en este navegador"}</p>
            </div>
          </div>
          <Link href="/perfil" onClick={cerrar} className={ENLACE}>
            <User aria-hidden="true" className="size-4" />
            Ver mi perfil
          </Link>
          <Link href="/perfil/editar" onClick={cerrar} className={ENLACE}>
            <Pencil aria-hidden="true" className="size-4" />
            Editar perfil
          </Link>
          {/* Sin cuentas todavía, "Salir" solo lleva a la página de entrada; el avance se queda guardado en el navegador. */}
          <Link href="/" onClick={cerrar} className={`${ENLACE} mt-1 border-t border-border-soft pt-1`}>
            <LogOut aria-hidden="true" className="size-4" />
            Salir
          </Link>
        </div>
      )}
    </div>
  );
}
