"use client";

import { useEffect, useEffectEvent, useId, useRef, useState } from "react";
import { ArrowRight, Trophy } from "lucide-react";
import { useQuieto } from "@/components/presentacion";
import Boton from "@/components/ui/Boton";
import { sinMovimiento } from "@/lib/config";
import { useProgreso } from "@/lib/progreso/contexto";
import { NIVELES } from "@/lib/xp";

const DURACION = 1000; // ms del contador de XP
// Campos donde se escribe texto (no casillas ni botones): ahí el aviso no debe quitar el foco.
const CAMPOS = [
  "textarea:not(:disabled)",
  '[contenteditable]:not([contenteditable="false"])',
  "input:not([type]):not(:disabled)",
  ...["text", "search", "email", "url", "tel", "password", "number"].map((t) => `input[type="${t}"]:not(:disabled)`),
].join(", ");
const escribiendo = () => Boolean(document.activeElement?.matches(CAMPOS));

function lanzarConfeti() {
  void import("canvas-confetti").then(({ default: confeti }) => {
    const css = getComputedStyle(document.documentElement);
    const colors = ["--logro", "--violet"].map((t) => css.getPropertyValue(t).trim()).filter(Boolean);
    const base = { colors, zIndex: 60, disableForReducedMotion: true };
    confeti({ ...base, particleCount: 90, spread: 90, startVelocity: 35, origin: { y: 0.35 } });
    confeti({ ...base, particleCount: 35, angle: 60, spread: 55, origin: { x: 0, y: 0.7 } });
    confeti({ ...base, particleCount: 35, angle: 120, spread: 55, origin: { x: 1, y: 0.7 } });
  });
}

/** Celebración al subir de nivel (en todas las páginas de la app): diálogo modal, foco atrapado, Escape cierra. */
export default function ModalNivel() {
  const { subidaNivel, xp, cerrarSubidaNivel } = useProgreso();
  // Si sube de nivel mientras escribe (la reflexión se resuelve al teclear), el aviso espera a que salga del campo:
  // abrirlo ahí le quitaría el foco y las teclas que siguen (WCAG 3.2.2). Se decide al cambiar subidaNivel.
  const [visto, setVisto] = useState<number | null>(null);
  const [enEspera, setEnEspera] = useState(false);
  if (subidaNivel !== visto) {
    setVisto(subidaNivel);
    setEnEspera(subidaNivel !== null && escribiendo());
  }
  const nivel = enEspera ? null : subidaNivel;
  const quieto = useQuieto();
  const [contador, setContador] = useState<number | null>(null); // null: se muestra el XP real
  const caja = useRef<HTMLDivElement>(null);
  const titulo = useId();
  const descripcion = useId();
  const cerrar = useEffectEvent(cerrarSubidaNivel);
  const xpActual = useEffectEvent(() => xp);

  useEffect(() => {
    if (!enEspera) return;
    let espera: ReturnType<typeof setTimeout> | undefined;
    // Se revisa un turno después de este commit (la actividad pudo pasar el foco a su resultado o quitar el campo)
    // y de cada cambio de foco; si ya no escribe, se abre: el foco ya está en su destino, adonde regresará al cerrar.
    const revisar = () => {
      clearTimeout(espera);
      espera = setTimeout(() => {
        if (!escribiendo()) setEnEspera(false);
      });
    };
    revisar();
    document.addEventListener("focusin", revisar, true);
    document.addEventListener("focusout", revisar, true);
    return () => {
      clearTimeout(espera);
      document.removeEventListener("focusin", revisar, true);
      document.removeEventListener("focusout", revisar, true);
    };
  }, [enEspera]);

  useEffect(() => {
    if (nivel === null) return;
    const previo = document.activeElement as HTMLElement | null;
    const enfocar = () => caja.current?.querySelector("button")?.focus();
    enfocar();
    // El botón es el único control: Tab y Shift+Tab no salen del diálogo.
    const teclas = (e: KeyboardEvent) => {
      if (e.key === "Escape") return cerrar();
      if (e.key !== "Tab") return;
      e.preventDefault();
      enfocar();
    };
    document.addEventListener("keydown", teclas, true);

    let cuadro = 0;
    if (!sinMovimiento()) {
      lanzarConfeti();
      const desde = NIVELES[nivel - 2] ?? 0; // cuenta desde el inicio del nivel que acaba de completar
      const hasta = xpActual();
      const t0 = performance.now();
      const paso = (t: number) => {
        const avance = Math.min((t - t0) / DURACION, 1);
        setContador(avance < 1 ? Math.round(desde + (hasta - desde) * (1 - (1 - avance) ** 3)) : null);
        if (avance < 1) cuadro = requestAnimationFrame(paso);
      };
      cuadro = requestAnimationFrame(paso);
    }
    return () => {
      document.removeEventListener("keydown", teclas, true);
      cancelAnimationFrame(cuadro);
      setContador(null);
      previo?.focus();
    };
  }, [nivel]);

  if (nivel === null) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-bg/80 p-4 backdrop-blur-sm">
      <div
        ref={caja}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titulo}
        aria-describedby={descripcion}
        className={`relative w-full max-w-sm overflow-hidden rounded-lg border border-border bg-surface px-6 py-8 text-center md:px-10 ${quieto ? "" : "nivel-tarjeta"}`}
      >
        <div className={`relative mx-auto mb-5 grid size-18 place-items-center rounded-full border border-warn/35 bg-warn/10 text-warn ${quieto ? "" : "nivel-trofeo"}`}>
          <Trophy aria-hidden="true" className="size-8" />
        </div>
        <p className="text-xs font-bold uppercase tracking-wide text-text-3">Nuevo nivel</p>
        <h2 id={titulo} className="mt-1 font-display text-3xl font-semibold leading-tight">
          ¡Subiste al nivel {nivel}!
        </h2>
        <p className="mt-2 text-sm text-text-2">
          <span aria-hidden="true">
            <span className="font-display font-semibold text-text">{contador ?? xp}</span> XP acumulados
          </span>
          <span id={descripcion} className="sr-only">
            {xp} XP acumulados
          </span>
        </p>
        <Boton onClick={cerrarSubidaNivel} className="mt-6">
          Seguir aprendiendo
          <ArrowRight aria-hidden="true" className="size-4" />
        </Boton>
      </div>
    </div>
  );
}
