"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ArrowRight, Check, Scale, X } from "lucide-react";
import Boton from "@/components/ui/Boton";
import { Marco, Reintentar, Resultado, useToque, type PropsDe } from "./comun";

/** Una tarjeta a la vez; se aprueba con al menos 80 % de aciertos. */
export default function VerdaderoFalso({ valor, resuelta, alResolver }: PropsDe<"verdaderoFalso">) {
  const [respuestas, setRespuestas] = useState<boolean[]>([]);
  const [actual, setActual] = useState(0);
  const inicio = useRef<HTMLParagraphElement>(null);
  const afirmacion = useRef<HTMLParagraphElement>(null);
  const toque = useToque();
  const { tarjetas } = valor;
  const total = tarjetas.length;
  const minimo = Math.ceil((total * 4) / 5);
  const aciertos = (rs: boolean[]) => rs.filter((r, i) => r === tarjetas[i].verdadera).length;
  const aprueba = (rs: boolean[]) => aciertos(rs) * 5 >= total * 4; // enteros: sin errores de redondeo

  if (resuelta && respuestas.length === 0) {
    return (
      <Marco icono={Scale} tipo="Verdadero o falso" enunciado="Decide si cada afirmación es verdadera o falsa.">
        <Resultado estado="previo" retro={`Acertaste al menos ${minimo} de ${total}. Repasa las respuestas:`}>
          <ul className="mt-3 flex flex-col gap-2 text-[15px]">
            {tarjetas.map((t, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="mt-0.5 shrink-0 rounded-sm border border-border px-1.5 text-xs font-bold text-text-2">
                  {t.verdadera ? "Verdadero" : "Falso"}
                </span>
                {t.afirmacion}
              </li>
            ))}
          </ul>
        </Resultado>
      </Marco>
    );
  }

  const t = tarjetas[actual];
  const dicha = respuestas[actual];
  const respondida = dicha !== undefined;
  const terminado = respuestas.length === total;

  const responder = (v: boolean) => {
    const nuevas = [...respuestas, v];
    setRespuestas(nuevas);
    if (nuevas.length === total) alResolver(aprueba(nuevas));
  };
  const siguiente = () => {
    flushSync(() => setActual((a) => a + 1));
    afirmacion.current?.focus();
  };
  const boton = (v: boolean) => {
    const Icono = v ? Check : X;
    const tono = dicha !== v ? "border-border bg-surface-2" : v === t.verdadera ? "border-logro/35 bg-logro/10" : "border-red/50 bg-red/10";
    return (
      <button
        type="button"
        disabled={respondida}
        onClick={() => responder(v)}
        className={`flex min-h-12 items-center justify-center gap-2 rounded-lg border px-4 text-[15px] font-semibold ${toque} enabled:hover:border-accent-brd focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${tono}`}
      >
        <Icono aria-hidden="true" className="size-4" />
        {v ? "Verdadero" : "Falso"}
      </button>
    );
  };

  return (
    <Marco icono={Scale} tipo="Verdadero o falso" enunciado="Decide si cada afirmación es verdadera o falsa." refEnunciado={inicio}>
      <div>
        <p className="text-xs font-semibold text-text-3">
          Afirmación {actual + 1} de {total}
        </p>
        <p ref={afirmacion} tabIndex={-1} className="mt-1 text-[15px] font-medium leading-relaxed outline-none">
          {t.afirmacion}
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          {boton(true)}
          {boton(false)}
        </div>
      </div>

      {respondida && (
        <Resultado
          key={actual}
          estado={dicha === t.verdadera ? "bien" : "mal"}
          titulo={dicha === t.verdadera ? "¡Correcto!" : `Es ${t.verdadera ? "verdadera" : "falsa"}`}
          retro={t.retro}
          enfocar
        >
          {!terminado && (
            <Boton onClick={siguiente} className="mt-3">
              Siguiente afirmación
              <ArrowRight aria-hidden="true" className="size-4" />
            </Boton>
          )}
        </Resultado>
      )}
      {/* Región viva siempre presente: el puntaje se anuncia mientras el foco sigue en la última explicación. */}
      <div role="status">
        {terminado && (
          <Resultado
            estado={aprueba(respuestas) ? "bien" : "mal"}
            titulo={`Acertaste ${aciertos(respuestas)} de ${total}`}
            retro={
              aprueba(respuestas)
                ? "¡Muy bien! Dominas estas ideas."
                : `Necesitas al menos ${minimo} aciertos. Repasa las explicaciones y vuelve a intentarlo.`
            }
          >
            {!aprueba(respuestas) && (
              <Reintentar
                onClick={() => {
                  setRespuestas([]);
                  setActual(0);
                  inicio.current?.focus();
                }}
              />
            )}
          </Resultado>
        )}
      </div>
    </Marco>
  );
}
