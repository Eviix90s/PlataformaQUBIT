"use client";

import { useRef } from "react";
import Image from "next/image";
import { X, ZoomIn } from "lucide-react";

/** Captura de la lección: al hacer clic se abre en grande, en un diálogo nativo (Esc, clic afuera o el botón lo cierran). */
export default function ImagenAmpliable({ src, alt }: { src: string; alt: string }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => dialogo.current?.showModal()}
        aria-label={`Ampliar imagen: ${alt}`}
        className="group relative block w-full cursor-zoom-in rounded-lg outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
      >
        <Image src={src} alt={alt} width={1568} height={720} unoptimized className="h-auto w-full rounded-lg border border-border" />
        <span
          aria-hidden="true"
          className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 text-xs font-semibold text-text-2 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
        >
          <ZoomIn className="size-3.5" />
          Ampliar
        </span>
      </button>
      <dialog
        ref={dialogo}
        aria-label={alt}
        onClick={(ev) => ev.target === ev.currentTarget && ev.currentTarget.close()}
        className="m-auto max-h-[94vh] max-w-[96vw] overflow-visible bg-transparent p-0 backdrop:bg-black/75"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- tamaño libre: debe caber entera en la ventana */}
        <img src={src} alt={alt} className="max-h-[94vh] max-w-[96vw] rounded-lg border border-border object-contain" />
        <button
          type="button"
          onClick={() => dialogo.current?.close()}
          aria-label="Cerrar imagen"
          className="absolute top-3 right-3 flex size-9 items-center justify-center rounded-full border border-border bg-surface text-text outline-offset-2 hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-accent"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </dialog>
    </>
  );
}
