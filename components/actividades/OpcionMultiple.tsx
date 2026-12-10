"use client";

import { useRef, useState } from "react";
import { ListChecks } from "lucide-react";
import { Marca, Marco, Reintentar, Resultado, useToque, type PropsDe } from "./comun";

/** Se califica al elegir; cada opción trae su propia retroalimentación. */
export default function OpcionMultiple({ valor, resuelta, alResolver }: PropsDe<"opcionMultiple">) {
  const [elegida, setElegida] = useState<number | null>(null);
  const inicio = useRef<HTMLParagraphElement>(null);
  const toque = useToque();
  const marcada = elegida ?? (resuelta ? valor.opciones.findIndex((o) => o.correcta) : null);
  const estado = elegida === null ? "previo" : valor.opciones[elegida].correcta ? "bien" : "mal";

  const elegir = (i: number) => {
    setElegida(i);
    alResolver(valor.opciones[i].correcta);
  };

  return (
    <Marco icono={ListChecks} tipo="Opción múltiple" enunciado={valor.pregunta} refEnunciado={inicio}>
      <ul className="flex flex-col gap-2">
        {valor.opciones.map((o, i) => {
          const esta = marcada === i;
          const tono = !esta ? "border-border bg-surface-2" : o.correcta ? "border-logro/35 bg-logro/10" : "border-red/50 bg-red/10";
          return (
            <li key={i}>
              <button
                type="button"
                disabled={marcada !== null}
                onClick={() => elegir(i)}
                className={`flex min-h-12 w-full items-center gap-3 rounded-lg border px-4 py-3 text-left text-[15px] ${toque} enabled:hover:border-accent-brd focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${tono}`}
              >
                <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-md border border-border text-xs font-bold text-text-2">
                  {String.fromCharCode(65 + i)}
                </span>
                <span className="min-w-0 flex-1">{o.texto}</span>
                {esta && <Marca bien={o.correcta} />}
              </button>
            </li>
          );
        })}
      </ul>
      {marcada !== null && (
        <Resultado estado={estado} retro={valor.opciones[marcada].retro} enfocar={elegida !== null}>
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
