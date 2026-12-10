"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { Bell, Check, Pin, PinOff, Trash2 } from "lucide-react";
import { nombreInsignia } from "@/components/progreso/Insignias";
import type { Aviso } from "@/lib/notificaciones";
import { useProgreso } from "@/lib/progreso/contexto";

const CLAVE = "cgia-avisos";
const ETIQUETA = { plataforma: "Plataforma", evento: "Evento", curso: "Curso", logro: "Logro" };
const foco = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
// Colores del sistema (los mismos tonos en claro y oscuro que el resto de QUBIT): verde leído, ámbar fijar, rojo borrar.
const ACCION = `grid size-8 place-items-center rounded-md hover:bg-surface-2 ${foco}`;

/** Lo que este navegador hizo con cada aviso (ids). Sin cuentas no se guarda en ningún servidor. */
type Marcas = { leidos: string[]; borrados: string[]; fijados: string[] };
const lista = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x) => typeof x === "string") : []);

function leerMarcas(): Marcas {
  let g: Record<string, unknown> = {};
  try {
    g = JSON.parse(localStorage.getItem(CLAVE) ?? "null") ?? {};
  } catch {
    // JSON roto o almacenamiento bloqueado: se empieza sin marcas
  }
  return { leidos: lista(g.leidos), borrados: lista(g.borrados), fijados: lista(g.fijados) };
}

/** Campana del encabezado: avisos de la plataforma y eventos (iguales para todos) más los logros de este navegador. */
export default function Campana({ className = "" }: { className?: string }) {
  const { estado } = useProgreso();
  const [generales, setGenerales] = useState<Aviso[]>([]);
  const [marcas, setMarcas] = useState<Marcas | null>(null); // null: aún no se lee el navegador, no se muestra contador
  const [abierta, setAbierta] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const idPanel = useId();

  useEffect(() => {
    fetch("/api/notificaciones")
      .then((r) => (r.ok ? r.json() : []))
      .catch(() => [])
      .then((avisos: Aviso[]) => {
        setGenerales(avisos);
        setMarcas(leerMarcas());
      });
  }, []);

  const m = marcas ?? { leidos: [], borrados: [], fijados: [] };
  // Los logros más recientes van arriba: son lo único personal.
  const logros: Aviso[] = [...estado.insignias].reverse().map((id) => ({
    id: `insignia-${id}`,
    tipo: "logro",
    titulo: `Ganaste la insignia: ${nombreInsignia(id)}`,
    detalle: "Mírala en tu perfil.",
    href: "/perfil",
  }));
  const fijado = (a: Aviso) => m.fijados.includes(a.id);
  const leido = (a: Aviso) => m.leidos.includes(a.id);
  const visibles = [...logros, ...generales].filter((a) => !m.borrados.includes(a.id));
  // sort es estable: dentro de fijados y de no fijados se conserva el orden de llegada.
  const avisos = [...visibles].sort((a, b) => Number(fijado(b)) - Number(fijado(a)));
  const nuevos = marcas ? avisos.filter((a) => !leido(a)).length : 0;

  const guardar = (cambio: Partial<Marcas>) => {
    const siguiente = { ...m, ...cambio };
    setMarcas(siguiente);
    try {
      localStorage.setItem(CLAVE, JSON.stringify(siguiente));
    } catch {
      // almacenamiento bloqueado: el cambio vale hasta recargar
    }
    // El botón pulsado puede desaparecer; el foco se queda dentro para que Escape y el clic afuera sigan cerrando.
    panel.current?.focus();
  };
  const con = (ids: string[], id: string) => (ids.includes(id) ? ids : [...ids, id]);
  const sin = (ids: string[], id: string) => ids.filter((x) => x !== id);

  return (
    <div
      className="inline-flex"
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setAbierta(false)}
      onKeyDown={(e) => e.key === "Escape" && setAbierta(false)}
    >
      <button
        type="button"
        aria-label={nuevos ? `Notificaciones, ${nuevos} sin leer` : "Notificaciones"}
        title="Notificaciones"
        aria-expanded={abierta}
        aria-controls={idPanel}
        onClick={() => setAbierta(!abierta)}
        className={`relative ${className}`}
      >
        <Bell aria-hidden="true" className="size-5" />
        {nuevos > 0 && (
          <span aria-hidden="true" className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-red px-1 font-display text-[11px] font-bold leading-5 text-on-accent">
            {nuevos}
          </span>
        )}
      </button>
      {abierta && (
        // Se ancla al encabezado (sticky), no al botón: así no se sale de la pantalla en celular.
        <div
          ref={panel}
          id={idPanel}
          tabIndex={-1}
          className="absolute right-2 top-full z-20 mt-2 max-h-[70vh] w-[26rem] max-w-[calc(100vw-1rem)] overflow-y-auto rounded-xl border border-border bg-surface p-3 shadow-xl outline-none"
        >
          <div className="mb-2 flex min-h-8 items-center justify-between gap-2 px-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-3">Notificaciones</h2>
            {nuevos > 0 && (
              <button
                type="button"
                onClick={() => guardar({ leidos: [...new Set([...m.leidos, ...avisos.map((a) => a.id)])] })}
                className={`rounded-sm text-xs font-semibold text-text-2 underline-offset-2 hover:text-text hover:underline ${foco}`}
              >
                Marcar todo como leído
              </button>
            )}
          </div>
          {avisos.length === 0 ? (
            <p className="px-3 py-2 text-sm text-text-2">No tienes notificaciones.</p>
          ) : (
            <ul>
              {avisos.map((a) => {
                const nuevo = !leido(a);
                const alAbrir = () => {
                  guardar({ leidos: con(m.leidos, a.id) });
                  setAbierta(false);
                };
                const contenido = (
                  <>
                    <span className={`flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider ${a.tipo === "logro" ? "text-logro" : "text-text-3"}`}>
                      {nuevo && <span aria-hidden="true" className="size-2 rounded-full bg-logro" />}
                      {ETIQUETA[a.tipo]}
                      {fijado(a) && <Pin aria-hidden="true" className="size-3 text-warn" />}
                      <span className="sr-only">
                        {nuevo ? " · sin leer" : " · leída"}
                        {fijado(a) && " · fijada"}
                      </span>
                    </span>
                    <span className={`block break-words text-sm leading-snug ${nuevo ? "font-semibold" : "text-text-2"}`}>{a.titulo}</span>
                    <span className={`block text-xs ${nuevo ? "text-text-2" : "text-text-3"}`}>{a.detalle}</span>
                  </>
                );
                const ENLACE = `block min-w-0 flex-1 rounded-lg px-3 py-2.5 hover:bg-surface-2 ${foco}`;
                return (
                  <li key={a.id} className="flex items-start gap-1 border-b border-border-soft last:border-0">
                    {a.href.startsWith("/") ? (
                      <Link href={a.href} onClick={alAbrir} className={ENLACE}>
                        {contenido}
                      </Link>
                    ) : (
                      <a href={a.href} target="_blank" rel="noopener noreferrer" onClick={alAbrir} className={ENLACE}>
                        {contenido}
                        <span className="sr-only"> (abre en otra pestaña)</span>
                      </a>
                    )}
                    <div className="flex shrink-0 pt-1.5">
                      {nuevo && (
                        <button type="button" title="Marcar como leída" aria-label={`Marcar como leída: ${a.titulo}`} onClick={() => guardar({ leidos: con(m.leidos, a.id) })} className={`${ACCION} text-logro`}>
                          <Check aria-hidden="true" className="size-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        title={fijado(a) ? "Quitar de fijadas" : "Fijar arriba"}
                        aria-label={`${fijado(a) ? "Quitar de fijadas" : "Fijar arriba"}: ${a.titulo}`}
                        aria-pressed={fijado(a)}
                        onClick={() => guardar({ fijados: fijado(a) ? sin(m.fijados, a.id) : con(m.fijados, a.id) })}
                        className={`${ACCION} text-warn`}
                      >
                        {fijado(a) ? <PinOff aria-hidden="true" className="size-4" /> : <Pin aria-hidden="true" className="size-4" />}
                      </button>
                      <button
                        type="button"
                        title="Borrar"
                        aria-label={`Borrar: ${a.titulo}`}
                        onClick={() => guardar({ borrados: con(m.borrados, a.id), fijados: sin(m.fijados, a.id) })}
                        className={`${ACCION} text-red`}
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
