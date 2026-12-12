"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useCuenta } from "@/lib/cuenta/contexto";
import { supabase, type Cliente } from "@/lib/supabase";
import { EnlaceVencido, TITULO } from "./compartido";

const ESPERA_MS = 10_000;
const sinSuscripcion = () => () => {};
const direccion = () => location.search + location.hash;

export default function Regreso({ cliente = supabase }: { cliente?: Cliente | null }) {
  const { estado } = useCuenta();
  const router = useRouter();
  const [agotado, setAgotado] = useState(false);
  // En el servidor no hay location: ahí no hay error que mostrar.
  const url = useSyncExternalStore(sinSuscripcion, direccion, () => "");
  const vencido = /[#?&]error_code=otp_expired(&|$)/.test(url);
  // Otro error, p. ej. error=access_denied al cancelar en Google o GitHub.
  const conError = /[#?&]error(_code)?=/.test(url);
  const listo = estado === "cuenta";

  useEffect(() => {
    if (listo) return router.replace("/tablero");
    // Cuenta el tiempo sin llegar a "cuenta".
    const id = setTimeout(() => setAgotado(true), ESPERA_MS);
    return () => clearTimeout(id);
  }, [listo, router]);

  if (!cliente || vencido) return <EnlaceVencido />;
  // Va antes que el límite de tiempo: si no, a los 10 s este mensaje cambiaría por el de enlace vencido.
  if (conError) return <EnlaceVencido mensaje="No se completó el inicio de sesión. Inténtalo de nuevo." />;
  if (agotado && !listo) return <EnlaceVencido />;
  return (
    <>
      <h1 className={TITULO}>Entrando a QUBIT</h1>
      <p className="text-sm text-text-2">Un momento…</p>
    </>
  );
}
