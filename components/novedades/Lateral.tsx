// Solo servidor: columna derecha de /novedades (eventos y cursos gratis).
import Tarjeta from "@/components/ui/Tarjeta";
import { obtenerCursosGratis, obtenerEventosCurados } from "@/lib/novedades/contenido";
import { obtenerEventosDevpost } from "@/lib/novedades/obtener";
import { EnIngles, EnlaceExterno } from "./piezas";

const MAX_EVENTOS = 6;
const TITULO = "mb-3 text-xs font-bold uppercase tracking-wider text-text-3";
const ENLACE =
  "rounded-sm break-words text-sm font-semibold leading-snug underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** Curados primero (por fecha de inicio), luego Devpost; máximo 6. */
export async function ProximosEventos() {
  const curados = obtenerEventosCurados().sort((a, b) => (a.inicio ?? "").localeCompare(b.inicio ?? ""));
  const eventos = [...curados, ...(await obtenerEventosDevpost())].slice(0, MAX_EVENTOS);
  return (
    <Tarjeta>
      <h2 className={TITULO}>Próximos eventos</h2>
      {eventos.length === 0 ? (
        <p className="text-sm text-text-2">No hay eventos por ahora.</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {eventos.map((e, i) => (
            <li key={i}>
              <EnlaceExterno href={e.enlace} lang={e.origen === "devpost" ? "en" : undefined} className={ENLACE}>
                {e.titulo}
              </EnlaceExterno>
              <p className="mt-1 text-xs text-text-2">{e.fechas}</p>
              <p className="text-xs text-text-3">
                {e.lugar} · {e.origen === "devpost" ? "Devpost" : "Recomendado"}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Tarjeta>
  );
}

export function CursosGratis() {
  return (
    <Tarjeta>
      <h2 className={TITULO}>Cursos gratis</h2>
      <ul className="flex flex-col gap-4">
        {obtenerCursosGratis().map((c) => (
          <li key={c.enlace}>
            <EnlaceExterno href={c.enlace} lang={c.idioma === "en" ? "en" : undefined} className={ENLACE}>
              {c.titulo}
            </EnlaceExterno>
            <p className="mt-1 flex items-center gap-2 text-xs text-text-3">
              {c.plataforma}
              {c.idioma === "en" && <EnIngles />}
            </p>
          </li>
        ))}
      </ul>
    </Tarjeta>
  );
}
