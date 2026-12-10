"use client";

import Link from "next/link";
import { BookOpen, CalendarDays, GraduationCap, House, MessagesSquare, UserPlus, type LucideIcon } from "lucide-react";
import { CATEGORIAS_NOVEDAD } from "@/lib/novedades/tipos";
import { ICONOS } from "./Portada";

const ITEM =
  "flex min-h-10 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const claseItem = (activo = false) => `${ITEM} ${activo ? "bg-accent text-on-accent" : "text-text-2 hover:bg-surface-2 hover:text-text"}`;
const TITULO = "mb-1 flex items-center gap-2 px-3 text-xs font-bold uppercase tracking-wider text-text-3";
const ICONO = "size-4 shrink-0";

/** Menú de /novedades desde xl (antes la columna central queda angosta). Inicio y las categorías filtran el feed; debajo de xl el feed trae su barra de botones. */
export default function MenuLateral({ filtro, alCambiar }: { filtro: string; alCambiar: (id: string) => void }) {
  const filtroItem = (id: string, texto: string, Icono: LucideIcon) => (
    <li key={id}>
      <button type="button" aria-pressed={filtro === id} onClick={() => alCambiar(id)} className={claseItem(filtro === id)}>
        <Icono aria-hidden="true" className={ICONO} />
        {texto}
      </button>
    </li>
  );

  return (
    <nav aria-label="Secciones de novedades" className="sticky top-20 hidden max-h-[calc(100dvh-6rem)] flex-col gap-5 overflow-y-auto xl:flex">
      <ul>{filtroItem("todas", "Inicio", House)}</ul>
      <div>
        <p id="menu-noticias" className={TITULO}>
          Noticias
        </p>
        <ul aria-labelledby="menu-noticias">{CATEGORIAS_NOVEDAD.map((c) => filtroItem(c.id, c.nombre, ICONOS[c.id]))}</ul>
      </div>
      <div>
        <p id="menu-comunidad" className={TITULO}>
          Comunidad
          <span className="rounded border border-border px-1.5 text-[10px] font-bold normal-case leading-4 tracking-normal text-text-2">Próximamente</span>
        </p>
        {/* Sin enlace todavía: se anuncian como no disponibles y no reciben el foco. */}
        <ul aria-labelledby="menu-comunidad">
          {[
            { texto: "Publicaciones", Icono: MessagesSquare },
            { texto: "Siguiendo", Icono: UserPlus },
          ].map(({ texto, Icono }) => (
            <li key={texto}>
              <span role="link" aria-disabled="true" className={`${ITEM} cursor-not-allowed text-text-3`}>
                <Icono aria-hidden="true" className={ICONO} />
                {texto}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <ul className="border-t border-border pt-4">
        <li>
          <a href="#eventos" className={claseItem()}>
            <CalendarDays aria-hidden="true" className={ICONO} />
            Eventos
          </a>
        </li>
        <li>
          <a href="#cursos" className={claseItem()}>
            <GraduationCap aria-hidden="true" className={ICONO} />
            Cursos gratis
          </a>
        </li>
        <li>
          <Link href="/tablero" className={claseItem()}>
            <BookOpen aria-hidden="true" className={ICONO} />
            Mi aprendizaje
          </Link>
        </li>
      </ul>
    </nav>
  );
}
