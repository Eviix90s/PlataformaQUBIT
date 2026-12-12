"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { supabase, type Cliente } from "@/lib/supabase";
import { salir, sesionDeUrl } from "./acciones";
import { nivelDeToken, sesionVerificada } from "./sesion";

export type Cuenta = {
  estado: "cargando" | "invitado" | "cuenta";
  correo: string | null;
  /** false sin variables de entorno de Supabase: la app funciona solo como invitado. */
  disponible: boolean;
  salir: () => Promise<void>;
};

const INVITADO: Cuenta = { estado: "invitado", correo: null, disponible: false, salir: async () => {} };
const Contexto = createContext<Cuenta>(INVITADO);
const hayTokensEnUrl = () => typeof location !== "undefined" && /[#&]access_token=/.test(location.hash);

export function ProveedorCuenta({ children, cliente = supabase }: { children: ReactNode; cliente?: Cliente | null }) {
  // undefined = aún no llega el primer evento de Supabase.
  const [leida, setLeida] = useState<{ verificada: boolean; correo: string | null }>();

  useEffect(() => {
    if (!cliente) return;
    // Callback síncrono: Supabase puede bloquearse si aquí se llama a otro auth.*; por eso el nivel se lee del token.
    // Cada evento decide solo con su propio token: nada pasa de una sesión a otra.
    const { data } = cliente.auth.onAuthStateChange((_evento, s) => {
      const nivel = s ? nivelDeToken(s.access_token) : null;
      setLeida({ verificada: !!nivel && sesionVerificada({ ...nivel, soloApp: false }), correo: s?.user?.email ?? null });
    });
    return () => data.subscription.unsubscribe();
  }, [cliente]);

  // Regreso de un enlace de correo o de Google/GitHub: mientras se abre esa sesión, el estado sigue "cargando".
  const [abriendo, setAbriendo] = useState(hayTokensEnUrl);
  const abierta = useRef(false); // una sola vez, también con el doble efecto de desarrollo
  useEffect(() => {
    if (!cliente || !abriendo || abierta.current) return;
    abierta.current = true;
    // Si falla, la persona queda como invitada y la página de regreso lo dice.
    void sesionDeUrl(cliente).catch(() => {}).finally(() => setAbriendo(false));
  }, [cliente, abriendo]);

  const estado: Cuenta["estado"] = !cliente ? "invitado" : !leida || abriendo ? "cargando" : leida.verificada ? "cuenta" : "invitado";
  const valor: Cuenta = {
    estado,
    correo: estado === "cuenta" ? (leida?.correo ?? null) : null,
    disponible: cliente !== null,
    salir: async () => { if (cliente) await salir(cliente); },
  };
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export const useCuenta = () => useContext(Contexto);

/** Nombre para mostrar: el del perfil; si falta y hay cuenta, lo de antes de la @ del correo; si no, el texto de invitado. */
export function useNombre(nombre: string, invitado: string): string {
  const { correo } = useCuenta(); // solo hay correo con estado "cuenta"
  return nombre || correo?.split("@")[0] || invitado;
}
