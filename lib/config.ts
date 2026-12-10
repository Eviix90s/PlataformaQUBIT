export type Config = {
  tema: "oscuro" | "claro";
  texto: "normal" | "grande" | "muy-grande";
  animaciones: boolean;
  vista: "cuadricula" | "lista";
};

export const CONFIG_DEFECTO: Config = { tema: "claro", texto: "normal", animaciones: true, vista: "cuadricula" };

const CLAVE = "cgia-config";

const TEMAS: Config["tema"][] = ["oscuro", "claro"];
const TEXTOS: Config["texto"][] = ["normal", "grande", "muy-grande"];
const VISTAS: Config["vista"][] = ["cuadricula", "lista"];
const elegir = <T>(opciones: T[], valor: unknown, defecto: T): T => (opciones.includes(valor as T) ? (valor as T) : defecto);

/** Cada campo inválido o ausente vuelve a su valor por defecto; las claves desconocidas se descartan. */
export function leerConfig(): Config {
  let g: Record<string, unknown> = {};
  try {
    g = JSON.parse(localStorage.getItem(CLAVE) ?? "null") ?? {};
  } catch {
    // JSON roto o almacenamiento bloqueado: se usan los valores por defecto
  }
  return {
    tema: elegir(TEMAS, g.tema, CONFIG_DEFECTO.tema),
    texto: elegir(TEXTOS, g.texto, CONFIG_DEFECTO.texto),
    animaciones: typeof g.animaciones === "boolean" ? g.animaciones : CONFIG_DEFECTO.animaciones,
    vista: elegir(VISTAS, g.vista, CONFIG_DEFECTO.vista),
  };
}

/** Script en línea de <head>: el HTML sale con `light`; quita la clase si se guardó oscuro y aplica el tamaño de texto, antes de pintar (sin parpadeo). */
export const SCRIPT_CONFIG = `try{var c=JSON.parse(localStorage.getItem("${CLAVE}")),h=document.documentElement;if(c.tema==="oscuro")h.classList.remove("light");if(c.texto==="grande"||c.texto==="muy-grande")h.dataset.texto=c.texto}catch(e){}`;

export function guardarConfig(parcial: Partial<Config>): Config {
  const config = { ...leerConfig(), ...parcial };
  try {
    localStorage.setItem(CLAVE, JSON.stringify(config));
  } catch {
    // modo privado o cuota llena: el cambio vale solo para esta sesión
  }
  dispatchEvent(new Event(CLAVE));
  return config;
}

/** Para useSyncExternalStore: avisa cuando cambia cgia-config en esta pestaña (guardarConfig) o en otra (storage). */
export function suscribirConfig(avisar: () => void) {
  addEventListener(CLAVE, avisar);
  addEventListener("storage", avisar);
  return () => {
    removeEventListener(CLAVE, avisar);
    removeEventListener("storage", avisar);
  };
}

/** Solo cliente: movimiento reducido del sistema o animaciones apagadas en la app (R2) — sin 3D, confeti ni letras animadas. */
export function sinMovimiento(): boolean {
  return matchMedia("(prefers-reduced-motion: reduce)").matches || !leerConfig().animaciones;
}
