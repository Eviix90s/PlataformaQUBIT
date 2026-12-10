import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import type { Redes } from "@/lib/novedades/redes";

/** Enlace a otro sitio: nueva pestaña sin acceso a esta (noopener) y aviso para lectores de pantalla. */
export function EnlaceExterno({ href, className = "", lang, children }: { href: string; className?: string; lang?: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {/* lang solo en lo visible: el aviso para lectores de pantalla sigue en español. */}
      {lang ? <span lang={lang}>{children}</span> : children}
      <ArrowUpRight aria-hidden="true" className="ml-0.5 inline size-3.5 align-[-0.125em] text-text-3" />
      <span className="sr-only"> (abre en otra pestaña)</span>
    </a>
  );
}

/** Insignia pequeña con borde (Noticia, categoría, EN). */
export const ETIQUETA = "rounded border border-border px-1.5 text-[10px] font-bold leading-4 tracking-wider text-text-2";

/** Etiqueta "EN" de contenido en inglés; el lector de pantalla dice "en inglés" (no la preposición "en"). */
export function EnIngles() {
  return (
    <span className={ETIQUETA}>
      <span aria-hidden="true">EN</span>
      <span className="sr-only">en inglés</span>
    </span>
  );
}

// lucide-react ya no trae íconos de marcas: se dibujan aquí, en un solo color (currentColor).
const RED = {
  x: { nombre: "X", url: "https://x.com/", icono: <path fill="currentColor" stroke="none" d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" /> },
  instagram: { nombre: "Instagram", url: "https://www.instagram.com/", icono: <><rect x="2" y="2" width="20" height="20" rx="5" /><circle cx="12" cy="12" r="4" /><path d="M17.5 6.5h.01" /></> },
  facebook: { nombre: "Facebook", url: "https://www.facebook.com/", icono: <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" /> },
} as const;

/** Íconos que llevan a las cuentas oficiales de la fuente. Solo enlaces: no se incrusta nada de esas redes. */
export function RedesOficiales({ fuente, redes }: { fuente: string; redes: Redes }) {
  const claves = (Object.keys(RED) as (keyof typeof RED)[]).filter((k) => redes[k]);
  if (claves.length === 0) return null;
  return (
    <ul aria-label={`Redes de ${fuente}`} className="flex items-center gap-1">
      {claves.map((k) => (
        <li key={k}>
          <a
            href={RED[k].url + redes[k]}
            target="_blank"
            rel="noopener noreferrer"
            title={`${fuente} en ${RED[k].nombre}`}
            className="grid size-7 place-items-center rounded-md text-text-3 hover:bg-surface-2 hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              {RED[k].icono}
            </svg>
            <span className="sr-only">
              {fuente} en {RED[k].nombre} (abre en otra pestaña)
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
