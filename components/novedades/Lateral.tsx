// Solo servidor: columna derecha de /novedades (eventos y cursos gratis).
import Tarjeta from "@/components/ui/Tarjeta";
import { obtenerCursosGratis, obtenerEventosCurados } from "@/lib/novedades/contenido";
import { obtenerEventosDevpost, obtenerEventosMexico } from "@/lib/novedades/obtener";
import { EnIngles, EnlaceExterno } from "./piezas";
import { Miniatura } from "./Portada";

const MAX_EVENTOS = 6;
// id para las anclas del menú lateral; scroll-mt deja libre el encabezado fijo (113 px bajo lg).
const SECCION = "scroll-mt-32";
const TITULO = "mb-3 shrink-0 text-xs font-bold uppercase tracking-wider text-text-3";
// Dentro de la columna fija (desde lg): la tarjeta conserva su borde y su relleno, y solo la lista se desplaza.
// Los eventos se muestran completos si caben; los cursos toman el resto.
const TARJETA_FIJA = "lg:flex lg:min-h-48 lg:flex-col";
const LISTA_SCROLL = "lg:-mr-2 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain lg:pr-2";
const ENLACE =
  "rounded-sm break-words text-sm font-semibold leading-snug underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const ORIGEN = { curado: "Recomendado", gdg: "Google Developer Groups", devpost: "Devpost" };

/** Primero México (curados y GDG), luego los hackatones en línea de Devpost; máximo 6. */
export async function ProximosEventos() {
  const curados = obtenerEventosCurados().sort((a, b) => (a.inicio ?? "").localeCompare(b.inicio ?? ""));
  const [mexico, devpost] = await Promise.all([obtenerEventosMexico(), obtenerEventosDevpost()]);
  const eventos = [...curados, ...mexico, ...devpost].slice(0, MAX_EVENTOS);
  return (
    <Tarjeta id="eventos" className={`${SECCION} ${TARJETA_FIJA}`}>
      <h2 className={TITULO}>Próximos eventos</h2>
      {eventos.length === 0 ? (
        <p className="text-sm text-text-2">No hay eventos por ahora.</p>
      ) : (
        <ul tabIndex={0} aria-label="Próximos eventos" className={`flex flex-col gap-4 ${LISTA_SCROLL}`}>
          {eventos.map((e, i) => (
            <li key={i} className="flex gap-3">
              <Miniatura src={e.imagen} tipo="evento" className="size-12 rounded-md" />
              <div className="min-w-0">
                <EnlaceExterno href={e.enlace} lang={e.origen === "devpost" ? "en" : undefined} className={ENLACE}>
                  {e.titulo}
                </EnlaceExterno>
                <p className="mt-1 text-xs text-text-2">{e.fechas}</p>
                <p className="text-xs text-text-3">
                  {e.lugar} · {ORIGEN[e.origen]}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Tarjeta>
  );
}

export function CursosGratis() {
  return (
    <Tarjeta id="cursos" className={`${SECCION} ${TARJETA_FIJA} lg:flex-[1_1_0px]`}>
      <h2 className={TITULO}>Cursos gratis</h2>
      <ul tabIndex={0} aria-label="Cursos gratis" className={`flex flex-col gap-4 ${LISTA_SCROLL}`}>
        {obtenerCursosGratis().map((c) => (
          <li key={c.enlace} className="flex gap-3">
            <Miniatura src={c.logo} tipo="curso" logo className="size-10 rounded-md border border-border" />
            <div className="min-w-0">
              <EnlaceExterno href={c.enlace} lang={c.idioma === "en" ? "en" : undefined} className={ENLACE}>
                {c.titulo}
              </EnlaceExterno>
              <p className="mt-1 flex items-center gap-2 text-xs text-text-3">
                {c.plataforma}
                {c.idioma === "en" && <EnIngles />}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </Tarjeta>
  );
}
