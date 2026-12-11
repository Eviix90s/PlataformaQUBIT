import type { ComponentType, SVGProps } from "react";
import { HatGlasses } from "lucide-react";
import { TRAZO, iconoDe } from "@/components/marcas";
import type { Curso, CursoId } from "@/lib/contenido/tipos";
import type { EstadoProgreso } from "@/lib/progreso/tipos";

// Íconos de la órbita de Entrar: ChatGPT, sombrero de hacker (Lucide), Tux y n8n. Primeros pasos lleva la Q de QUBIT.
export const ICONO_CURSO: Record<CursoId, ComponentType<SVGProps<SVGSVGElement>>> = {
  "primeros-pasos": iconoDe(TRAZO.qubit),
  "ia-generativa": iconoDe(TRAZO.chatgpt),
  ciberseguridad: HatGlasses,
  linux: iconoDe(TRAZO.linux),
  automatizacion: iconoDe(TRAZO.n8n),
};

/**
 * Portada (imagen de fondo, decorativa; archivos en public/cursos/, convertidos a 3:2 con scripts/portada.mjs).
 * Las alturas van de 0 (arriba de la imagen) a 1 (abajo) y se ponen a ojo:
 * - encuadre: qué parte de la imagen se ve con el banner completo (0.5 = centrada).
 * - foco: qué renglón de la imagen queda a la vista en la franja pegada de la lección, al bajar.
 */
export type Portada = { src: string; encuadre: number; foco: number };

/** Portada de cada curso: su cabecera y, si el módulo no tiene la suya, el banner de sus lecciones. */
export const FONDO_CURSO: Partial<Record<CursoId, Portada>> = {
  "primeros-pasos": { src: "/cursos/primeros-pasos.webp", encuadre: 0.35, foco: 0.5 }, // pexels 5905878: estudiante con laptop y libreta
  // Foco: el renglón "Introducing ChatGPT" de las pantallas.
  "ia-generativa": { src: "/cursos/ia-generativa.webp", encuadre: 0.5, foco: 0.4 },
};

/**
 * Portada propia de cada módulo ('curso/modulo'): banner de sus lecciones.
 * Fotos de Pexels (licencia Pexels: uso libre); el número es el id de la foto: https://www.pexels.com/photo/<id>/
 * La del módulo 1 de IA Generativa es de Unsplash: https://unsplash.com/photos/<id>
 */
export const FONDO_MODULO: Record<string, Portada> = {
  "primeros-pasos/m1": { src: "/cursos/primeros-pasos-m1.webp", encuadre: 0.15, foco: 0.3 }, // pexels 5912280: laptop y mano que anota en una libreta
  "ia-generativa/m1": { src: "/cursos/ia-generativa-m1.webp", encuadre: 0.09, foco: 0.15 }, // unsplash NOrCov89Xm0 (licencia Unsplash): carpeta de apps de IA con ChatGPT, Claude y Gemini
  "ia-generativa/m2": { src: "/cursos/ia-generativa-m2.webp", encuadre: 0.5, foco: 0.5 }, // pexels 6153354: mano robótica y mano humana
  "ia-generativa/m3": { src: "/cursos/ia-generativa-m3.webp", encuadre: 0.4, foco: 0.28 }, // pexels 16094040: escribiendo en ChatGPT
  "ia-generativa/m4": { src: "/cursos/ia-generativa-m4.webp", encuadre: 0.15, foco: 0.23 }, // pexels 39190907: docente con laptop frente al pizarrón
  "ia-generativa/m5": { src: "/cursos/ia-generativa-m5.webp", encuadre: 0.55, foco: 0.6 }, // pexels 18069493: ilustración 3D de IA (Visualising AI)
  "ia-generativa/m6": { src: "/cursos/ia-generativa-m6.webp", encuadre: 0.5, foco: 0.48 }, // pexels 39190910: dos docentes frente al pizarrón
  "ciberseguridad/m1": { src: "/cursos/ciberseguridad-m1.webp", encuadre: 0.2, foco: 0.3 }, // pexels 5380669: persona con capucha frente a pantallas
  "ciberseguridad/m2": { src: "/cursos/ciberseguridad-m2.webp", encuadre: 0.35, foco: 0.38 }, // pexels 4973899: laptop con candado
  "ciberseguridad/m3": { src: "/cursos/ciberseguridad-m3.webp", encuadre: 0.4, foco: 0.45 }, // pexels 41507150: pantalla de inicio de sesión
  "ciberseguridad/m4": { src: "/cursos/ciberseguridad-m4.webp", encuadre: 0.5, foco: 0.5 }, // pexels 38701977: letras recortadas "PHISHING"
  "ciberseguridad/m5": { src: "/cursos/ciberseguridad-m5.webp", encuadre: 0.75, foco: 0.62 }, // pexels 16229745: apps de redes sociales en el celular
  "ciberseguridad/m6": { src: "/cursos/ciberseguridad-m6.webp", encuadre: 0.8, foco: 0.68 }, // pexels 32698507: router WiFi
  "linux/m1": { src: "/cursos/linux-m1.webp", encuadre: 0.15, foco: 0.3 }, // pexels 11034131: calcomanía de Tux
  "linux/m2": { src: "/cursos/linux-m2.webp", encuadre: 0.5, foco: 0.45 }, // pexels 1466609: laptop en un escritorio
  "linux/m3": { src: "/cursos/linux-m3.webp", encuadre: 0.25, foco: 0.35 }, // pexels 5380664: monitor con terminales
  "linux/m4": { src: "/cursos/linux-m4.webp", encuadre: 0.3, foco: 0.4 }, // pexels 4974912: dos laptops, una con terminal
  "linux/m5": { src: "/cursos/linux-m5.webp", encuadre: 0.5, foco: 0.55 }, // pexels 17489151: servidores
  "linux/m6": { src: "/cursos/linux-m6.webp", encuadre: 0.4, foco: 0.37 }, // pexels 1578750: sendero que se divide
  "automatizacion/m1": { src: "/cursos/automatizacion-m1.webp", encuadre: 0.55, foco: 0.5 }, // pexels 733758: reloj de arena y laptop
  "automatizacion/m2": { src: "/cursos/automatizacion-m2.webp", encuadre: 0.5, foco: 0.4 }, // pexels 7948041: pantalla con etapas de un proceso
  "automatizacion/m3": { src: "/cursos/automatizacion-m3.webp", encuadre: 0.2, foco: 0.3 }, // pexels 7821760: correo en una laptop
  "automatizacion/m4": { src: "/cursos/automatizacion-m4.webp", encuadre: 0.1, foco: 0.3 }, // pexels 5306431: docente con tableta y alumnos
  "automatizacion/m5": { src: "/cursos/automatizacion-m5.webp", encuadre: 0.45, foco: 0.45 }, // pexels 16544054: brazo robótico
  "automatizacion/m6": { src: "/cursos/automatizacion-m6.webp", encuadre: 0.4, foco: 0.42 }, // pexels 1181311: diagrama de flujo en un pizarrón
};

/** Foto que representa al curso en su tarjeta: su portada o, si no tiene, la de su primer módulo. */
export const portadaDeCurso = (id: CursoId): Portada | undefined => FONDO_CURSO[id] ?? FONDO_MODULO[`${id}/m1`];

/** Portada de una lección a partir de su clave ('curso/modulo/leccion'): la de su módulo o, si no tiene, la del curso. */
export const portadaDeLeccion = (key: string): Portada | undefined => {
  const [curso, modulo] = key.split("/");
  return FONDO_MODULO[`${curso}/${modulo}`] ?? FONDO_CURSO[curso as CursoId];
};

/** Estilo de una portada: la imagen y su encuadre. */
export const estiloPortada = (p: Portada) => ({ backgroundImage: `url("${p.src}")`, backgroundPosition: `center ${p.encuadre * 100}%` });

// shortcut: categoría = curso, hasta que existan mini cursos (entonces, campo categoria en el YAML)
export const CATEGORIA: Record<CursoId, string> = {
  "primeros-pasos": "Primeros pasos",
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
