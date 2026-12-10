"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useQuieto } from "@/components/presentacion";
import Boton from "@/components/ui/Boton";
import Tarjeta from "@/components/ui/Tarjeta";
import type { Destacado } from "@/lib/novedades/contenido";
import { CATEGORIAS_NOVEDAD } from "@/lib/novedades/tipos";
import { Miniatura } from "./Portada";
import { ETIQUETA } from "./piezas";

const AVANCE_MS = 9000;
const TIPOS = { aviso: "Aviso", evento: "Evento", curso: "Curso" };
// Fecha sin hora (YYYY-MM-DD): se lee en UTC para que la zona horaria no la mueva al día anterior.
const FECHA = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const CONTROL =
  "inline-flex size-10 items-center justify-center rounded-lg border border-border bg-surface text-text-2 hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/**
 * Destacados en páginas de 1, 2 (desde 512 px) o 3 (desde 896 px) tarjetas que avanzan solas cada 9 s (patrón de carrusel de WAI-ARIA APG).
 * Se detiene con el mouse encima, con el foco dentro, al pausar o sin movimiento.
 * Cuántas caben lo decide el CSS con el ancho del carrusel (container queries: la columna central cambia de ancho con los rieles laterales);
 * aquí solo se lee. porVista fija ese número (pruebas).
 */
export default function Carrusel({ destacados, porVista: fijo }: { destacados: Destacado[]; porVista?: number }) {
  const quieto = useQuieto();
  const pista = useRef<HTMLDivElement>(null);
  // 3 en el servidor y en el primer render del cliente (la hidratación coincide); después se mide.
  const [medido, setMedido] = useState(3);
  const [actual, setActual] = useState(0);
  const [pausado, setPausado] = useState(false);
  const [encima, setEncima] = useState(false);
  const [foco, setFoco] = useState(false);
  const n = destacados.length;
  // Con menos destacados que lugares no queda columna vacía.
  const porVista = Math.max(1, Math.min(fijo ?? medido, n));
  const paginas = Math.ceil(n / porVista);
  const pagina = Math.min(actual, paginas - 1);
  // La última página se recorre hacia atrás para llenarse: repite tarjetas en vez de dejar un hueco.
  const inicio = Math.min(pagina * porVista, Math.max(0, n - porVista));
  const varias = paginas > 1;
  const corriendo = varias && !quieto && !pausado && !encima && !foco;

  // Ancho de la pista entre ancho de una tarjeta = tarjetas por vista.
  useEffect(() => {
    const el = pista.current;
    if (fijo || !el) return;
    const observador = new ResizeObserver(() => {
      const ancho = (el.firstElementChild as HTMLElement | null)?.offsetWidth;
      if (ancho) setMedido(Math.round(el.offsetWidth / ancho));
    });
    observador.observe(el);
    return () => observador.disconnect();
  }, [fijo]);

  // Un temporizador por página: ir a mano a otra reinicia la cuenta.
  useEffect(() => {
    if (!corriendo) return;
    const t = setTimeout(() => setActual((pagina + 1) % paginas), AVANCE_MS);
    return () => clearTimeout(t);
  }, [corriendo, pagina, paginas]);

  if (n === 0) return null;
  const ir = (i: number) => setActual((i + paginas) % paginas);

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
      {/* min-h-10: los controles aparecen tras medir y no deben empujar la página. */}
      <div className="mb-3 flex min-h-10 items-center justify-between gap-3">
        <h2 id="destacados" className="text-base font-bold">
          Destacados
        </h2>
        {varias && (
          <div className="flex gap-2">
            <button type="button" aria-label="Anterior" onClick={() => ir(pagina - 1)} className={CONTROL}>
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
            <button type="button" aria-label="Siguiente" onClick={() => ir(pagina + 1)} className={CONTROL}>
              <ChevronRight aria-hidden="true" className="size-5" />
            </button>
          </div>
        )}
      </div>

      {/* overflow-clip (no hidden): el foco no puede desplazar la pista. -m-2 p-2: el recorte queda 8 px afuera y no corta el anillo de foco. */}
      <div className="@container -m-2 overflow-clip p-2">
        {/* -mx-2 con px-2 por tarjeta: cada tarjeta mide justo 1/porVista de la pista y el desplazamiento es exacto. */}
        <div
          ref={pista}
          aria-live={corriendo ? "off" : "polite"}
          className={`-mx-2 flex ${quieto ? "" : "transition-transform duration-500"}`}
          style={{ transform: `translateX(-${(inicio * 100) / porVista}%)` }}
        >
          {destacados.map((d, i) => {
            const visible = i >= inicio && i < inicio + porVista;
            const externo = d.enlace?.startsWith("https://");
            return (
              <div
                key={d.id}
                role="group"
                aria-roledescription="diapositiva"
                aria-label={`${i + 1} de ${n}`}
                aria-hidden={!visible}
                inert={!visible}
                className={`flex shrink-0 basis-full px-2 ${n >= 2 ? "@lg:basis-1/2" : ""} ${n >= 3 ? "@4xl:basis-1/3" : ""}`}
              >
                <Tarjeta className="flex w-full flex-col items-start gap-2">
                  <Miniatura src={d.imagen} tipo={d.categoria ?? d.tipo} className="mb-2 aspect-video w-full rounded-md" />
                  <p className="flex flex-wrap items-center gap-x-2 text-xs text-text-3">
                    <span className="font-semibold uppercase tracking-wider">{TIPOS[d.tipo]}</span>
                    <span aria-hidden="true">·</span>
                    <time dateTime={d.fecha}>{FECHA.format(new Date(d.fecha))}</time>
                    {d.categoria && (
                      <span className={ETIQUETA}>
                        {CATEGORIAS_NOVEDAD.find((c) => c.id === d.categoria)?.nombre}
                      </span>
                    )}
                  </p>
                  <h3 className="font-display text-lg font-semibold leading-snug tracking-tight">{d.titulo}</h3>
                  <p className="line-clamp-2 text-sm text-text-2">{d.resumen}</p>
                  {d.enlace && (
                    <Boton
                      href={d.enlace}
                      variante="secundario"
                      className="mt-auto"
                      target={externo ? "_blank" : undefined}
                      rel={externo ? "noopener noreferrer" : undefined}
                    >
                      {d.textoEnlace ?? "Ver más"}
                      {externo && <span className="sr-only"> (abre en otra pestaña)</span>}
                    </Boton>
                  )}
                </Tarjeta>
              </div>
            );
          })}
        </div>
      </div>

      {varias && (
        <div className="mt-2 flex h-6 justify-center gap-1">
          {Array.from({ length: paginas }, (_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Ir a la página ${i + 1}`}
              aria-current={i === pagina ? "true" : undefined}
              onClick={() => setActual(i)}
              className="group inline-flex size-6 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-accent"
            >
              <span aria-hidden="true" className={`h-1.5 rounded-full ${i === pagina ? "w-5 bg-accent" : "w-1.5 bg-text-3 group-hover:bg-text"}`} />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
