"use client";

import { useCallback, useEffect, useId, useRef, useState, type ReactNode, type Ref, type RefObject } from "react";
import { Check, CircleCheck, CircleX, RotateCcw, type LucideIcon } from "lucide-react";
import { useQuieto } from "@/components/presentacion";
import Boton from "@/components/ui/Boton";
import type { Bloque, ValorDe } from "@/lib/contenido/tipos";
import type { Agarre } from "./arrastre";
import type { PropsActividad } from "./registro";

export type PropsDe<K extends Bloque["discriminant"]> = PropsActividad<ValorDe<K>>;

/** Transición del botón; con movimiento, además se encoge un poco al presionar (sin movimiento reducido ni animaciones apagadas). */
export const useToque = () => (useQuieto() ? "transition-colors" : "transition motion-safe:enabled:active:scale-[.97]");
/** Entrada breve (globals.css `.aparecer`); nada sin movimiento. */
export const useAparecer = () => (useQuieto() ? "" : "aparecer");

const SIN_AGARRES: Record<string, Agarre> = {};

/**
 * dnd-kit (arrastre.tsx) llega cuando `zona` se acerca a la pantalla, no con la lección: hasta entonces la actividad se
 * resuelve con sus botones. `agarres[id]` es lo que dnd-kit le pone a cada elemento (ver Agarre); vacío sin arrastre.
 */
export function useArrastre(zona: RefObject<HTMLElement | null>, activo: boolean) {
  const [arrastre, setArrastre] = useState<typeof import("./arrastre") | null>(null);
  const [agarres, setAgarres] = useState(SIN_AGARRES);
  const alAgarre = useCallback((id: string, agarre: Agarre) => setAgarres((a) => ({ ...a, [id]: agarre })), []);
  useEffect(() => {
    const el = zona.current;
    if (!activo || arrastre || !el) return;
    let vigente = true;
    const cargar = () => void import("./arrastre").then((m) => vigente && setArrastre(m));
    // Sin IntersectionObserver (navegador viejo, pruebas) se carga de una vez.
    const io =
      "IntersectionObserver" in window &&
      new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && cargar(), { rootMargin: "200px" });
    if (io) io.observe(el);
    else cargar();
    return () => {
      vigente = false;
      if (io) io.disconnect();
    };
  }, [zona, activo, arrastre]);
  return activo && arrastre ? { arrastre, agarres, alAgarre } : { arrastre: null, agarres: SIN_AGARRES, alAgarre };
}

type Props = { icono: LucideIcon; tipo: string; enunciado: string; refEnunciado?: Ref<HTMLParagraphElement>; children: ReactNode };

/** Tarjeta común de actividad. El enunciado recibe el foco al reintentar. */
export function Marco({ icono: Icono, tipo, enunciado, refEnunciado, children }: Props) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="rounded-lg border border-border bg-surface p-5 md:p-6">
      <p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-accent">
        <Icono aria-hidden="true" className="size-4" />
        Actividad · {tipo}
      </p>
      <p id={id} ref={refEnunciado} tabIndex={-1} className="font-display text-lg font-semibold leading-snug outline-none md:text-xl">
        {enunciado}
      </p>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export type Estado = "bien" | "mal" | "previo";
const TITULOS: Record<Estado, string> = { bien: "¡Correcto!", mal: "Todavía no", previo: "Ya resolviste esta actividad" };

/** Resultado con icono y texto (nunca solo color) y la retroalimentación. `enfocar`: recién respondida. */
export function Resultado(props: { estado: Estado; titulo?: string; retro: string; enfocar?: boolean; children?: ReactNode }) {
  const { estado, titulo, retro, enfocar = false, children } = props;
  const ref = useRef<HTMLDivElement>(null);
  const enfocado = useRef(false); // una vez por comprobación: al volver a la lección desde la caché (Activity) no roba el foco
  useEffect(() => {
    if (!enfocar || enfocado.current) return;
    enfocado.current = true;
    ref.current?.focus();
  }, [enfocar]);
  const aparecer = useAparecer();
  const mal = estado === "mal";
  const Icono = mal ? CircleX : CircleCheck;
  return (
    <div
      ref={ref}
      tabIndex={-1}
      className={`mt-4 flex items-start gap-3 rounded-lg border p-4 outline-none ${estado === "previo" ? "" : aparecer} ${mal ? "border-red/50 bg-red/10" : "border-logro/35 bg-logro/10"}`}
    >
      <Icono aria-hidden="true" className={`mt-0.5 size-5 shrink-0 ${mal ? "text-red" : "text-logro"}`} />
      <div className="min-w-0">
        <p className="font-semibold">{titulo ?? TITULOS[estado]}</p>
        <p className="mt-1 text-[15px] leading-relaxed text-text-2">{retro}</p>
        {children}
      </div>
    </div>
  );
}

export function Comprobar({ listo = true, falta, onClick }: { listo?: boolean; falta?: string; onClick(): void }) {
  return (
    <div className="mt-5 flex flex-wrap items-center gap-3">
      <Boton onClick={onClick} disabled={!listo}>
        <Check aria-hidden="true" className="size-4" />
        Comprobar
      </Boton>
      {!listo && falta && <p className="text-sm text-text-3">{falta}</p>}
    </div>
  );
}

export function Reintentar({ onClick }: { onClick(): void }) {
  return (
    <Boton variante="secundario" onClick={onClick} className="mt-3">
      <RotateCcw aria-hidden="true" className="size-4" />
      Intentar de nuevo
    </Boton>
  );
}

/** Marca de acierto por elemento tras comprobar: icono + texto para lector. */
export function Marca({ bien }: { bien: boolean }) {
  const Icono = bien ? CircleCheck : CircleX;
  return (
    <>
      <Icono aria-hidden="true" className={`size-5 shrink-0 ${bien ? "text-logro" : "text-red"}`} />
      <span className="sr-only">{bien ? ", correcto" : ", incorrecto"}</span>
    </>
  );
}
