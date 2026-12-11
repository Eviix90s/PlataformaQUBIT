"use client";

import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { Upload, X } from "lucide-react";
import Boton from "@/components/ui/Boton";
import { encuadre } from "@/lib/encuadre";

const MAX_ARCHIVO = 8 * 1024 * 1024;
const foco = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

interface Props {
  titulo: string;
  /** Tamaño de la imagen que se guarda, en píxeles. */
  ancho: number;
  alto: number;
  /** Devuelve false si no se pudo guardar (por ejemplo, sin espacio en el navegador). */
  alGuardar: (imagen: string) => boolean;
  alCerrar: () => void;
  /** Si hay imagen puesta, muestra "Quitar". */
  alQuitar?: () => void;
  /** Contenido extra sobre el botón de subir (las portadas predeterminadas). */
  children?: ReactNode;
}

/** Diálogo para subir una imagen y encuadrarla: se arrastra con el mouse o el dedo, se acerca con el control y se mueve con las flechas. */
export default function EditorImagen({ titulo, ancho, alto, alGuardar, alCerrar, alQuitar, children }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const elemento = useRef<HTMLImageElement | null>(null);
  const arrastre = useRef<{ px: number; py: number; x: number; y: number } | null>(null);
  const [img, setImg] = useState<{ url: string; w: number; h: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [error, setError] = useState("");

  useEffect(() => {
    const d = dialogo.current!;
    // showModal da foco atrapado, Escape y fondo; donde no existe (pruebas) se abre como diálogo simple.
    if (d.showModal) d.showModal();
    else d.setAttribute("open", "");
  }, []);
  useEffect(() => () => void (img && URL.revokeObjectURL(img.url)), [img]);

  const e = img ? encuadre(img.w, img.h, ancho, alto, zoom, pos.x, pos.y) : null;
  const mover = (x: number, y: number, z = zoom) => {
    if (!img) return;
    const r = encuadre(img.w, img.h, ancho, alto, z, x, y);
    setPos({ x: r.x, y: r.y });
  };

  function elegir(ev: ChangeEvent<HTMLInputElement>) {
    const archivo = ev.target.files?.[0];
    ev.target.value = "";
    if (!archivo) return;
    if (!archivo.type.startsWith("image/") || archivo.size > MAX_ARCHIVO) return setError("Elige una imagen (JPG, PNG o WebP) de menos de 8 MB.");
    const url = URL.createObjectURL(archivo);
    const im = new Image();
    im.onload = () => {
      elemento.current = im;
      setImg({ url, w: im.naturalWidth, h: im.naturalHeight });
      setZoom(1);
      setPos({ x: 0, y: 0 });
      setError("");
    };
    im.onerror = () => {
      URL.revokeObjectURL(url);
      setError("No se pudo leer esa imagen. Prueba con otra.");
    };
    im.src = url;
  }

  // El arrastre se mide en píxeles de pantalla y se pasa a píxeles de salida con el ancho real del marco.
  const alBajar = (ev: PointerEvent<HTMLDivElement>) => {
    ev.currentTarget.setPointerCapture(ev.pointerId);
    arrastre.current = { px: ev.clientX, py: ev.clientY, x: pos.x, y: pos.y };
  };
  const alMover = (ev: PointerEvent<HTMLDivElement>) => {
    const a = arrastre.current;
    if (!a) return;
    const k = ancho / ev.currentTarget.clientWidth;
    mover(a.x + (ev.clientX - a.px) * k, a.y + (ev.clientY - a.py) * k);
  };
  const alTeclear = (ev: KeyboardEvent<HTMLDivElement>) => {
    const paso = ancho * 0.02;
    const d = { ArrowLeft: [-paso, 0], ArrowRight: [paso, 0], ArrowUp: [0, -paso], ArrowDown: [0, paso] }[ev.key];
    if (!d) return;
    ev.preventDefault();
    mover(pos.x + d[0], pos.y + d[1]);
  };

  function guardar() {
    if (!e || !elemento.current) return;
    const lienzo = document.createElement("canvas");
    lienzo.width = ancho;
    lienzo.height = alto;
    lienzo.getContext("2d")!.drawImage(elemento.current, e.dx, e.dy, e.dw, e.dh);
    if (alGuardar(lienzo.toDataURL("image/jpeg", 0.82))) alCerrar();
    else setError("No se pudo guardar: el navegador no tiene espacio o bloquea el almacenamiento.");
  }

  const pct = (v: number, total: number) => `${(v / total) * 100}%`;
  return (
    <dialog
      ref={dialogo}
      aria-labelledby="titulo-editor"
      onClose={alCerrar}
      onClick={(ev) => ev.target === ev.currentTarget && alCerrar()}
      className="m-auto w-[min(34rem,calc(100vw-1.5rem))] rounded-xl border border-border bg-surface p-0 text-text backdrop:bg-black/60"
    >
      <div className="p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id="titulo-editor" className="text-lg font-bold">
            {titulo}
          </h2>
          <button type="button" aria-label="Cerrar" onClick={alCerrar} className={`grid size-9 place-items-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text ${foco}`}>
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>

        {img && e ? (
          <>
            <div
              tabIndex={0}
              role="group"
              aria-label="Encuadre: arrastra la imagen o usa las flechas del teclado para moverla"
              onPointerDown={alBajar}
              onPointerMove={alMover}
              onPointerUp={() => (arrastre.current = null)}
              onPointerCancel={() => (arrastre.current = null)}
              onKeyDown={alTeclear}
              className={`relative w-full cursor-grab touch-none overflow-hidden rounded-lg bg-surface-2 select-none active:cursor-grabbing ${foco}`}
              style={{ aspectRatio: `${ancho} / ${alto}` }}
            >
              {/* La vista previa es un blob local recién elegido: no pasa por el optimizador de imágenes. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.url}
                alt=""
                draggable={false}
                className="pointer-events-none absolute max-w-none"
                style={{ width: pct(e.dw, ancho), height: pct(e.dh, alto), left: pct(e.dx, ancho), top: pct(e.dy, alto) }}
              />
            </div>
            <p className="mt-2 text-xs text-text-3">Arrastra la imagen para acomodarla.</p>
            <label htmlFor="zoom-editor" className="mt-3 block text-sm font-semibold">
              Tamaño
            </label>
            <input
              id="zoom-editor"
              type="range"
              min={1}
              max={3}
              step={0.01}
              value={zoom}
              onChange={(ev) => {
                const z = Number(ev.target.value);
                setZoom(z);
                mover(pos.x, pos.y, z); // al alejar, la imagen vuelve a cubrir el marco
              }}
              className="mt-1 w-full accent-[var(--accent)]"
            />
          </>
        ) : (
          children
        )}

        <p role="alert" className="mt-2 min-h-5 text-sm text-red">
          {error}
        </p>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <label className={`inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-4 text-sm font-semibold hover:bg-surface-2 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent`}>
            <Upload aria-hidden="true" className="size-4" />
            {img ? "Elegir otra imagen" : "Subir imagen"}
            <input type="file" accept="image/*" onChange={elegir} className="sr-only" />
          </label>
          {img && <Boton onClick={guardar}>Guardar</Boton>}
          {!img && alQuitar && (
            <Boton
              variante="fantasma"
              onClick={() => {
                alQuitar();
                alCerrar();
              }}
            >
              Quitar
            </Boton>
          )}
          <Boton variante="fantasma" onClick={alCerrar}>
            Cancelar
          </Boton>
        </div>
      </div>
    </dialog>
  );
}
