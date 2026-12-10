"use client";

import { useEffect, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Check, NotebookPen, Pencil } from "lucide-react";
import Boton from "@/components/ui/Boton";
import { useProgreso } from "@/lib/progreso/contexto";
import { Marco, Resultado, type PropsDe } from "./comun";

const MINIMO = 20; // caracteres (sin espacios de las orillas) para darla por resuelta
const ESPERA = 600; // ms sin teclear antes de guardar

/** Reflexión libre: no hay respuesta incorrecta. Se guarda sola y se resuelve al llegar a MINIMO caracteres. */
export default function Reflexion({ actividadId, valor, resuelta, alResolver }: PropsDe<"reflexion">) {
  const { estado, guardarReflexion } = useProgreso();
  const guardada = estado.reflexiones[actividadId] ?? "";
  const [texto, setTexto] = useState<string | null>(null); // null: no ha escrito en esta visita → se ve lo guardado
  const [editar, setEditar] = useState(false);
  const [guardado, setGuardado] = useState(false); // ya se guardó en esta visita: "Guardado" se anuncia una sola vez
  const [enEspera, setEnEspera] = useState(false); // cambios sin guardar: solo se indica a la vista
  const [lograda, setLograda] = useState(false); // la resolvió en esta visita
  const pendiente = useRef({ timer: undefined as ReturnType<typeof setTimeout> | undefined, texto: null as string | null, guardar: guardarReflexion });
  const area = useRef<HTMLTextAreaElement>(null);
  const idAyuda = useId();
  const vista = texto ?? guardada;
  const largo = vista.trim().length;

  // Al salir de la lección se guarda lo que faltaba sin esperar.
  useEffect(() => {
    const p = pendiente.current;
    return () => {
      clearTimeout(p.timer);
      if (p.texto !== null) p.guardar(actividadId, p.texto);
    };
  }, [actividadId]);

  const escribir = (t: string) => {
    setTexto(t);
    setEnEspera(true);
    const p = pendiente.current;
    Object.assign(p, { texto: t, guardar: guardarReflexion });
    clearTimeout(p.timer);
    p.timer = setTimeout(() => {
      p.texto = null;
      guardarReflexion(actividadId, t);
      setGuardado(true);
      setEnEspera(false);
    }, ESPERA);
    if (!resuelta && !lograda && t.trim().length >= MINIMO) {
      setLograda(true);
      alResolver(true);
    }
  };

  if (resuelta && texto === null && !editar) {
    return (
      <Marco icono={NotebookPen} tipo="Reflexión" enunciado={valor.pregunta}>
        <Resultado estado="previo" retro="Esta es tu reflexión guardada. Puedes editarla cuando quieras.">
          <p className="mt-3 whitespace-pre-line rounded-lg border border-border-soft bg-surface-2 p-3 text-[15px] leading-relaxed">
            {guardada || "(sin texto guardado)"}
          </p>
          <Boton
            variante="secundario"
            className="mt-3"
            onClick={() => {
              flushSync(() => setEditar(true));
              area.current?.focus();
            }}
          >
            <Pencil aria-hidden="true" className="size-4" />
            Editar
          </Boton>
        </Resultado>
      </Marco>
    );
  }

  const faltan = MINIMO - largo;
  return (
    <Marco icono={NotebookPen} tipo="Reflexión" enunciado={valor.pregunta}>
      <textarea
        ref={area}
        value={vista}
        onChange={(e) => escribir(e.target.value)}
        aria-label={valor.pregunta}
        aria-describedby={idAyuda}
        rows={4}
        placeholder="Escribe con tus palabras; no hay respuestas incorrectas."
        className="block w-full resize-y rounded-lg border border-border bg-surface-2 p-4 text-base leading-relaxed placeholder:text-text-3 focus-visible:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm text-text-3">
        <p id={idAyuda}>
          {resuelta || lograda || faltan <= 0
            ? "Se guarda sola mientras escribes."
            : `Escribe al menos ${MINIMO} caracteres para completarla. ${faltan === 1 ? "Te falta 1 carácter" : `Te faltan ${faltan} caracteres`}.`}
        </p>
        <p className="flex min-h-5 items-center gap-1 font-semibold">
          {/* El texto de la región viva no cambia al seguir escribiendo; la espera solo se ve. */}
          <span role="status" className={enEspera ? "sr-only" : "flex items-center gap-1 text-logro"}>
            {guardado && (
              <>
                <Check aria-hidden="true" className="size-4" />
                Guardado
              </>
            )}
          </span>
          {enEspera && <span aria-hidden="true">Guardando…</span>}
        </p>
      </div>
      {/* Región viva: "completada" se anuncia sin quitar el foco del campo. */}
      <div role="status">
        {(resuelta || lograda) && (
          <Resultado
            estado={lograda ? "bien" : "previo"}
            titulo={lograda ? "¡Reflexión completada!" : undefined}
            retro="Lo valioso es pensar en tu propia clase. Puedes seguir editándola cuando quieras."
          />
        )}
      </div>
    </Marco>
  );
}
