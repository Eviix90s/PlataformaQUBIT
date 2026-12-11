"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Newspaper, Settings, User } from "lucide-react";
import icono from "@/app/icon.png";
import Foto from "@/components/perfil/Foto";
import { usePerfil } from "@/lib/perfil";
import { useProgreso } from "@/lib/progreso/contexto";
import Buscador from "./Buscador";
import Pildora from "./Pildora";
import Campana from "./Campana";

const foco =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const BOTON = `inline-flex size-10 items-center justify-center rounded-lg border border-border bg-surface text-text-2 hover:text-text ${foco}`;
const SECCIONES = [
  { href: "/tablero", texto: "Mi aprendizaje", Icono: BookOpen },
  { href: "/novedades", texto: "Novedades", Icono: Newspaper },
];

export default function Encabezado() {
  const { xp, nivel } = useProgreso();
  const ruta = usePathname();
  const perfil = usePerfil();
  return (
    <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-border bg-surface px-4 py-3">
      <Link
        href="/tablero"
        aria-label="QUBIT — ir a Mi aprendizaje"
        className={`flex items-center rounded-lg ${foco}`}
      >
        <Image
          src={icono}
          alt=""
          width={36}
          height={36}
          className="size-9 shrink-0 rounded-[25%] ring-1 ring-border"
        />
        <span aria-hidden="true" className="min-[400px]:ml-[11px]">
          <span className="hidden text-base font-bold leading-tight tracking-[-0.2px] min-[400px]:block">
            QUBIT
          </span>
          <span className="hidden text-[10px] uppercase tracking-[0.8px] text-text-2 sm:block">
            TecNM · Plataforma Educativa
          </span>
        </span>
      </Link>
      {/* Navegación y búsqueda: bajo lg van juntas en su propia fila (arriba la búsqueda queda aplastada); bajo sm la navegación es solo íconos; desde lg todo cabe en una fila. */}
      <div className="order-last flex w-full items-center gap-2 lg:order-none lg:w-auto lg:flex-1">
        <nav aria-label="Principal">
          <ul className="flex gap-1">
            {SECCIONES.map(({ href, texto, Icono }) => {
              const actual =
                ruta === href ||
                (href === "/tablero" && ruta?.startsWith("/cursos"));
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={actual ? "page" : undefined}
                    aria-label={texto}
                    title={texto}
                    className={`inline-flex min-h-10 items-center gap-2 rounded-lg border px-3 text-sm font-semibold ${foco} ${
                      actual
                        ? "border-accent-brd bg-accent-dim text-text"
                        : "border-transparent text-text-2 hover:bg-surface-2 hover:text-text"
                    }`}
                  >
                    <Icono aria-hidden="true" className="size-4" />
                    <span className="max-sm:sr-only">{texto}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <Buscador className="min-w-0 flex-1 lg:mx-auto lg:max-w-sm" />
      </div>
      <div className="flex items-center gap-2">
        {/* La píldora lleva a la experiencia del perfil; la línea verde es el avance hacia el siguiente nivel. */}
        <Link href="/perfil#experiencia" title="Ver mi experiencia" className={`relative rounded-full ${foco}`}>
          <Pildora className="pb-1.5 hover:text-text">
            Nivel <span className="font-display">{nivel.nivel}</span> · <span className="font-display">{xp}</span> XP
          </Pildora>
          <span aria-hidden="true" className="absolute inset-x-3 bottom-1 h-0.5 overflow-hidden rounded-full bg-border">
            <span className="block h-full rounded-full bg-logro" style={{ width: `${nivel.pct}%` }} />
          </span>
          <span className="sr-only">, {nivel.pct}% hacia el siguiente nivel. Ver mi experiencia</span>
        </Link>
        <Campana className={BOTON} />
        <Link
          href="/ajustes"
          aria-label="Ajustes"
          title="Ajustes"
          aria-current={ruta === "/ajustes" ? "page" : undefined}
          className={BOTON}
        >
          <Settings aria-hidden="true" className="size-5" />
        </Link>
        <Link
          href="/perfil"
          aria-label="Perfil"
          title="Perfil"
          aria-current={ruta === "/perfil" ? "page" : undefined}
          className={`${BOTON} overflow-hidden`}
        >
          {perfil.foto ? <Foto foto={perfil.foto} className="size-full rounded-[7px]" /> : <User aria-hidden="true" className="size-5" />}
        </Link>
      </div>
    </header>
  );
}
