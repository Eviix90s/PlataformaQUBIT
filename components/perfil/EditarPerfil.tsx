"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import { Upload } from "lucide-react";
import Boton from "@/components/ui/Boton";
import Tarjeta from "@/components/ui/Tarjeta";
import { enlaceValido, fondoPortada, guardarPerfil, INTERESES, leerPerfil, limpiarAlias, MAX, PORTADAS, REDES, TITULOS, type Perfil } from "@/lib/perfil";
import EditorImagen from "./EditorImagen";
import Foto from "./Foto";

const CAMPO =
  "mt-1 w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-text placeholder:text-text-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const ROTULO = "block text-sm font-semibold";
const AYUDA = "mt-1 text-xs text-text-3";
const OPCIONAL = <span className="font-normal text-text-3">(opcional)</span>;

const nada = () => () => {};

/** El perfil vive en el navegador: el formulario se pinta ya montado, con lo guardado, y no antes (sin saltos al hidratar). */
export default function EditarPerfil() {
  const montado = useSyncExternalStore(nada, () => true, () => false);
  return montado ? <Formulario /> : <p className="text-sm text-text-2">Cargando tu perfil…</p>;
}

function Formulario() {
  const [p, setP] = useState<Perfil>(leerPerfil);
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);
  const [editor, setEditor] = useState<"foto" | "portada" | null>(null);
  const poner = (cambio: Partial<Perfil>) => {
    setP((antes) => ({ ...antes, ...cambio }));
    setAviso(null);
  };
  const malos = REDES.filter((r) => p[r.id] !== "" && !enlaceValido(r.dominio, p[r.id]));

  function guardar(e: FormEvent) {
    e.preventDefault();
    if (malos.length > 0) {
      setAviso({ ok: false, texto: `Revisa el enlace de ${malos.map((r) => r.nombre).join(" y ")}.` });
      return;
    }
    setAviso(guardarPerfil(p) ? { ok: true, texto: "Perfil guardado." } : { ok: false, texto: "No se pudo guardar: el navegador no tiene espacio o bloquea el almacenamiento." });
  }

  return (
    <form onSubmit={guardar} noValidate>
      {/* Desde lg: imagen a la izquierda, datos al centro y enlaces a la derecha, para no dejar la pantalla vacía. */}
      <div className="grid gap-6 lg:grid-cols-2 lg:items-start 3xl:grid-cols-3">
        <Tarjeta>
          <h2 className="mb-4 text-lg font-bold">Portada y foto</h2>
          <div aria-hidden="true" className="h-28 rounded-lg sm:h-36" style={{ background: fondoPortada(p.portada) }} />
          <fieldset className="mt-3">
            <legend className={ROTULO}>Portada</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {PORTADAS.map((o) => (
                <label key={o.id} className="cursor-pointer">
                  <input type="radio" name="portada" value={o.id} checked={p.portada === o.id} onChange={() => poner({ portada: o.id })} className="peer sr-only" />
                  <span
                    className="block h-10 w-16 rounded-md border border-border ring-accent ring-offset-2 ring-offset-surface peer-checked:ring-2 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-accent"
                    style={{ background: o.fondo }}
                  />
                  <span className="sr-only">{o.nombre}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <Boton variante="secundario" className="mt-3" onClick={() => setEditor("portada")}>
            <Upload aria-hidden="true" className="size-4" />
            Subir mi portada
          </Boton>
          <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-border-soft pt-5">
            <Foto foto={p.foto} className="size-20 rounded-2xl" />
            <div className="flex flex-wrap gap-2">
              <Boton variante="secundario" onClick={() => setEditor("foto")}>
                <Upload aria-hidden="true" className="size-4" />
                {p.foto ? "Cambiar foto" : "Subir foto"}
              </Boton>
              {p.foto && (
                <Boton variante="fantasma" onClick={() => poner({ foto: "" })}>
                  Quitar foto
                </Boton>
              )}
            </div>
          </div>
          <p className={`${AYUDA} mt-3`}>Al subir una imagen podrás moverla y cambiarle el tamaño. Los cambios se guardan con el botón “Guardar perfil”.</p>
          {editor === "foto" && <EditorImagen titulo="Foto de perfil" ancho={320} alto={320} alGuardar={(foto) => (poner({ foto }), true)} alCerrar={() => setEditor(null)} />}
          {editor === "portada" && <EditorImagen titulo="Portada" ancho={1600} alto={400} alGuardar={(portada) => (poner({ portada }), true)} alCerrar={() => setEditor(null)} />}
        </Tarjeta>

        <Tarjeta>
          <h2 className="mb-4 text-lg font-bold">Datos públicos</h2>
          <div className="grid gap-4 sm:grid-cols-[9rem_minmax(0,1fr)]">
            <div>
              <label htmlFor="titulo" className={ROTULO}>
                Título {OPCIONAL}
              </label>
              <select id="titulo" value={p.titulo} aria-describedby="ayuda-titulo" onChange={(e) => poner({ titulo: e.target.value })} className={CAMPO}>
                <option value="">Sin título</option>
                {TITULOS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="nombre" className={ROTULO}>
                Nombre para mostrar
              </label>
              <input id="nombre" value={p.nombre} maxLength={MAX.nombre} autoComplete="nickname" onChange={(e) => poner({ nombre: e.target.value })} className={CAMPO} />
            </div>
          </div>
          <p id="ayuda-titulo" className={AYUDA}>
            El título lo eliges tú y va antes de tu nombre (por ejemplo, Dra. o Ing.). Cuando haya cuentas, la insignia de docente verificado se dará aparte.
          </p>
          <div className="mt-4">
            <label htmlFor="alias" className={ROTULO}>
              Nombre de usuario
            </label>
            <input id="alias" value={p.alias} maxLength={MAX.alias} autoComplete="off" aria-describedby="ayuda-alias" onChange={(e) => poner({ alias: limpiarAlias(e.target.value) })} className={CAMPO} />
            <p id="ayuda-alias" className={AYUDA}>
              Solo minúsculas, números y guion bajo. Se verá como @{p.alias || "usuario"}.
            </p>
          </div>
          <div className="mt-4">
            <label htmlFor="titular" className={ROTULO}>
              Titular {OPCIONAL}
            </label>
            <input id="titular" value={p.titular} maxLength={MAX.titular} placeholder="¿A qué te dedicas?" onChange={(e) => poner({ titular: e.target.value })} className={CAMPO} />
          </div>
          <div className="mt-4">
            <label htmlFor="ubicacion" className={ROTULO}>
              Ubicación {OPCIONAL}
            </label>
            <input id="ubicacion" value={p.ubicacion} maxLength={MAX.ubicacion} placeholder="Ciudad o país" autoComplete="off" onChange={(e) => poner({ ubicacion: e.target.value })} className={CAMPO} />
          </div>
          <div className="mt-4">
            <label htmlFor="acerca" className={ROTULO}>
              Acerca de mí {OPCIONAL}
            </label>
            <textarea id="acerca" value={p.acerca} maxLength={MAX.acerca} rows={4} aria-describedby="cuenta-acerca" onChange={(e) => poner({ acerca: e.target.value })} className={CAMPO} />
            <p id="cuenta-acerca" className={AYUDA}>
              {p.acerca.length} de {MAX.acerca} caracteres
            </p>
          </div>
          <fieldset className="mt-4">
            <legend className={ROTULO}>Intereses {OPCIONAL}</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {INTERESES.map((i) => {
                const elegido = p.intereses.includes(i.id);
                return (
                  <label key={i.id} className="cursor-pointer">
                    <input
                      type="checkbox"
                      checked={elegido}
                      onChange={() => poner({ intereses: elegido ? p.intereses.filter((x) => x !== i.id) : [...p.intereses, i.id] })}
                      className="peer sr-only"
                    />
                    <span className="inline-flex min-h-10 items-center rounded-full border border-border px-4 text-sm font-semibold text-text-2 peer-checked:border-accent peer-checked:bg-accent peer-checked:text-on-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent">
                      {i.nombre}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        </Tarjeta>

        <Tarjeta className="lg:col-span-2 3xl:col-span-1">
          <h2 className="mb-1 text-lg font-bold">
            Enlaces <span className="text-sm font-normal text-text-3">(opcional)</span>
          </h2>
          <p className="mb-4 text-xs text-text-3">Los que llenes aparecen como íconos debajo de tu nombre.</p>
          <div className="grid gap-4 sm:grid-cols-2 3xl:grid-cols-1">
            {REDES.map((r) => {
              const malo = malos.includes(r);
              return (
                <div key={r.id}>
                  <label htmlFor={r.id} className={ROTULO}>
                    {r.nombre}
                  </label>
                  <input
                    id={r.id}
                    type="url"
                    inputMode="url"
                    value={p[r.id]}
                    placeholder={r.ejemplo}
                    aria-invalid={malo}
                    aria-describedby={malo ? `error-${r.id}` : undefined}
                    onChange={(e) => poner({ [r.id]: e.target.value.trim() })}
                    className={`${CAMPO} ${malo ? "border-red" : ""}`}
                  />
                  {malo && (
                    <p id={`error-${r.id}`} className="mt-1 text-xs text-red">
                      {r.dominio ? `Debe empezar con https:// y ser de ${r.dominio}.` : "Debe empezar con https://."}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </Tarjeta>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Boton type="submit">Guardar perfil</Boton>
        <Boton href="/perfil" variante="secundario">
          Volver a mi perfil
        </Boton>
        <p role="status" className={`text-sm ${aviso?.ok ? "text-logro" : "text-red"}`}>
          {aviso?.texto}
          {aviso?.ok && (
            <>
              {" "}
              <Link href="/perfil" className="font-semibold underline underline-offset-2">
                Ver mi perfil
              </Link>
            </>
          )}
        </p>
      </div>
    </form>
  );
}
