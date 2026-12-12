"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogIn, LogOut, Pencil, User } from "lucide-react";
import Foto from "@/components/perfil/Foto";
import { useCuenta, useNombre } from "@/lib/cuenta/contexto";
import { nombreCompleto, usePerfil } from "@/lib/perfil";

const ENLACE =
  "flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-text-2 hover:bg-surface-2 hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const ULTIMO = `${ENLACE} mt-1 border-t border-border-soft pt-1`;

/** Aparte para que useRouter solo se use con sesión iniciada. */
function CerrarSesion({ salir, cerrar }: { salir: () => Promise<void>; cerrar: () => void }) {
  const router = useRouter();
  const alPulsar = async () => {
    cerrar();
    // Si falla (sin red), igual se vuelve a Entrar: la sesión local ya no sirve de nada ahí.
    await salir().catch(() => {});
    router.push("/");
  };
  return (
    <button type="button" onClick={alPulsar} className={`${ULTIMO} w-full text-left`}>
      <LogOut aria-hidden="true" className="size-4" />
      Cerrar sesión
    </button>
  );
}

/**
 * Ícono de perfil del encabezado: menú rápido para ver o editar el perfil. El último renglón depende de la sesión:
 * "Cerrar sesión" con cuenta, "Crear cuenta o entrar" como invitado y "Salir" (a la página de entrada) sin cuentas disponibles.
 */
export default function MenuPerfil({ className = "", actual = false }: { className?: string; actual?: boolean }) {
  const [abierto, setAbierto] = useState(false);
  const panel = useId();
  const perfil = usePerfil();
  const cuenta = useCuenta();
  const nombre = useNombre(nombreCompleto(perfil), "Modo invitado");
  const cerrar = () => setAbierto(false);
  const Icono = cuenta.disponible ? LogIn : LogOut;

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
              <p className="truncate text-sm font-bold">{nombre}</p>
              <p className="truncate text-xs text-text-3">{cuenta.correo ?? (perfil.alias ? `@${perfil.alias}` : "Tu avance se guarda en este navegador")}</p>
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
          {/* Mientras carga la sesión no se muestra el último renglón: evita el parpadeo de "Crear cuenta" en quien ya entró. */}
          {cuenta.estado === "cuenta" ? (
            <CerrarSesion salir={cuenta.salir} cerrar={cerrar} />
          ) : cuenta.estado === "cargando" ? null : (
            // Sin cuentas disponibles, "Salir" solo lleva a la página de entrada; el avance se queda guardado en el navegador.
            <Link href="/" onClick={cerrar} className={ULTIMO}>
              <Icono aria-hidden="true" className="size-4" />
              {cuenta.disponible ? "Crear cuenta o entrar" : "Salir"}
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
