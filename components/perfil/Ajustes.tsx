"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { Moon, RotateCcw, Sun } from "lucide-react";
import Boton from "@/components/ui/Boton";
import { suscribirHtml } from "@/components/ui/ToggleTema";
import { guardarConfig, leerConfig, type Config } from "@/lib/config";
import { useProgreso } from "@/lib/progreso/contexto";

const html = () => document.documentElement;
const nada = () => () => {};

function Fila({ id, titulo, descripcion, children }: { id: string; titulo: string; descripcion: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-border-soft py-5 first:pt-0 last:border-0 last:pb-0">
      <div className="min-w-0 flex-1 basis-56">
        <p id={id} className="font-semibold">
          {titulo}
        </p>
        <p className="text-sm text-text-3">{descripcion}</p>
      </div>
      {children}
    </div>
  );
}

/** Control segmentado con radios nativos: flechas del teclado y lector de pantalla sin código extra. */
function Segmentado<T extends string>(props: {
  nombre: string;
  rotulo: string;
  valor: T;
  opciones: { valor: T; texto: string; icono?: ReactNode }[];
  alCambiar: (v: T) => void;
}) {
  return (
    <div role="radiogroup" aria-labelledby={props.rotulo} className="flex flex-wrap gap-1 rounded-3xl border border-border bg-bg p-1">
      {props.opciones.map((o) => (
        <label
          key={o.valor}
          className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-transparent px-4 text-sm font-semibold text-text-2 hover:text-text has-checked:border-accent has-checked:bg-accent has-checked:text-on-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
        >
          <input
            type="radio"
            name={props.nombre}
            value={o.valor}
            checked={props.valor === o.valor}
            onChange={() => props.alCambiar(o.valor)}
            className="sr-only"
          />
          {o.icono}
          {o.texto}
        </label>
      ))}
    </div>
  );
}

export default function Ajustes() {
  const { reiniciar } = useProgreso();
  // Tema y tamaño se leen del <html> (los cambia también el botón del encabezado y el script de arranque).
  const tema = useSyncExternalStore<Config["tema"]>(
    suscribirHtml,
    () => (html().classList.contains("light") ? "claro" : "oscuro"),
    () => "claro",
  );
  const texto = useSyncExternalStore<Config["texto"]>(
    suscribirHtml,
    () => (html().dataset.texto ?? "normal") as Config["texto"],
    () => "normal",
  );
  // Guardado en cgia-config (true en servidor/hidratación); tras un cambio manda el estado local.
  const guardadas = useSyncExternalStore(nada, () => leerConfig().animaciones, () => true);
  const [cambio, setCambio] = useState<boolean | null>(null);
  const animaciones = cambio ?? guardadas;
  const [confirmando, setConfirmando] = useState(false);
  const [aviso, setAviso] = useState("");

  function cambiarTema(t: Config["tema"]) {
    html().classList.toggle("light", t === "claro");
    guardarConfig({ tema: t });
  }
  function cambiarTexto(t: Config["texto"]) {
    html().dataset.texto = t;
    guardarConfig({ texto: t });
  }
  function cerrarConfirmacion(mensaje: string) {
    setConfirmando(false);
    setAviso(mensaje);
    document.getElementById("reiniciar")?.focus(); // el botón con foco desaparece: se devuelve al disparador
  }

  return (
    <div className="rounded-lg border border-border bg-surface p-5 md:p-6">
      <Fila id="rotulo-tema" titulo="Tema" descripcion="Elige cómo se ve QUBIT.">
        <Segmentado
          nombre="tema"
          rotulo="rotulo-tema"
          valor={tema}
          alCambiar={cambiarTema}
          opciones={[
            { valor: "oscuro", texto: "Oscuro", icono: <Moon aria-hidden="true" className="size-4" /> },
            { valor: "claro", texto: "Claro", icono: <Sun aria-hidden="true" className="size-4" /> },
          ]}
        />
      </Fila>

      <Fila id="rotulo-texto" titulo="Tamaño del texto" descripcion="Agranda las letras de toda la plataforma.">
        <Segmentado
          nombre="texto"
          rotulo="rotulo-texto"
          valor={texto}
          alCambiar={cambiarTexto}
          opciones={[
            { valor: "normal", texto: "Normal" },
            { valor: "grande", texto: "Grande" },
            { valor: "muy-grande", texto: "Muy grande" },
          ]}
        />
      </Fila>

      <Fila id="rotulo-animaciones" titulo="Animaciones" descripcion="Movimiento, escenas 3D y confeti al subir de nivel.">
        <label className="inline-flex cursor-pointer items-center gap-3">
          <span aria-hidden="true" className="text-sm text-text-2">
            {animaciones ? "Activadas" : "Desactivadas"}
          </span>
          <input
            type="checkbox"
            role="switch"
            aria-labelledby="rotulo-animaciones"
            checked={animaciones}
            onChange={(e) => setCambio(guardarConfig({ animaciones: e.target.checked }).animaciones)}
            className={`relative h-7 w-12 shrink-0 cursor-pointer appearance-none rounded-full border-2 border-text-3 before:absolute before:top-0.5 before:left-0.5 before:size-5 before:rounded-full before:bg-text-2 ${animaciones ? "transition-colors before:transition-transform" : ""} checked:border-accent checked:bg-accent checked:before:translate-x-5 checked:before:bg-on-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent`}
          />
        </label>
      </Fila>

      <Fila
        id="rotulo-reiniciar"
        titulo="Reiniciar progreso"
        descripcion="Borra tus lecciones completadas, XP, insignias y respuestas guardadas en este navegador."
      >
        <Boton
          id="reiniciar"
          variante="secundario"
          aria-expanded={confirmando}
          aria-controls="confirmar-reinicio"
          onClick={() => {
            setAviso("");
            setConfirmando(true);
          }}
          className="border-red/50! text-red!"
        >
          <RotateCcw aria-hidden="true" className="size-4" />
          Reiniciar progreso
        </Boton>
        {confirmando && (
          <div
            id="confirmar-reinicio"
            role="group"
            aria-labelledby="pregunta-reinicio"
            className="w-full rounded-md border border-red/50 bg-surface-2 p-4"
          >
            <p id="pregunta-reinicio" className="font-semibold">
              ¿Seguro que quieres borrar todo tu avance?
            </p>
            <p className="mt-1 text-sm text-text-2">Esta acción no se puede deshacer.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {/* Foco inicial en la opción segura: dos Enter seguidos no borran nada. */}
              <Boton variante="secundario" autoFocus onClick={() => cerrarConfirmacion("")}>
                Cancelar
              </Boton>
              <Boton
                className="bg-red! text-surface!"
                onClick={() => {
                  reiniciar();
                  cerrarConfirmacion("Tu progreso se reinició. Puedes empezar de nuevo cuando quieras.");
                }}
              >
                Sí, borrar mi avance
              </Boton>
            </div>
          </div>
        )}
        <p role="status" className="w-full text-sm font-semibold text-accent">
          {aviso}
        </p>
      </Fila>
    </div>
  );
}
