"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { filtrar, type Entrada, type TipoResultado } from "@/lib/buscar/filtrar";
import { claseFiltro } from "./filtro";

const PESTANAS: { id: TipoResultado; nombre: string }[] = [
  { id: "curso", nombre: "Cursos" },
  { id: "noticia", nombre: "Noticias" },
  { id: "evento", nombre: "Eventos" },
  { id: "gratis", nombre: "Cursos gratis" },
];
// Llegan con las cuentas: se muestran apagadas para que se sepa que vienen.
const PRONTO = ["Personas", "Publicaciones"];
const MAX = 8;
const ENLACE =
  "block rounded-lg px-3 py-2 hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** Búsqueda del encabezado: pide el índice una vez al enfocar y filtra en el navegador. */
export default function Buscador({ className = "" }: { className?: string }) {
  const [texto, setTexto] = useState("");
  const [abierto, setAbierto] = useState(false);
  const [elegida, setElegida] = useState<TipoResultado | null>(null);
  const [indice, setIndice] = useState<Entrada[] | null>(null);
  const [fallo, setFallo] = useState(false);
  const pedido = useRef(false);
  const panel = useId();

  const cargar = () => {
    if (pedido.current) return;
    pedido.current = true;
    fetch("/api/buscar")
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(setIndice)
      .catch(() => {
        pedido.current = false; // se reintenta al volver a enfocar
        setFallo(true);
      });
  };

  const hallados = filtrar(indice ?? [], texto);
  const cuenta = (t: TipoResultado) => hallados.filter((e) => e.tipo === t).length;
  // Si la pestaña elegida quedó vacía, se muestra la primera que sí tiene resultados.
  const activa = elegida && cuenta(elegida) > 0 ? elegida : (PESTANAS.find((p) => cuenta(p.id) > 0)?.id ?? "curso");
  const visibles = hallados.filter((e) => e.tipo === activa);
  const mostrar = abierto && texto.trim().length >= 2;
  const cerrar = () => {
    setAbierto(false);
    setTexto("");
  };

  return (
    <div
      role="search"
      className={`relative ${className}`}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setAbierto(false)}
      onKeyDown={(e) => e.key === "Escape" && setAbierto(false)}
    >
      <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-3" />
      <input
        type="search"
        value={texto}
        placeholder="Buscar"
        aria-label="Buscar cursos, noticias y eventos"
        aria-controls={panel}
        autoComplete="off"
        onFocus={() => {
          cargar();
          setAbierto(true);
        }}
        onChange={(e) => {
          setTexto(e.target.value);
          setAbierto(true);
        }}
        className="h-10 w-full rounded-lg border border-border bg-bg pl-9 pr-3 text-sm text-text placeholder:text-text-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      />
      {mostrar && (
        <div
          id={panel}
          // tabIndex: un clic en el fondo del panel no cuenta como salir de la búsqueda.
          tabIndex={-1}
          className="absolute inset-x-0 top-full z-20 mt-2 max-h-[70vh] overflow-y-auto rounded-xl border border-border bg-surface p-3 shadow-xl sm:left-1/2 sm:w-[32rem] sm:max-w-[90vw] sm:-translate-x-1/2"
        >
          <div role="group" aria-label="Tipo de resultado" className="mb-3 flex flex-wrap gap-2">
            {PESTANAS.map((p) => (
              <button key={p.id} type="button" aria-pressed={activa === p.id} onClick={() => setElegida(p.id)} className={claseFiltro(activa === p.id)}>
                {p.nombre} <span className="font-display text-xs">{cuenta(p.id)}</span>
              </button>
            ))}
            {PRONTO.map((nombre) => (
              <span key={nombre} className="hidden min-h-10 sm:inline-flex items-center gap-1.5 rounded-full border border-dashed border-border px-4 text-sm text-text-3">
                {nombre} <span className="text-[10px] font-bold uppercase tracking-wider">Próximamente</span>
              </span>
            ))}
          </div>
          <p aria-live="polite" className="sr-only">
            {indice ? `${hallados.length} resultados` : ""}
          </p>
          {!indice ? (
            <p className="px-3 py-2 text-sm text-text-2">{fallo ? "No se pudo cargar la búsqueda. Intenta de nuevo." : "Cargando…"}</p>
          ) : visibles.length === 0 ? (
            <p className="px-3 py-2 text-sm text-text-2">Sin resultados para “{texto.trim()}”.</p>
          ) : (
            <ul>
              {visibles.slice(0, MAX).map((e) => {
                const contenido = (
                  <>
                    <span lang={e.idioma === "en" ? "en" : undefined} className="block break-words text-sm font-semibold leading-snug">
                      {e.titulo}
                    </span>
                    <span className="block text-xs text-text-3">{e.detalle}</span>
                  </>
                );
                return (
                  <li key={e.href}>
                    {e.href.startsWith("/") ? (
                      <Link href={e.href} onClick={cerrar} className={ENLACE}>
                        {contenido}
                      </Link>
                    ) : (
                      <a href={e.href} target="_blank" rel="noopener noreferrer" onClick={cerrar} className={ENLACE}>
                        {contenido}
                        <span className="sr-only"> (abre en otra pestaña)</span>
                      </a>
                    )}
                  </li>
                );
              })}
              {visibles.length > MAX && <li className="px-3 pt-2 text-xs text-text-3">Y {visibles.length - MAX} más: escribe otra palabra para afinar.</li>}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
