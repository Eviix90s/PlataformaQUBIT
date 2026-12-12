"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import Boton from "@/components/ui/Boton";
import { cambiarContrasena } from "@/lib/cuenta/acciones";
import { useCuenta } from "@/lib/cuenta/contexto";
import { supabase, type Cliente } from "@/lib/supabase";
import { ANCHO, Campo, EnlaceVencido, ERROR_RED } from "./compartido";

export default function NuevaContrasena({ cliente = supabase, cambiar = cambiarContrasena }: { cliente?: Cliente | null; cambiar?: typeof cambiarContrasena }) {
  const { estado } = useCuenta();
  const router = useRouter();
  const [nueva, setNueva] = useState("");
  const [repite, setRepite] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const enCurso = useRef(false);
  const formulario = useRef<HTMLFormElement>(null);

  const fallar = (mensaje: string) => {
    setError(mensaje);
    formulario.current?.querySelector<HTMLElement>("input")?.focus();
  };

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!cliente || enCurso.current) return;
    if (nueva !== repite) return fallar("Las contraseñas no coinciden.");
    enCurso.current = true;
    setOcupado(true);
    setError(null);
    try {
      const r = await cambiar(cliente, nueva);
      if (r.ok) router.replace("/tablero");
      else fallar(r.mensaje);
    } catch {
      fallar(ERROR_RED);
    } finally {
      enCurso.current = false;
      setOcupado(false);
    }
  }

  if (!cliente || estado === "invitado") return <EnlaceVencido />;
  if (estado === "cargando") return <p className="text-sm text-text-2">Un momento…</p>;

  return (
    <form ref={formulario} onSubmit={enviar} noValidate className="grid gap-4">
      <Campo id="nueva" etiqueta="Nueva contraseña" type="password" autoComplete="new-password" ayuda="Mínimo 8 caracteres" value={nueva} onChange={(e) => setNueva(e.target.value)} />
      <Campo id="repite" etiqueta="Repite la contraseña" type="password" autoComplete="new-password" value={repite} onChange={(e) => setRepite(e.target.value)} />
      <Boton type="submit" disabled={ocupado} className={ANCHO}>{ocupado ? "Un momento…" : "Guardar contraseña"}</Boton>
      {error && <p role="alert" className="text-sm text-red">{error}</p>}
    </form>
  );
}
