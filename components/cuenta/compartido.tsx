import type { InputHTMLAttributes } from "react";
import Boton from "@/components/ui/Boton";

const CAMPO =
  "mt-1 w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-text placeholder:text-text-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const ROTULO = "block text-sm font-semibold";
const AYUDA = "mt-1 text-xs text-text-3";

export const ANCHO = "h-12 w-full rounded-full! font-bold!";
export const TITULO = "mb-6 font-display text-[26px] font-semibold tracking-[-0.02em]";
export const ERROR_RED = "Algo salió mal. Inténtalo de nuevo.";

export function Campo({ id, etiqueta, ayuda, ...props }: InputHTMLAttributes<HTMLInputElement> & { id: string; etiqueta: string; ayuda?: string }) {
  return (
    <div>
      <label htmlFor={id} className={ROTULO}>{etiqueta}</label>
      <input id={id} aria-describedby={ayuda ? `${id}-ayuda` : undefined} className={CAMPO} {...props} />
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
