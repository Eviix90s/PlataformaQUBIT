"use client";

import { CheckCircle2, Play } from "lucide-react";
import AvanceLecciones from "@/components/progreso/AvanceLecciones";
import Boton from "@/components/ui/Boton";
import { useProgreso } from "@/lib/progreso/contexto";
import type { Candidato } from "./datos";

/** Avance del curso y botón a la siguiente lección pendiente (mismo criterio que "Continúa"). */
export default function HeroAvance({ curso, candidatos }: { curso: string; candidatos: Candidato[] }) {
  const { estado, listo } = useProgreso();
  const siguiente = candidatos.find((c) => !estado.lecciones[c.key]);
  const empezando = candidatos.every((c) => !estado.lecciones[c.key]);
  return (
    <div className="mt-6 flex max-w-xl flex-col gap-4">
      <AvanceLecciones claves={candidatos.map((c) => c.key)} etiqueta={`Avance en ${curso}`} />
      {!listo ? (
        <span aria-hidden="true" className="h-10 w-48 rounded-full bg-surface-2" />
      ) : siguiente ? (
        <Boton href={`/cursos/${siguiente.key}`} className="w-fit rounded-full! px-6!">
          <Play aria-hidden="true" className="size-4" />
          {empezando ? "Empezar el curso" : "Continuar curso"}
        </Boton>
      ) : (
        <p className="flex items-center gap-2 text-sm font-semibold text-logro">
          <CheckCircle2 aria-hidden="true" className="size-4" />
          ¡Vas al día! Completaste todas las lecciones disponibles.
        </p>
      )}
    </div>
  );
}
