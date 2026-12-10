"use client";

import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { CornerDownLeft, SquareTerminal } from "lucide-react";
import { Marco, Resultado, type PropsDe } from "./comun";

const PROMPT = "docente@qubit:~$";
const normalizar = (c: string) => c.trim().replace(/\s+/g, " ");
type Linea = { comando: string; salida: string; ok: boolean };

/**
 * Terminal simulada: compara el texto con el comando del paso actual; nunca ejecuta nada.
 * Enter corre el comando; ↑ / ↓ recorren los comandos ya escritos.
 */
export default function Terminal({ valor, resuelta, alResolver }: PropsDe<"terminal">) {
  const { pasos } = valor;
  const [paso, setPaso] = useState(0);
  const [lineas, setLineas] = useState<Linea[]>([]);
  const [comando, setComando] = useState("");
  const [recuerdo, setRecuerdo] = useState<number | null>(null); // índice en lineas al usar ↑ / ↓
  const campo = useRef<HTMLInputElement>(null);
  const previo = resuelta && lineas.length === 0;
  const terminado = previo || paso >= pasos.length;
  const vista = previo ? pasos.map((p) => ({ comando: p.comando, salida: p.salida, ok: true })) : lineas;

  const ejecutar = (e: FormEvent) => {
    e.preventDefault();
    const c = normalizar(comando);
    if (!c || terminado) return;
    const p = pasos[paso];
    const ok = c === normalizar(p.comando);
    setLineas((ls) => [...ls, { comando: c, salida: ok ? p.salida : `No es el comando que buscamos. Pista: ${p.pista}`, ok }]);
    setComando("");
    setRecuerdo(null);
    campo.current?.focus(); // también si se usó el botón de ejecutar
    if (ok) {
      setPaso(paso + 1);
      if (paso + 1 === pasos.length) alResolver(true);
    }
  };

  const teclas = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
    e.preventDefault(); // el cursor no salta al inicio ni a otra parte de la página
    if (!lineas.length) return;
    const desde = recuerdo ?? lineas.length;
    const i = e.key === "ArrowUp" ? Math.max(desde - 1, 0) : desde + 1;
    setRecuerdo(i < lineas.length ? i : null);
    setComando(i < lineas.length ? lineas[i].comando : "");
  };

  return (
    <Marco icono={SquareTerminal} tipo="Terminal" enunciado={valor.objetivo}>
      {!previo && (
        <p className="mb-3 text-sm text-text-3">
          {terminado ? `Completaste los ${pasos.length} pasos.` : `Paso ${paso + 1} de ${pasos.length} · Escribe el comando y presiona Enter.`}
        </p>
      )}
      {/* tema-oscuro: la terminal se ve oscura también en tema claro */}
      <div className="tema-oscuro overflow-hidden rounded-lg border border-border bg-bg font-mono text-sm text-text">
        <p className="flex items-center gap-2 border-b border-border-soft bg-surface px-3 py-2 font-sans text-xs text-text-3">
          <SquareTerminal aria-hidden="true" className="size-4" />
          Terminal de práctica: no ejecuta nada en tu equipo
        </p>
        <div className="p-3">
          <div role="log" aria-label="Historial de la terminal" className="flex flex-col gap-2">
            {vista.map((l, i) => (
              <div key={i}>
                <p className="break-all">
                  <span aria-hidden="true" className="text-accent">
                    {PROMPT}
                  </span>
                  <span className="sr-only">Comando:</span> {l.comando}
                </p>
                {l.salida && <pre className={`whitespace-pre-wrap break-words font-mono ${l.ok ? "text-text-2" : "text-warn"}`}>{l.salida}</pre>}
              </div>
            ))}
          </div>
          {!terminado && (
            <form
              onSubmit={ejecutar}
              className={`flex items-center gap-2 rounded-md ${vista.length ? "mt-2" : ""} focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent`}
            >
              <span aria-hidden="true" className="shrink-0 text-accent">
                {PROMPT}
              </span>
              <input
                ref={campo}
                value={comando}
                onChange={(e) => {
                  setComando(e.target.value);
                  setRecuerdo(null);
                }}
                onKeyDown={teclas}
                aria-label="Escribe un comando"
                autoComplete="off"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                className="min-h-10 min-w-0 flex-1 bg-transparent text-base text-text caret-accent outline-none"
              />
              <button
                type="submit"
                aria-label="Ejecutar comando"
                className="grid size-10 shrink-0 place-items-center rounded-md text-text-2 hover:bg-surface-2 hover:text-text focus-visible:outline-2 focus-visible:outline-accent"
              >
                <CornerDownLeft aria-hidden="true" className="size-4" />
              </button>
            </form>
          )}
        </div>
      </div>
      {terminado && (
        <Resultado
          estado={previo ? "previo" : "bien"}
          retro={previo ? "Estos son los comandos que usaste." : "Escribiste cada comando como en una terminal real. Así se trabaja en Linux."}
          enfocar={!previo}
        />
      )}
    </Marco>
  );
}
