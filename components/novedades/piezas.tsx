import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";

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
