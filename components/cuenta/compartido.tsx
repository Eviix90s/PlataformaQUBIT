"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState, type InputHTMLAttributes } from "react";
import Boton from "@/components/ui/Boton";

const CAMPO =
  "w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-text placeholder:text-text-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const ROTULO = "block text-sm font-semibold";
const AYUDA = "mt-1 text-xs text-text-3";

export const ANCHO = "h-12 w-full rounded-full! font-bold!";
export const TITULO = "mb-6 font-display text-[26px] font-semibold tracking-[-0.02em]";
export const ERROR_RED = "Algo salió mal. Inténtalo de nuevo.";

// Los campos de contraseña llevan un ojo para ver lo escrito.
export function Campo({ id, etiqueta, ayuda, type, ...props }: InputHTMLAttributes<HTMLInputElement> & { id: string; etiqueta: string; ayuda?: string }) {
  const [ver, setVer] = useState(false);
  const secreto = type === "password";
  const Ojo = ver ? EyeOff : Eye;
  return (
    <div>
      <label htmlFor={id} className={ROTULO}>{etiqueta}</label>
      <div className="relative mt-1">
        <input id={id} type={secreto && ver ? "text" : type} aria-describedby={ayuda ? `${id}-ayuda` : undefined} className={`${CAMPO} ${secreto ? "pr-11" : ""}`} {...props} />
        {secreto && (
          <button
            type="button"
            aria-label={ver ? "Ocultar contraseña" : "Mostrar contraseña"}
            aria-pressed={ver}
            onClick={() => setVer(!ver)}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-lg text-text-2 hover:text-text focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent"
          >
            <Ojo aria-hidden="true" className="size-4" />
          </button>
        )}
      </div>
      {ayuda && <p id={`${id}-ayuda`} className={AYUDA}>{ayuda}</p>}
    </div>
  );
}

export function EnlaceVencido({ mensaje = "Este enlace ya venció o ya se usó." }: { mensaje?: string }) {
  return (
    <div className="grid gap-4">
      <p className="text-sm text-text-2">{mensaje}</p>
      <Boton href="/" className={ANCHO}>Volver a Entrar</Boton>
    </div>
  );
}
