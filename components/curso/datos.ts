import type { ComponentType, SVGProps } from "react";
import { HatGlasses } from "lucide-react";
import { TRAZO, iconoDe } from "@/components/marcas";
import type { Curso, CursoId } from "@/lib/contenido/tipos";
import type { EstadoProgreso } from "@/lib/progreso/tipos";

// Íconos de la órbita de Entrar: ChatGPT, sombrero de hacker (Lucide), Tux y n8n.
export const ICONO_CURSO: Record<CursoId, ComponentType<SVGProps<SVGSVGElement>>> = {
  "ia-generativa": iconoDe(TRAZO.chatgpt),
  ciberseguridad: HatGlasses,
  linux: iconoDe(TRAZO.linux),
  automatizacion: iconoDe(TRAZO.n8n),
};

// shortcut: categoría = curso, hasta que existan mini cursos (entonces, campo categoria en el YAML)
export const CATEGORIA: Record<CursoId, string> = {
  "ia-generativa": "IA Generativa",
  ciberseguridad: "Ciberseguridad",
  linux: "Linux",
  automatizacion: "Automatización",
};

/** Curso empezado: alguna lección o actividad suya tiene registro (las claves empiezan con `curso/`). */
export const empezado = (e: EstadoProgreso, id: string) =>
  [...Object.keys(e.lecciones), ...Object.keys(e.actividades)].some((k) => k.startsWith(`${id}/`));

export const totalLecciones = (c: Curso) => c.modulos.reduce((n, m) => n + m.lecciones.length, 0);
export const minutosDe = (lecciones: { minutos: number }[]) => lecciones.reduce((s, l) => s + l.minutos, 0);
export const duracion = (min: number) => (min < 60 ? `${min} min` : `${(min / 60).toFixed(1)} h`);

/** Lección en orden del temario; `key` = 'curso/modulo/leccion' (también es su ruta bajo /cursos). */
export type Candidato = { key: string; titulo: string; modulo: string };

/** Lecciones con archivo, en orden de módulo y lección: de aquí sale "Continúa" (R3). */
export const candidatosDe = (c: Curso, conArchivo: Set<string>): Candidato[] =>
  c.modulos.flatMap((m) =>
    m.lecciones
      .map((l) => ({ key: `${c.id}/${m.id}/${l.id}`, titulo: l.titulo, modulo: m.num }))
      .filter((l) => conArchivo.has(l.key)),
  );

/** Etiqueta neutra "Próximamente" / "En preparación" (como la de Entrar, con borde para leerse sobre surface-2). */
export const ETIQUETA_NEUTRA = "rounded-full border border-border bg-surface-2 px-2.5 py-0.5 text-xs font-semibold text-text-2";
