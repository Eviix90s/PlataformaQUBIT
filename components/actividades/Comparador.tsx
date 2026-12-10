"use client";

import { useRef, useState } from "react";
import { Bot, Columns2, MessageSquareText, Trophy } from "lucide-react";
import { Marca, Marco, Reintentar, Resultado, useToque, type PropsDe } from "./comun";

type Lado = "a" | "b";

/** Comparador: dos prompts con su respuesta; se elige el mejor y se califica al elegir. */
export default function Comparador({ valor, resuelta, alResolver }: PropsDe<"comparador">) {
  const [elegida, setElegida] = useState<Lado | null>(null);
  const inicio = useRef<HTMLParagraphElement>(null);
  const toque = useToque();
  const marcada = elegida ?? (resuelta ? valor.mejor : null);
  const estado = elegida === null ? "previo" : elegida === valor.mejor ? "bien" : "mal";

  const elegir = (l: Lado) => {
    setElegida(l);
    alResolver(l === valor.mejor);
  };

  const tarjeta = (l: Lado) => {
    const { prompt, respuesta } = valor[l];
    const letra = l.toUpperCase();
    const mejor = marcada !== null && l === valor.mejor;
    const tono = elegida === l ? (mejor ? "border-logro/35 bg-logro/10" : "border-red/50 bg-red/10") : mejor ? "border-logro/35" : "border-border";
    return (
      <div key={l} className={`flex flex-col gap-3 rounded-lg border p-4 ${tono}`}>
        <div className="flex flex-wrap items-center gap-2">
          <span className="grid size-7 place-items-center rounded-md border border-border text-xs font-bold text-text-2">{letra}</span>
          <p className="font-semibold">Opción {letra}</p>
          {mejor && (
            <span className="ml-auto inline-flex items-center gap-1 rounded-full border border-logro/35 px-2 py-0.5 text-xs font-bold text-logro">
              <Trophy aria-hidden="true" className="size-3.5" />
              La mejor
            </span>
          )}
        </div>
        <div>
          <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-text-3">
            <MessageSquareText aria-hidden="true" className="size-3.5" />
            Prompt
          </p>
          <p className="whitespace-pre-line text-[15px] font-medium leading-relaxed">{prompt}</p>
        </div>
        <div className="flex-1 rounded-lg border border-border-soft bg-surface-2 p-3">
          <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-text-3">
            <Bot aria-hidden="true" className="size-3.5" />
            Respuesta de la IA
          </p>
          <p className="whitespace-pre-line text-[15px] leading-relaxed text-text-2">{respuesta}</p>
        </div>
        <button
          type="button"
          disabled={marcada !== null}
          onClick={() => elegir(l)}
          className={`flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border bg-surface px-4 text-sm font-semibold ${toque} enabled:hover:border-accent-brd disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent`}
        >
          {elegida === l ? (
            <>
              Tu elección
              <Marca bien={mejor} />
            </>
          ) : (
            `Elegir la opción ${letra}`
          )}
        </button>
      </div>
    );
  };

  return (
    <Marco icono={Columns2} tipo="Comparador de prompts" enunciado={valor.pregunta} refEnunciado={inicio}>
      <div className="grid gap-3 md:grid-cols-2">
        {tarjeta("a")}
        {tarjeta("b")}
      </div>
      {marcada !== null && (
        <Resultado
          estado={estado}
          titulo={estado === "mal" ? `La mejor es la opción ${valor.mejor.toUpperCase()}` : undefined}
          retro={valor.retro}
          enfocar={elegida !== null}
        >
          {estado === "mal" && (
            <Reintentar
              onClick={() => {
                setElegida(null);
                inicio.current?.focus();
              }}
            />
          )}
        </Resultado>
      )}
    </Marco>
  );
}
