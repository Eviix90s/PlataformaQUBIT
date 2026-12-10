"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Boton from "@/components/ui/Boton";
import { useProgreso } from "@/lib/progreso/contexto";

type Props = { leccionKey: string; cursoHref: string; anterior?: string; siguiente?: string };

/** Anterior / Siguiente (sin vecina con archivo: regresa al curso) y atajos ← / →. */
export default function NavegacionLeccion({ leccionKey, cursoHref, anterior, siguiente }: Props) {
  const router = useRouter();
  const completa = Boolean(useProgreso().estado.lecciones[leccionKey]);
  const izquierda = anterior ?? cursoHref;
  const derecha = siguiente ?? cursoHref;

  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return; // repeat: tecla mantenida
      if ((e.target as Element).closest?.("input, textarea, select, [contenteditable]")) return;
      if (document.querySelector('[aria-modal="true"]')) return; // un diálogo abierto (p. ej. subida de nivel) manda
      if (e.key === "ArrowLeft") router.push(izquierda);
      else if (e.key === "ArrowRight") router.push(derecha);
    };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  }, [router, izquierda, derecha]);

  return (
    <nav aria-label="Navegación entre lecciones" className="mt-8 flex items-center justify-between gap-3 border-t border-border pt-6">
      {/* Sin ninguna vecina, un solo "Volver al curso" (← sigue funcionando). */}
      {(anterior || siguiente) && (
        <Boton href={izquierda} variante="secundario" aria-keyshortcuts="ArrowLeft">
          <ArrowLeft aria-hidden="true" className="size-4" />
          {anterior ? "Anterior" : "Volver al curso"}
        </Boton>
      )}
      <Boton href={derecha} variante={completa ? "primario" : "secundario"} aria-keyshortcuts="ArrowRight" className="ml-auto">
        {!siguiente ? "Volver al curso" : completa ? "Siguiente lección" : "Siguiente"}
        <ArrowRight aria-hidden="true" className="size-4" />
      </Boton>
    </nav>
  );
}
