"use client";

import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { TextCursorInput, X } from "lucide-react";
import { barajar } from "@/lib/barajar";
import { Comprobar, Marca, Marco, Reintentar, Resultado, useAparecer, useToque, type PropsDe } from "./comun";

/**
 * Completar: cada palabra del banco llena el siguiente hueco [[respuesta]]; tocar un hueco lleno (o la palabra ya puesta)
 * la regresa. Las palabras nunca salen del banco (solo cambian de estado) para que el foco del teclado no se pierda.
 */
export default function Completar({ actividadId, valor, resuelta, alResolver }: PropsDe<"completar">) {
  const partes = valor.texto.split(/\[\[(.+?)\]\]/); // posiciones impares = respuestas
  const respuestas = partes.filter((_, i) => i % 2 === 1);
  const [banco] = useState(() => barajar(valor.opciones.length, actividadId));
  const [huecos, setHuecos] = useState<(number | null)[]>(() => respuestas.map(() => null)); // opción puesta en cada hueco
  const [resultado, setResultado] = useState<boolean | null>(null);
  const inicio = useRef<HTMLParagraphElement>(null);
  const idAyuda = useId();
  const chips = useRef<(HTMLButtonElement | null)[]>([]);
  const toque = useToque();
  const aparecer = useAparecer();
  const previo = resuelta && resultado === null;
  const bloqueado = previo || resultado !== null;
  const lleno = huecos.every((o) => o !== null);
  const acierta = (h: number) => huecos[h] !== null && valor.opciones[huecos[h]].trim() === respuestas[h].trim();

  const poner = (o: number) =>
    setHuecos((hs) => {
      const k = hs.indexOf(null);
      return k < 0 ? hs : hs.map((x, i) => (i === k ? o : x));
    });
  const quitar = (h: number) => setHuecos((hs) => hs.map((x, i) => (i === h ? null : x)));
  const tocarChip = (o: number) => (huecos.includes(o) ? quitar(huecos.indexOf(o)) : !lleno && poner(o));
  const quitarDeHueco = (h: number) => {
    const o = huecos[h]!;
    flushSync(() => quitar(h));
    chips.current[o]?.focus(); // el botón del hueco desaparece: el foco va a la palabra que regresó
  };
  const comprobar = () => {
    const bien = respuestas.every((_, h) => acierta(h));
    setResultado(bien);
    alResolver(bien);
  };

  const hueco = (h: number) => {
    const o = huecos[h];
    if (previo || (bloqueado && o !== null)) {
      return (
        <span
          className={`mx-0.5 inline-flex items-center gap-1 rounded-md border px-2 font-semibold ${previo || acierta(h) ? "border-logro/35 bg-logro/10" : "border-red/50 bg-red/10"}`}
        >
          <span>{previo ? respuestas[h].trim() : valor.opciones[o!]}</span>
          {!previo && <Marca bien={acierta(h)} />}
        </span>
      );
    }
    if (o === null) {
      return (
        <span className="mx-0.5 inline-block w-20 border-b-2 border-dashed border-text-3 align-baseline">
          <span className="sr-only">espacio {h + 1} vacío</span>
        </span>
      );
    }
    return (
      <button
        key={o}
        type="button"
        onClick={() => quitarDeHueco(h)}
        aria-label={`Espacio ${h + 1}: ${valor.opciones[o]}. Quitar`}
        className={`mx-0.5 inline-flex items-center gap-1 rounded-md border border-accent-brd bg-accent-dim px-2 font-semibold hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${toque} ${aparecer} [--aparecer-escala:.9]`}
      >
        {valor.opciones[o]}
        <X aria-hidden="true" className="size-3.5 text-text-2" />
      </button>
    );
  };

  return (
    <Marco icono={TextCursorInput} tipo="Completar" enunciado="Completa el texto con las palabras correctas." refEnunciado={inicio}>
      <p className="text-[15px] leading-[2.4]">
        {partes.map((p, i) => (i % 2 === 1 ? <span key={i}>{hueco((i - 1) / 2)}</span> : p))}
      </p>

      {!bloqueado && (
        <div role="group" aria-label="Palabras para completar" aria-describedby={idAyuda} className="mt-4 rounded-lg border border-border-soft bg-surface-2 p-3">
          <p id={idAyuda} className="mb-2 text-xs font-semibold text-text-3">
            Toca una palabra para ponerla en el siguiente espacio vacío. Tócala otra vez para quitarla.
          </p>
          <div className="flex flex-wrap gap-2">
            {banco.map((o) => {
              const usada = huecos.includes(o);
              return (
                <button
                  key={o}
                  ref={(b) => {
                    chips.current[o] = b;
                  }}
                  type="button"
                  aria-pressed={usada}
                  aria-disabled={!usada && lleno}
                  onClick={() => tocarChip(o)}
                  className={`min-h-10 rounded-full border px-4 text-sm font-semibold ${toque} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${usada ? "border-dashed border-text-3 text-text-3" : "border-border bg-surface hover:border-accent-brd aria-disabled:opacity-60"}`}
                >
                  {valor.opciones[o]}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {bloqueado ? (
        <Resultado estado={previo ? "previo" : resultado ? "bien" : "mal"} retro={valor.retro} enfocar={!previo}>
          {resultado === false && (
            <Reintentar
              onClick={() => {
                setHuecos((hs) => hs.map((o, h) => (acierta(h) ? o : null))); // regresan solo las equivocadas
                setResultado(null);
                inicio.current?.focus();
              }}
            />
          )}
        </Resultado>
      ) : (
        <Comprobar onClick={comprobar} listo={lleno} falta="Llena todos los espacios para comprobar." />
      )}
    </Marco>
  );
}
