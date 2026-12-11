"use client";

import type { CSSProperties } from "react";
import { estiloPortada, type Portada } from "@/components/curso/datos";
import { useQuieto } from "@/components/presentacion";

/**
 * Portada en el banner de la lección (decorativa). Al bajar, se desliza lo necesario para que en la franja
 * que queda pegada se vea su foco y no una orilla (clase fondo-paralaje, en globals.css).
 * Con movimiento reducido o animaciones apagadas se queda quieta.
 */
export default function FondoLeccion({ fondo }: { fondo: Portada }) {
  const quieto = useQuieto();
  return (
    <div
      aria-hidden="true"
      data-fondo-leccion
      // --ancho-fondo debe coincidir con el ancho de esta capa: la imagen se escala con él.
      className={`absolute inset-y-0 right-0 w-full bg-cover [--ancho-fondo:100vw] md:w-[78%] md:[--ancho-fondo:78vw] ${quieto ? "" : "fondo-paralaje"}`}
      style={{ ...estiloPortada(fondo), "--foco": fondo.foco, "--encuadre": fondo.encuadre } as CSSProperties}
    />
  );
}
