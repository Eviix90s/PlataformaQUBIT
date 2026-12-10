"use client";

import { useRef, useState, type ReactNode } from "react";
import { Link2 } from "lucide-react";
import { barajar } from "@/lib/barajar";
import type { Agarre } from "./arrastre";
import { Comprobar, Marca, Marco, Reintentar, Resultado, useArrastre, type PropsDe } from "./comun";

type Lado = "izq" | "der";

/**
 * Relacionar: elegir un elemento de un lado y luego uno del otro (botones con aria-pressed, todo con teclado);
 * arrastrar con mouse o dedo es solo un atajo (dnd-kit llega aparte, cuando la actividad se acerca a la pantalla).
 * Pares en índices originales: unidos[i] = derecha elegida para izquierda i.
 */
export default function Relacionar({ actividadId, valor, resuelta, alResolver }: PropsDe<"relacionar">) {
  const { pares } = valor;
  const [derechas] = useState(() => barajar(pares.length, actividadId));
  const [unidos, setUnidos] = useState<(number | null)[]>(() => pares.map(() => null));
  const [sel, setSel] = useState<{ lado: Lado; i: number } | null>(null);
  const [resultado, setResultado] = useState<boolean | null>(null);
  const inicio = useRef<HTMLParagraphElement>(null);
  const zona = useRef<HTMLDivElement>(null);
  const previo = resuelta && resultado === null;
  const vista = previo ? pares.map((_, i) => i) : unidos;
  const bloqueado = previo || resultado !== null;
  const { arrastre, agarres, alAgarre } = useArrastre(zona, !bloqueado);

  const unir = (i: number, d: number) => {
    setUnidos((u) => u.map((x, k) => (k === i ? d : x === d ? null : x)));
    setSel(null);
  };
  const tocar = (lado: Lado, i: number) => {
    if (sel && sel.lado !== lado) unir(lado === "izq" ? i : sel.i, lado === "der" ? i : sel.i);
    else setSel(sel?.lado === lado && sel.i === i ? null : { lado, i });
  };
  const comprobar = () => {
    const bien = unidos.every((d, i) => d === i);
    setSel(null);
    setResultado(bien);
    alResolver(bien);
  };
  const izquierdaDe = (d: number) => vista.indexOf(d);

  const elemento = (lado: Lado, i: number) => {
    const pareja = lado === "izq" ? vista[i] : izquierdaDe(i);
    const unido = pareja !== null && pareja >= 0;
    const otro = unido ? (lado === "izq" ? pares[pareja].derecha : pares[pareja].izquierda) : "";
    const n = lado === "izq" ? i + 1 : unido ? pareja + 1 : null;
    const marca = resultado === null || !unido ? undefined : pareja === i;
    return (
      <Elemento
        key={i}
        n={n}
        elegido={sel?.lado === lado && sel.i === i}
        unido={unido}
        bloqueado={bloqueado}
        marca={marca}
        onClick={() => tocar(lado, i)}
        agarre={agarres[`${lado}-${i}`]}
      >
        {lado === "izq" ? pares[i].izquierda : pares[i].derecha}
        {unido && <span className="sr-only">, unido con «{otro}»</span>}
      </Elemento>
    );
  };

  return (
    <Marco icono={Link2} tipo="Relacionar" enunciado={valor.instruccion} refEnunciado={inicio}>
      {!bloqueado && <p className="mb-3 text-sm text-text-3">Toca un término y luego su pareja. Para cambiar un par, vuelve a elegirlo.</p>}
      <div ref={zona} className="grid gap-3 sm:grid-cols-2">
        <ul aria-label="Términos" className="flex flex-col gap-2">
          {pares.map((_, i) => elemento("izq", i))}
        </ul>
        <ul aria-label="Parejas" className="flex flex-col gap-2">
          {derechas.map((d) => elemento("der", d))}
        </ul>
      </div>
      {arrastre && <arrastre.ArrastreRelacionar id={actividadId} pares={pares} alUnir={unir} alAgarre={alAgarre} />}

      {bloqueado ? (
        <Resultado estado={previo ? "previo" : resultado ? "bien" : "mal"} retro={valor.retro} enfocar={!previo}>
          {resultado === false && (
            <Reintentar
              onClick={() => {
                setUnidos((u) => u.map((d, i) => (d === i ? d : null))); // se quedan los pares buenos
                setResultado(null);
                inicio.current?.focus();
              }}
            />
          )}
        </Resultado>
      ) : (
        <Comprobar onClick={comprobar} listo={unidos.every((d) => d !== null)} falta="Une todos los pares para comprobar." />
      )}
    </Marco>
  );
}

type PropsElemento = {
  n: number | null;
  elegido: boolean;
  unido: boolean;
  bloqueado: boolean;
  marca?: boolean;
  onClick(): void;
  agarre?: Agarre;
  children: ReactNode;
};

function Elemento({ n, elegido, unido, bloqueado, marca, onClick, agarre, children }: PropsElemento) {
  const tono =
    marca !== undefined
      ? marca
        ? "border-logro/35 bg-logro/10"
        : "border-red/50 bg-red/10"
      : elegido || agarre?.encima
        ? "border-accent bg-accent-dim"
        : unido
          ? "border-accent-brd bg-surface-2"
          : "border-border bg-surface-2";
  return (
    <li ref={agarre?.ref} style={agarre?.estilo} className={agarre?.arrastrando ? "relative z-10" : undefined}>
      <button
        type="button"
        {...agarre?.asa}
        aria-pressed={elegido}
        disabled={bloqueado}
        onClick={onClick}
        className={`flex min-h-12 w-full touch-manipulation items-center gap-3 rounded-lg border px-4 py-3 text-left text-[15px] transition-colors enabled:hover:border-accent-brd focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${tono}`}
      >
        <span
          aria-hidden="true"
          className={`grid size-7 shrink-0 place-items-center rounded-md border text-xs font-bold ${n === null ? "border-dashed border-text-3" : unido ? "border-accent-brd text-accent" : "border-border text-text-2"}`}
        >
          {n}
        </span>
        <span className="min-w-0 flex-1">{children}</span>
        {marca !== undefined && <Marca bien={marca} />}
      </button>
    </li>
  );
}
