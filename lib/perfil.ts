// Perfil del usuario mientras no hay cuentas: vive solo en este navegador (localStorage), nada sale al servidor.
import { useSyncExternalStore } from "react";

export interface Perfil {
  nombre: string;
  /** Uno de TITULOS o vacío. Lo elige la persona: no es un rol verificado. */
  titulo: string;
  alias: string;
  titular: string;
  acerca: string;
  ubicacion: string;
  /** ids de INTERESES. */
  intereses: string[];
  /** id de PORTADAS o una imagen propia (data:image/…). */
  portada: string;
  /** imagen propia (data:image/…) o vacío: se muestra el ícono de usuario. */
  foto: string;
  github: string;
  linkedin: string;
  instagram: string;
  x: string;
  facebook: string;
  youtube: string;
  web: string;
}

/** Portadas predeterminadas: degradados sobrios (no dependen del tema, van detrás de la foto). */
export const PORTADAS = [
  { id: "grafito", nombre: "Grafito", fondo: "linear-gradient(135deg, #101318, #2b323f)" },
  { id: "bosque", nombre: "Bosque", fondo: "linear-gradient(135deg, #064e3b, #047857)" },
  { id: "oceano", nombre: "Océano", fondo: "linear-gradient(135deg, #0c4a6e, #0369a1)" },
  { id: "noche", nombre: "Noche", fondo: "linear-gradient(135deg, #1e1b4b, #6d28d9)" },
  { id: "ambar", nombre: "Ámbar", fondo: "linear-gradient(135deg, #78350f, #b45309)" },
  { id: "malla", nombre: "Malla", fondo: "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.2) 1px, transparent 0) 0 0 / 16px 16px, linear-gradient(135deg, #101318, #2b323f)" },
] as const;

export const REDES = [
  { id: "github", nombre: "GitHub", dominio: "github.com", ejemplo: "https://github.com/tu-usuario" },
  { id: "linkedin", nombre: "LinkedIn", dominio: "linkedin.com", ejemplo: "https://www.linkedin.com/in/tu-usuario" },
  { id: "instagram", nombre: "Instagram", dominio: "instagram.com", ejemplo: "https://www.instagram.com/tu-usuario" },
  { id: "x", nombre: "X", dominio: "x.com", ejemplo: "https://x.com/tu-usuario" },
  { id: "facebook", nombre: "Facebook", dominio: "facebook.com", ejemplo: "https://www.facebook.com/tu-usuario" },
  { id: "youtube", nombre: "YouTube", dominio: "youtube.com", ejemplo: "https://www.youtube.com/@tu-canal" },
  // Sitio propio: cualquier dominio, pero solo https.
  { id: "web", nombre: "Sitio web", dominio: "", ejemplo: "https://tu-sitio.com" },
] as const;

export const INTERESES = [
  { id: "ia", nombre: "IA Generativa" },
  { id: "ciberseguridad", nombre: "Ciberseguridad" },
  { id: "linux", nombre: "Linux" },
  { id: "automatizacion", nombre: "Automatización" },
] as const;

/** Tratamiento que la persona elige para su nombre. "Estudiante" se muestra como etiqueta, no antes del nombre. */
export const TITULOS = ["Estudiante", "Ing.", "Lic.", "Mtro.", "Mtra.", "Dr.", "Dra.", "Prof.", "Profa."] as const;

export const PERFIL_DEFECTO: Perfil = { nombre: "", titulo: "", alias: "", titular: "", acerca: "", ubicacion: "", intereses: [], portada: "grafito", foto: "", github: "", linkedin: "", instagram: "", x: "", facebook: "", youtube: "", web: "" };
export const MAX = { nombre: 40, alias: 20, titular: 100, acerca: 400, ubicacion: 60 };

const CLAVE = "cgia-perfil";
const esImagen = (v: unknown): v is string => typeof v === "string" && v.startsWith("data:image/");
const texto = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Solo letras, números y guion bajo: así el alias servirá como @usuario cuando haya cuentas. */
export const limpiarAlias = (v: string) => v.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, MAX.alias);

/** Solo https y solo el dominio de esa red: un enlace del perfil no puede llevar a otro sitio. Con dominio vacío (sitio propio) basta que sea https. */
export function enlaceValido(dominio: string, url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && (dominio === "" || u.hostname === dominio || u.hostname.endsWith(`.${dominio}`));
  } catch {
    return false;
  }
}

/** Cada campo inválido vuelve a su valor por defecto (el almacenamiento lo puede editar cualquiera). */
export function sanear(g: Record<string, unknown>): Perfil {
  const enlaces = Object.fromEntries(REDES.map((r) => [r.id, typeof g[r.id] === "string" && enlaceValido(r.dominio, g[r.id] as string) ? g[r.id] : ""])) as Record<(typeof REDES)[number]["id"], string>;
  return {
    nombre: texto(g.nombre, MAX.nombre),
    titulo: TITULOS.find((t) => t === g.titulo) ?? "",
    alias: limpiarAlias(texto(g.alias, MAX.alias)),
    titular: texto(g.titular, MAX.titular),
    acerca: texto(g.acerca, MAX.acerca),
    ubicacion: texto(g.ubicacion, MAX.ubicacion),
    intereses: INTERESES.map((i) => i.id as string).filter((id) => Array.isArray(g.intereses) && g.intereses.includes(id)),
    portada: esImagen(g.portada) || PORTADAS.some((p) => p.id === g.portada) ? (g.portada as string) : PERFIL_DEFECTO.portada,
    foto: esImagen(g.foto) ? g.foto : "",
    ...enlaces,
  };
}

// useSyncExternalStore pide la misma referencia mientras no cambie el dato guardado.
let cache: { crudo: string | null; perfil: Perfil } = { crudo: null, perfil: PERFIL_DEFECTO };

export function leerPerfil(): Perfil {
  let crudo: string | null = null;
  try {
    crudo = localStorage.getItem(CLAVE);
  } catch {
    // almacenamiento bloqueado: perfil por defecto
  }
  if (crudo === cache.crudo) return cache.perfil;
  let g: Record<string, unknown> = {};
  try {
    g = JSON.parse(crudo ?? "null") ?? {};
  } catch {
    // JSON roto: perfil por defecto
  }
  cache = { crudo, perfil: sanear(g) };
  return cache.perfil;
}

/** Devuelve false si no cupo (por ejemplo, imágenes demasiado grandes para el almacenamiento). */
export function guardarPerfil(perfil: Perfil): boolean {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(sanear({ ...perfil })));
  } catch {
    return false;
  }
  dispatchEvent(new Event(CLAVE));
  return true;
}

function suscribir(avisar: () => void) {
  addEventListener(CLAVE, avisar);
  addEventListener("storage", avisar);
  return () => {
    removeEventListener(CLAVE, avisar);
    removeEventListener("storage", avisar);
  };
}

/** En el servidor y antes de hidratar es el perfil por defecto. */
export const usePerfil = () => useSyncExternalStore(suscribir, leerPerfil, () => PERFIL_DEFECTO);

/** "Dra. Ana López"; "Estudiante" no va antes del nombre. */
export const nombreCompleto = (p: Perfil) => (p.titulo && p.titulo !== "Estudiante" && p.nombre ? `${p.titulo} ${p.nombre}` : p.nombre);

export const fondoPortada = (portada: string) =>
  portada.startsWith("data:image/") ? `center / cover no-repeat url("${portada}")` : (PORTADAS.find((p) => p.id === portada) ?? PORTADAS[0]).fondo;
