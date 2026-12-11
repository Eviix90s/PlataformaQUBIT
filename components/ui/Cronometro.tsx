"use client";

import { useEffect } from "react";
import { sumarMinuto } from "@/lib/tiempo";

/**
 * Cuenta el tiempo en la plataforma: suma un minuto por cada minuto con la pestaña a la vista. No pinta nada.
 * shortcut: cuenta mientras la pestaña esté visible aunque la persona no toque nada; si hace falta más precisión, pausar tras unos minutos sin actividad.
 */
export default function Cronometro() {
  useEffect(() => {
    const id = setInterval(() => document.visibilityState === "visible" && sumarMinuto(), 60_000);
    return () => clearInterval(id);
  }, []);
  return null;
}
