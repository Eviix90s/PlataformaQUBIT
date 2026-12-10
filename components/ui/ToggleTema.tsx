"use client";


const html = () => document.documentElement;

/** Avisa cuando cambian el tema (clase light) o el tamaño de texto (data-texto) del <html>. */
export function suscribirHtml(avisar: () => void) {
  const observador = new MutationObserver(avisar);
  observador.observe(html(), { attributes: true, attributeFilter: ["class", "data-texto"] });
  return () => observador.disconnect();
}
