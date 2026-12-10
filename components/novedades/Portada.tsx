"use client";

import { useState } from "react";
import Image from "next/image";
import { CalendarDays, GraduationCap, Megaphone, ShieldCheck, Sparkles, Terminal, Workflow } from "lucide-react";

/** Ícono por categoría (y por tipo de destacado o evento); el menú lateral usa los mismos. */
export const ICONOS = {
  ia: Sparkles,
  ciberseguridad: ShieldCheck,
  automatizacion: Workflow,
  linux: Terminal,
  evento: CalendarDays,
  aviso: Megaphone,
  curso: GraduationCap,
};

/**
 * Imagen decorativa (alt vacío: el titular ya dice de qué trata) en un marco de tamaño fijo, para que la tarjeta no salte.
 * Sin imagen, o si no carga, va la portada: panel neutro con el ícono de la categoría.
 */
/** logo: la imagen va completa sobre fondo blanco (los logos de marca no se recortan ni se pierden en el tema oscuro). */
export function Miniatura({ src, tipo, className = "", logo = false }: { src?: string | null; tipo: keyof typeof ICONOS; className?: string; logo?: boolean }) {
  const [rota, setRota] = useState(false);
  const Icono = ICONOS[tipo];
  return (
    <div className={`relative shrink-0 overflow-hidden ${logo && src && !rota ? "bg-white" : "bg-surface-2"} ${className}`}>
      {src && !rota ? (
        // next/image repite el error anterior a la hidratación al pasar onError. unoptimized: va directo al sitio de origen, sin pasar por el optimizador ni pedir remotePatterns.
        <Image
          src={src}
          alt=""
          fill
          unoptimized
          referrerPolicy="no-referrer"
          onError={() => setRota(true)}
          className={logo ? "object-contain p-1.5" : "object-cover"}
        />
      ) : (
        <span data-portada={tipo} aria-hidden="true" className="absolute inset-0 flex items-center justify-center text-text-3">
          <Icono className="size-1/3 max-h-12 max-w-12" />
        </span>
      )}
    </div>
  );
}
