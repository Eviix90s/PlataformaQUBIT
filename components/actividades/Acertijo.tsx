"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { Check, Lightbulb, Puzzle } from "lucide-react";
import Boton from "@/components/ui/Boton";
import { xpActividad } from "@/lib/xp";
import { Marco, Reintentar, Resultado, useAparecer, useToque, type PropsDe } from "./comun";

/** Sin mayúsculas, acentos ni espacios de sobra: «  Contraseña » = «contrasena». */
const normalizar = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/^[\p{P}\p{S}\s]+|[\p{P}\p{S}\s]+$/gu, "").replace(/\s+/g, " "); // signos de los extremos no cuentan: «prompt.», «¿alucinación?»

/** Acertijo: se escribe la respuesta; las pistas se revelan de una en una y cada una resta XP. */
export default function Acertijo({ valor, resuelta, alResolver }: PropsDe<"acertijo">) {
  const [intento, setIntento] = useState("");
  const [pistas, setPistas] = useState(0);
  const [resultado, setResultado] = useState<boolean | null>(null);
  const campo = useRef<HTMLInputElement>(null);
  const idCampo = useId();
  const toque = useToque();
  const aparecer = useAparecer();
  const quedan = valor.pistas.length - pistas;

  if (resuelta && resultado === null) {
    return (
      <Marco icono={Puzzle} tipo="Acertijo" enunciado={valor.enigma}>
        <Resultado estado="previo" retro={valor.retro}>
          <p className="mt-2 text-[15px]">
            La respuesta: <strong className="font-semibold text-text">{valor.respuestas[0]}</strong>
          </p>
        </Resultado>
      </Marco>
    );
  }

  const responder = (e: FormEvent) => {
    e.preventDefault();
    if (!intento.trim() || resultado !== null) return;
    const bien = valor.respuestas.some((r) => normalizar(r) === normalizar(intento));
    setResultado(bien);
    alResolver(bien, pistas);
  };

  return (
    <Marco icono={Puzzle} tipo="Acertijo" enunciado={valor.enigma}>
      <form onSubmit={responder} className="flex flex-col gap-2">
        <label htmlFor={idCampo} className="text-sm font-semibold text-text-2">
          Tu respuesta
        </label>
        <div className="flex flex-wrap gap-2">
          <input
            id={idCampo}
            ref={campo}
            value={intento}
            onChange={(e) => setIntento(e.target.value)}
            disabled={resultado !== null}
            autoComplete="off"
            className="min-h-11 min-w-0 flex-1 basis-48 rounded-lg border border-border bg-surface-2 px-4 text-base placeholder:text-text-3 focus-visible:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-70"
            placeholder="Escribe y presiona Enter"
          />
          <Boton type="submit" disabled={!intento.trim() || resultado !== null} className="min-h-11">
            <Check aria-hidden="true" className="size-4" />
            Responder
          </Boton>
        </div>
      </form>

      {valor.pistas.length > 0 && (
        <div className="mt-4">
          {/* Región viva siempre presente: el lector anuncia cada pista nueva sin mover el foco del botón. */}
          <div aria-live="polite">
            {pistas > 0 && (
              <ol aria-label="Pistas" className="mb-3 flex flex-col gap-2">
                {valor.pistas.slice(0, pistas).map((p, i) => (
                  <li
                    key={i}
                    className={`${aparecer} [--aparecer-escala:1] [--aparecer-y:-4px] flex items-start gap-2 rounded-lg border border-border-soft bg-surface-2 px-4 py-3 text-[15px]`}
                  >
                    <Lightbulb aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-warn" />
                    <span>
                      <span className="sr-only">Pista {i + 1}: </span>
                      {p}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>
          {resultado !== true && (
            <div className="flex flex-wrap items-center gap-3">
              {/* aria-disabled (no disabled) para que el foco no se pierda al agotar las pistas */}
              <button
                type="button"
                aria-disabled={quedan === 0}
                onClick={() => quedan > 0 && setPistas((n) => n + 1)}
                className={`inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-surface px-4 text-sm font-semibold hover:bg-surface-2 aria-disabled:opacity-50 aria-disabled:hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${quedan > 0 ? toque : ""}`}
              >
                <Lightbulb aria-hidden="true" className="size-4 text-warn" />
                {quedan > 0 ? `Ver pista (-${xpActividad(pistas) - xpActividad(pistas + 1)} XP)` : "Ya no hay más pistas"}
              </button>
              {quedan > 0 && (
                <p className="text-sm text-text-3">
                  {quedan === 1 ? "Queda 1 pista" : `Quedan ${quedan} pistas`}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {resultado !== null && (
        <Resultado
          estado={resultado ? "bien" : "mal"}
          retro={resultado ? valor.retro : "Esa no es la respuesta. Vuelve a leer el enigma con calma o pide una pista."}
          enfocar
        >
          {!resultado && (
            <Reintentar
              onClick={() => {
                flushSync(() => setResultado(null));
                campo.current?.select();
                campo.current?.focus();
              }}
            />
          )}
        </Resultado>
      )}
    </Marco>
  );
}
