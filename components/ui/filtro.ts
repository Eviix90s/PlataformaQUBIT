// Botón de filtro tipo píldora con aria-pressed (catálogo del tablero, noticias): activo en accent, inactivo neutro.
const BOTON = "inline-flex min-h-10 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export const claseFiltro = (activo: boolean) =>
  `${BOTON} ${activo ? "border-accent bg-accent text-on-accent" : "border-border text-text-2 hover:text-text"}`;
