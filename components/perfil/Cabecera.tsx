"use client";

import { useState } from "react";
import { MapPin, Pencil } from "lucide-react";
import Boton from "@/components/ui/Boton";
import { useNombre } from "@/lib/cuenta/contexto";
import { fondoPortada, guardarPerfil, INTERESES, MAX, nombreCompleto, PORTADAS, REDES, usePerfil } from "@/lib/perfil";
import EditorImagen from "./EditorImagen";
import Foto from "./Foto";

// lucide-react no trae marcas: trazos simples en currentColor, igual que los íconos de redes de Novedades.
const ICONO = {
  github: (
    <>
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </>
  ),
  linkedin: (
    <>
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect width="4" height="12" x="2" y="9" />
      <circle cx="4" cy="4" r="2" />
    </>
  ),
  instagram: (
    <>
      <rect x="2" y="2" width="20" height="20" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <path d="M17.5 6.5h.01" />
    </>
  ),
  x: <path fill="currentColor" stroke="none" d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" />,
  facebook: <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />,
  youtube: (
    <>
      <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
      <path d="m10 15 5-3-5-3z" />
    </>
  ),
  web: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
      <path d="M2 12h20" />
    </>
  ),
};

const LAPIZ = "grid place-items-center rounded-full border border-border bg-surface text-text-2 hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const CAMPO =
  "w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-text placeholder:text-text-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** Portada de lado a lado de la pantalla, pegada al encabezado, con su lápiz para cambiarla sin salir del perfil. */
export function Portada() {
  const p = usePerfil();
  const [editando, setEditando] = useState(false);
  return (
    <div className="relative h-40 w-full sm:h-56 xl:h-64" style={{ background: fondoPortada(p.portada) }}>
      <div className="mx-auto flex w-full max-w-[1760px] justify-end px-4 pt-3 md:px-8 xl:px-12">
        <button type="button" aria-label="Cambiar portada" title="Cambiar portada" onClick={() => setEditando(true)} className={`${LAPIZ} size-9`}>
          <Pencil aria-hidden="true" className="size-4" />
        </button>
      </div>
      {editando && (
        <EditorImagen titulo="Portada" ancho={1600} alto={400} alGuardar={(portada) => guardarPerfil({ ...p, portada })} alCerrar={() => setEditando(false)}>
          <fieldset>
            <legend className="text-sm font-semibold">Elige una portada</legend>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {PORTADAS.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  aria-pressed={p.portada === o.id}
                  onClick={() => guardarPerfil({ ...p, portada: o.id })}
                  className={`h-14 rounded-md border border-border ring-accent ring-offset-2 ring-offset-surface focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent ${p.portada === o.id ? "ring-2" : ""}`}
                  style={{ background: o.fondo }}
                >
                  <span className="sr-only">{o.nombre}</span>
                </button>
              ))}
            </div>
            <p className="mt-3 text-xs text-text-3">O sube tu propia imagen y acomódala. En pantallas muy anchas o en celular se recorta un poco por los lados o por arriba.</p>
          </fieldset>
        </EditorImagen>
      )}
    </div>
  );
}

/** "Acerca de mí" con edición en el mismo lugar: Guardar, Borrar y Cancelar. */
function Acerca() {
  const p = usePerfil();
  const [borrador, setBorrador] = useState<string | null>(null); // null: no se está editando
  const cerrar = (acerca?: string) => {
    if (acerca !== undefined) guardarPerfil({ ...p, acerca });
    setBorrador(null);
  };
  return (
    <>
      <div className="mt-5 flex items-center justify-between gap-2 border-t border-border-soft pt-4">
        <h2 id="titulo-acerca" className="text-xs font-bold uppercase tracking-wider text-text-3">
          Acerca de mí
        </h2>
        {borrador === null && (
          <button type="button" aria-label="Editar Acerca de mí" title="Editar" onClick={() => setBorrador(p.acerca)} className="grid size-7 place-items-center rounded-md text-text-3 hover:bg-surface-2 hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
            <Pencil aria-hidden="true" className="size-3.5" />
          </button>
        )}
      </div>
      {borrador === null ? (
        <p className="mt-1 whitespace-pre-line break-words text-sm leading-relaxed text-text-2">{p.acerca || "Aún no escribes nada sobre ti. Cuéntale a la comunidad a qué te dedicas y qué quieres aprender."}</p>
      ) : (
        <form
          className="mt-2"
          onSubmit={(e) => {
            e.preventDefault();
            cerrar(borrador);
          }}
        >
          <textarea aria-labelledby="titulo-acerca" autoFocus rows={5} maxLength={MAX.acerca} value={borrador} onChange={(e) => setBorrador(e.target.value)} className={CAMPO} />
          <p className="mt-1 text-xs text-text-3">
            {borrador.length} de {MAX.acerca} caracteres
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Boton type="submit">Guardar</Boton>
            <Boton variante="secundario" onClick={() => cerrar()}>
              Cancelar
            </Boton>
            {p.acerca && (
              <Boton variante="fantasma" className="text-red" onClick={() => cerrar("")}>
                Borrar
              </Boton>
            )}
          </div>
        </form>
      )}
    </>
  );
}

/** Tarjeta del perfil (se encima sobre la portada): foto, nombre, alias, titular, enlaces y "Acerca de mí". Sin cuentas, todo sale de este navegador. */
export default function Cabecera() {
  const p = usePerfil();
  const nombre = useNombre(nombreCompleto(p), "Invitado");
  const [editandoFoto, setEditandoFoto] = useState(false);
  const redes = REDES.filter((r) => p[r.id]);
  return (
    <section aria-labelledby="nombre-perfil" className="relative -mt-16 rounded-xl border border-border bg-surface sm:-mt-20">
      <div className="px-5 pb-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="relative -mt-12 sm:-mt-14">
            <Foto foto={p.foto} className="size-24 rounded-2xl ring-4 ring-surface sm:size-28" />
            <button type="button" aria-label="Cambiar foto de perfil" title="Cambiar foto" onClick={() => setEditandoFoto(true)} className={`${LAPIZ} absolute -right-1 -top-1 size-7`}>
              <Pencil aria-hidden="true" className="size-3.5" />
            </button>
            {editandoFoto && (
              <EditorImagen
                titulo="Foto de perfil"
                ancho={320}
                alto={320}
                alGuardar={(foto) => guardarPerfil({ ...p, foto })}
                alQuitar={p.foto ? () => guardarPerfil({ ...p, foto: "" }) : undefined}
                alCerrar={() => setEditandoFoto(false)}
              >
                <div className="flex items-center gap-4">
                  <Foto foto={p.foto} className="size-24 rounded-2xl" />
                  <p className="text-sm text-text-2">Sube una imagen y acomódala: podrás moverla y cambiarle el tamaño antes de guardar.</p>
                </div>
              </EditorImagen>
            )}
          </div>
          <Boton href="/perfil/editar" variante="secundario">
            <Pencil aria-hidden="true" className="size-4" />
            Editar perfil
          </Boton>
        </div>
        <h1 id="nombre-perfil" className="mt-3 break-words font-display text-2xl font-semibold tracking-tight">
          {nombre}
        </h1>
        {p.titulo === "Estudiante" && <p className="mt-1 inline-block rounded-full border border-border px-2.5 py-0.5 text-xs font-semibold text-text-2">Estudiante</p>}
        {p.alias && <p className="text-sm text-text-3">@{p.alias}</p>}
        {p.titular && <p className="mt-1 break-words text-sm text-text-2">{p.titular}</p>}
        {p.ubicacion && (
          <p className="mt-1 flex items-center gap-1.5 text-sm text-text-2">
            <MapPin aria-hidden="true" className="size-4 shrink-0 text-text-3" />
            <span className="sr-only">Ubicación: </span>
            {p.ubicacion}
          </p>
        )}
        {redes.length > 0 && (
          <ul aria-label="Enlaces" className="mt-3 flex flex-wrap gap-1">
            {redes.map((r) => (
              <li key={r.id}>
                <a
                  href={p[r.id]}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={r.nombre}
                  className="grid size-9 place-items-center rounded-lg border border-border text-text-2 hover:bg-surface-2 hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    {ICONO[r.id]}
                  </svg>
                  <span className="sr-only">{r.nombre} (abre en otra pestaña)</span>
                </a>
              </li>
            ))}
          </ul>
        )}
        <Acerca />
        {p.intereses.length > 0 && (
          <ul aria-label="Intereses" className="mt-3 flex flex-wrap gap-2">
            {INTERESES.filter((i) => p.intereses.includes(i.id)).map((i) => (
              <li key={i.id} className="rounded-full border border-border px-3 py-0.5 text-xs font-semibold text-text-2">
                {i.nombre}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 text-xs text-text-3">Tu perfil y tu avance se guardan solo en este navegador. Con las cuentas llegarán los seguidores, el código QR de tu perfil y las invitaciones.</p>
      </div>
    </section>
  );
}
