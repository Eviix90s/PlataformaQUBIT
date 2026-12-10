"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ChevronDown, ChevronUp, GripVertical, ListOrdered } from "lucide-react";
import { barajar } from "@/lib/barajar";
import type { Agarre } from "./arrastre";
import { Comprobar, Marca, Marco, Reintentar, Resultado, useArrastre, type PropsDe } from "./comun";

const mudar = (o: number[], desde: number, hacia: number) => {
  const n = [...o];
  n.splice(hacia, 0, ...n.splice(desde, 1));
  return n;
};

/**
 * Ordenar pasos con los botones Subir/Bajar (WCAG 2.5.7) o arrastrando con mouse, dedo o teclado: el arrastre (dnd-kit)
 * llega aparte, cuando la actividad se acerca a la pantalla (useArrastre). Los pasos llegan en orden correcto y se barajan por actividadId.
 */
export default function Ordenar({ actividadId, valor, resuelta, alResolver }: PropsDe<"ordenar">) {
  const { pasos } = valor;
  const [orden, setOrden] = useState(() => barajar(pasos.length, actividadId));
  const [resultado, setResultado] = useState<boolean | null>(null);
  const [aviso, setAviso] = useState("");
  const inicio = useRef<HTMLParagraphElement>(null);
  const zona = useRef<HTMLOListElement>(null);
  const previo = resuelta && resultado === null;
  const vista = previo ? pasos.map((_, i) => i) : orden;
  const bloqueado = previo || resultado !== null;
  const { arrastre, agarres, alAgarre } = useArrastre(zona, !bloqueado);

  const mover = (boton: HTMLButtonElement, desde: number, hacia: number) => {
    flushSync(() => setOrden((o) => mudar(o, desde, hacia)));
    setAviso(`«${pasos[orden[desde]]}» ahora está en la posición ${hacia + 1} de ${pasos.length}.`);
    // React puede mover el nodo enfocado al reordenar: el foco vuelve al botón o, si quedó deshabilitado, al paso.
    (boton.disabled ? boton.closest("li")?.querySelector("button") : boton)?.focus();
  };

  const comprobar = () => {
    const bien = orden.every((p, i) => pasos[p] === pasos[i]); // por texto: dos pasos iguales valen en cualquier orden
    setResultado(bien);
    alResolver(bien);
  };

  return (
    <Marco icono={ListOrdered} tipo="Ordenar" enunciado={valor.instruccion} refEnunciado={inicio}>
      {!bloqueado && (
        <p className="mb-3 text-sm text-text-3">
          Arrastra cada paso a su lugar o usa los botones de subir y bajar. Con teclado también: Espacio para tomarlo, flechas para
          moverlo y Espacio para soltarlo.
        </p>
      )}
      <ol ref={zona} className="flex flex-col gap-2">
        {vista.map((p, i) => (
          <Paso
            key={p}
            n={i + 1}
            total={pasos.length}
            texto={pasos[p]}
            bloqueado={bloqueado}
            marca={resultado === null ? undefined : pasos[p] === pasos[i]}
            onMover={mover}
            agarre={agarres[p]}
          />
        ))}
      </ol>
      {arrastre && (
        <arrastre.ArrastreOrdenar
          id={actividadId}
          pasos={pasos}
          orden={orden}
          alMover={(desde, hacia) => setOrden((o) => mudar(o, desde, hacia))}
          alAgarre={alAgarre}
        />
      )}
      <p aria-live="polite" className="sr-only">
        {aviso}
      </p>

      {bloqueado ? (
        <Resultado estado={previo ? "previo" : resultado ? "bien" : "mal"} retro={valor.retro} enfocar={!previo}>
          {resultado === false && (
            <Reintentar
              onClick={() => {
                setResultado(null);
                inicio.current?.focus();
              }}
            />
          )}
        </Resultado>
      ) : (
        <Comprobar onClick={comprobar} />
      )}
    </Marco>
  );
}

const FLECHA =
  "flex min-h-6 flex-1 items-center justify-center text-text-2 enabled:hover:bg-surface enabled:hover:text-text disabled:opacity-40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent";

type PropsPaso = {
  n: number;
  total: number;
  texto: string;
  bloqueado: boolean;
  marca?: boolean;
  onMover(boton: HTMLButtonElement, desde: number, hacia: number): void;
  agarre?: Agarre;
};

function Paso({ n, total, texto, bloqueado, marca, onMover, agarre }: PropsPaso) {
  const tono = agarre?.arrastrando
    ? "relative z-10 border-accent bg-surface-2"
    : marca === undefined
      ? `border-border bg-surface-2 ${bloqueado ? "" : "hover:border-accent-brd"}`
      : marca
        ? "border-logro/35 bg-logro/10"
        : "border-red/50 bg-red/10";
  return (
    <li ref={agarre?.ref} style={agarre?.estilo} className={`flex rounded-lg border transition-colors ${tono}`}>
      <button
        type="button"
        {...agarre?.asa}
        disabled={bloqueado}
        onKeyDown={(e) => {
          agarre?.asa?.onKeyDown?.(e);
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") e.preventDefault(); // no cambiar de lección
        }}
        className="flex min-h-12 min-w-0 flex-1 touch-manipulation items-center gap-3 rounded-lg px-4 py-3 text-left text-[15px] enabled:cursor-grab focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-md border border-border text-xs font-bold text-text-2">
          {n}
        </span>
        <span className="min-w-0 flex-1">{texto}</span>
        {marca === undefined ? (
          !bloqueado && <GripVertical aria-hidden="true" className="size-5 shrink-0 text-text-3" />
        ) : (
          <Marca bien={marca} />
        )}
      </button>
      {!bloqueado && (
        <div className="flex w-11 shrink-0 flex-col border-l border-border">
          <button
            type="button"
            aria-label={`Subir el paso ${n}: ${texto}`}
            disabled={n === 1}
            onClick={(e) => onMover(e.currentTarget, n - 1, n - 2)}
            className={`${FLECHA} rounded-tr-lg`}
          >
            <ChevronUp aria-hidden="true" className="size-4" />
          </button>
          <button
            type="button"
            aria-label={`Bajar el paso ${n}: ${texto}`}
            disabled={n === total}
            onClick={(e) => onMover(e.currentTarget, n - 1, n)}
            className={`${FLECHA} rounded-br-lg border-t border-border`}
          >
            <ChevronDown aria-hidden="true" className="size-4" />
          </button>
        </div>
      )}
    </li>
  );
}
