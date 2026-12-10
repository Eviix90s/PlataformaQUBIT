"use client";

import { useEffect, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, GraduationCap, Megaphone, Pause, Play } from "lucide-react";
import { useQuieto } from "@/components/presentacion";
import Boton from "@/components/ui/Boton";
import Tarjeta from "@/components/ui/Tarjeta";
import type { Destacado } from "@/lib/novedades/contenido";
import { CATEGORIAS_NOVEDAD } from "@/lib/novedades/tipos";

const AVANCE_MS = 9000;
const TIPOS = {
  aviso: { texto: "Aviso", Icono: Megaphone },
  evento: { texto: "Evento", Icono: CalendarDays },
  curso: { texto: "Curso", Icono: GraduationCap },
};
// Fecha sin hora (YYYY-MM-DD): se lee en UTC para que la zona horaria no la mueva al día anterior.
const FECHA = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const CONTROL =
  "inline-flex size-10 items-center justify-center rounded-lg border border-border bg-surface text-text-2 hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** Destacados que rotan solos cada 9 s (patrón de carrusel de WAI-ARIA APG). Se detiene con el mouse encima, con el foco dentro, al pausar o sin movimiento. */
export default function Carrusel({ destacados }: { destacados: Destacado[] }) {
  const quieto = useQuieto();
  const [actual, setActual] = useState(0);
  const [pausado, setPausado] = useState(false);
  const [encima, setEncima] = useState(false);
  const [foco, setFoco] = useState(false);
  const n = destacados.length;
  const varios = n > 1;
  const corriendo = varios && !quieto && !pausado && !encima && !foco;

  // Un temporizador por diapositiva: ir a mano a otra reinicia la cuenta.
  useEffect(() => {
    if (!corriendo) return;
    const t = setTimeout(() => setActual((i) => (i + 1) % n), AVANCE_MS);
    return () => clearTimeout(t);
  }, [corriendo, actual, n]);

  if (n === 0) return null;
  const ir = (i: number) => setActual((i + n) % n);

  return (
    <section
      aria-roledescription="carrusel"
      aria-labelledby="destacados"
      // Solo el mouse: en el teléfono un toque dispara pointerenter sin pointerleave y lo dejaría detenido.
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") setEncima(true);
      }}
      onPointerLeave={() => setEncima(false)}
      onFocus={() => setFoco(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFoco(false);
      }}
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="destacados" className="text-base font-bold">
          Destacados
        </h2>
        {varios && (
          <div className="flex gap-2">
            <button type="button" aria-label="Anterior" onClick={() => ir(actual - 1)} className={CONTROL}>
              <ChevronLeft aria-hidden="true" className="size-5" />
            </button>
            {/* Sin movimiento no hay rotación que pausar: solo quedan flechas y puntos. */}
            {!quieto && (
              <button type="button" aria-label={pausado ? "Reanudar" : "Pausar"} onClick={() => {
                  // Con el mouse el botón conserva el foco y lo dejaría detenido aunque el ícono diga que corre.
                  if (pausado) setFoco(false);
                  setPausado(!pausado);
                }} className={CONTROL}>
                {pausado ? <Play aria-hidden="true" className="size-4" /> : <Pause aria-hidden="true" className="size-4" />}
              </button>
            )}
            <button type="button" aria-label="Siguiente" onClick={() => ir(actual + 1)} className={CONTROL}>
              <ChevronRight aria-hidden="true" className="size-5" />
            </button>
          </div>
        )}
      </div>

      {/* Todas las diapositivas en la misma celda: la altura es la de la más alta y la página no salta. */}
      <div aria-live={corriendo ? "off" : "polite"} className="grid">
        {destacados.map((d, i) => {
          const { texto, Icono } = TIPOS[d.tipo];
          const activa = i === actual;
          const externo = d.enlace?.startsWith("https://");
          return (
            <div
              key={d.id}
              role="group"
              aria-roledescription="diapositiva"
              aria-label={`${i + 1} de ${n}`}
              aria-hidden={!activa}
              className={`[grid-area:1/1] ${activa ? "visible opacity-100" : "invisible opacity-0"} ${quieto ? "" : "transition-[opacity,visibility] duration-500"}`}
            >
              <Tarjeta className="flex h-full flex-col gap-4 sm:flex-row sm:gap-5 sm:p-6">
                <span
                  aria-hidden="true"
                  className="flex size-10 shrink-0 items-center justify-center rounded-md border border-accent-brd bg-accent-dim text-accent"
                >
                  <Icono className="size-5" />
                </span>
                <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
                  <p className="flex flex-wrap items-center gap-x-2 text-xs text-text-3">
                    <span className="font-semibold uppercase tracking-wider">{texto}</span>
                    <span aria-hidden="true">·</span>
                    <time dateTime={d.fecha}>{FECHA.format(new Date(d.fecha))}</time>
                    {d.categoria && (
                      <span className="rounded border border-border px-1.5 text-[10px] font-bold leading-4 tracking-wider text-text-2">
                        {CATEGORIAS_NOVEDAD.find((c) => c.id === d.categoria)?.nombre}
                      </span>
                    )}
                  </p>
                  <h3 className="font-display text-xl font-semibold tracking-tight">{d.titulo}</h3>
                  <p className="max-w-prose text-sm text-text-2">{d.resumen}</p>
                  {d.enlace && (
                    <Boton href={d.enlace} className="mt-auto" target={externo ? "_blank" : undefined} rel={externo ? "noopener noreferrer" : undefined}>
                      {d.textoEnlace ?? "Ver más"}
                      {externo && <span className="sr-only"> (abre en otra pestaña)</span>}
                    </Boton>
                  )}
                </div>
              </Tarjeta>
            </div>
          );
        })}
      </div>

      {varios && (
        <div className="mt-2 flex justify-center gap-1">
          {destacados.map((d, i) => (
            <button
              key={d.id}
              type="button"
              aria-label={`Ir a la diapositiva ${i + 1}`}
              aria-current={i === actual ? "true" : undefined}
              onClick={() => setActual(i)}
              className="group inline-flex size-6 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-accent"
            >
              <span aria-hidden="true" className={`h-1.5 rounded-full ${i === actual ? "w-5 bg-accent" : "w-1.5 bg-text-3 group-hover:bg-text"}`} />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
