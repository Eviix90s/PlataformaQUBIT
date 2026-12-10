"use client";

import { useId, useRef, useState } from "react";
import { ChevronDown, Mail, MailCheck, ShieldAlert } from "lucide-react";
import { useQuieto } from "@/components/presentacion";
import { Comprobar, Marca, Marco, Reintentar, Resultado, useToque, type PropsDe } from "./comun";

/**
 * Bandeja simulada: por correo se marca "Phishing" o "Legítimo". Todo se pinta como texto plano
 * (React escapa el contenido; nada de HTML ni enlaces vivos): una URL del cuerpo se ve, pero no se puede abrir.
 */
export default function Phishing({ valor, resuelta, alResolver }: PropsDe<"phishing">) {
  const { correos } = valor;
  const [marcas, setMarcas] = useState<(boolean | null)[]>(() => correos.map(() => null)); // true = phishing
  const [abiertos, setAbiertos] = useState<boolean[]>(() => correos.map(() => false));
  const [resultado, setResultado] = useState<boolean | null>(null);
  const inicio = useRef<HTMLParagraphElement>(null);
  const base = useId();
  const toque = useToque();
  const quieto = useQuieto();
  const previo = resuelta && resultado === null;
  const bloqueado = previo || resultado !== null;
  const vista = previo ? correos.map((c) => c.esPhishing) : marcas;
  const acierta = (i: number) => vista[i] === correos[i].esPhishing;
  const aciertos = correos.filter((_, i) => acierta(i)).length;

  const marcar = (i: number, v: boolean) => setMarcas((ms) => ms.map((m, k) => (k === i ? v : m)));
  const comprobar = () => {
    const bien = correos.every((_, i) => acierta(i));
    setResultado(bien);
    alResolver(bien);
  };

  const opcion = (i: number, v: boolean) => {
    const Icono = v ? ShieldAlert : MailCheck;
    const puesta = vista[i] === v;
    const tono = !puesta ? "border-border bg-surface text-text-2" : bloqueado && !acierta(i) ? "border-red/50 bg-red/10 text-text" : (bloqueado ? "border-logro bg-logro/10 text-text" : "border-accent bg-accent-dim text-text");
    return (
      <button
        type="button"
        aria-pressed={puesta}
        disabled={bloqueado}
        onClick={() => marcar(i, v)}
        className={`flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg border px-3 text-sm font-semibold ${toque} enabled:hover:border-accent-brd focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${tono}`}
      >
        <Icono aria-hidden="true" className="size-4" />
        {v ? "Phishing" : "Legítimo"}
      </button>
    );
  };

  return (
    <Marco icono={Mail} tipo="Detecta el phishing" enunciado="¿Cuáles de estos correos son phishing? Ábrelos, léelos y márcalos." refEnunciado={inicio}>
      <p className="mb-3 text-sm text-text-3">Es una bandeja de práctica: ningún enlace funciona y nada sale de tu equipo.</p>
      <ul aria-label="Bandeja de entrada" className="flex flex-col gap-3">
        {correos.map((c, i) => {
          const abierto = abiertos[i];
          const idCuerpo = `${base}-cuerpo-${i}`;
          const marca = bloqueado ? acierta(i) : undefined;
          const tono = marca === undefined ? "border-border" : marca ? "border-logro/35" : "border-red/50";
          return (
            <li key={i} className={`rounded-lg border bg-surface-2 ${tono}`}>
              <button
                type="button"
                aria-expanded={abierto}
                aria-controls={idCuerpo}
                onClick={() => setAbiertos((as) => as.map((a, k) => (k === i ? !a : a)))}
                className="flex w-full items-start gap-3 rounded-lg px-4 py-3 text-left hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <Mail aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-text-3" />
                <span className="min-w-0 flex-1">
                  {/* abierto: remitente completo (su dominio suele ser la señal principal) */}
                  <span className={`block text-sm text-text-2 ${abierto ? "break-words" : "truncate"}`}>{c.remitente}</span>
                  <span className="block font-semibold">{c.asunto}</span>
                  {/* vista previa solo visual: el nombre del botón queda en remitente + asunto */}
                  {!abierto && (
                    <span aria-hidden="true" className="block truncate text-sm text-text-3">
                      {c.cuerpo}
                    </span>
                  )}
                </span>
                <ChevronDown aria-hidden="true" className={`mt-0.5 size-5 shrink-0 text-text-3 ${quieto ? "" : "transition-transform"} ${abierto ? "rotate-180" : ""}`} />
              </button>
              <div id={idCuerpo} hidden={!abierto} className="border-t border-border-soft px-4 py-3">
                <p className="whitespace-pre-line break-words text-[15px] leading-relaxed">{c.cuerpo}</p>
              </div>

              <div className="px-4 pb-4 pt-1">
                <div role="group" aria-label={`¿Phishing o legítimo? ${c.asunto}`} className="flex gap-2">
                  {opcion(i, true)}
                  {opcion(i, false)}
                </div>
                {bloqueado && (
                  <div className="mt-3">
                    <p className="flex items-center gap-2 text-sm font-semibold">
                      <Marca bien={acierta(i)} />
                      {c.esPhishing ? "Es phishing" : "Es legítimo"}
                    </p>
                    {c.senales.length > 0 && (
                      <div className="mt-2 rounded-lg border border-border-soft bg-surface p-3">
                        <p className="text-xs font-bold uppercase tracking-wide text-text-3">Señales que debiste notar</p>
                        <ul className="mt-1 list-disc pl-5 text-[15px] leading-relaxed text-text-2">
                          {c.senales.map((s, k) => (
                            <li key={k}>{s}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {bloqueado ? (
        <Resultado
          estado={previo ? "previo" : resultado ? "bien" : "mal"}
          retro={
            previo || resultado
              ? "Usa estas señales cuando revises tu correo institucional: remitente, urgencia y enlaces."
              : `Acertaste ${aciertos} de ${correos.length}. Revisa las señales de cada correo y vuelve a intentarlo.`
          }
          enfocar={!previo}
        >
          {resultado === false && (
            <Reintentar
              onClick={() => {
                setMarcas((ms) => ms.map((m, i) => (acierta(i) ? m : null))); // se quedan los aciertos
                setResultado(null);
                inicio.current?.focus();
              }}
            />
          )}
        </Resultado>
      ) : (
        <Comprobar onClick={comprobar} listo={marcas.every((m) => m !== null)} falta="Marca todos los correos para comprobar." />
      )}
    </Marco>
  );
}
