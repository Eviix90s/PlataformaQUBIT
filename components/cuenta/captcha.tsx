"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { Captcha } from "@/lib/cuenta/acciones";

const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
// Sin token en este tiempo se sigue sin él: Supabase responde captcha_failed y el panel pide recargar.
const LIMITE_MS = 30_000;

type Turnstile = {
  render: (el: HTMLElement, o: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};
const api = () => (window as unknown as { turnstile?: Turnstile }).turnstile;

// Carga el script una sola vez (reutiliza la etiqueta si ya existe). Resuelve false si falla.
function cargar(): Promise<boolean> {
  if (api()) return Promise.resolve(true);
  return new Promise((resolver) => {
    let s = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT}"]`);
    if (!s) {
      s = document.createElement("script");
      s.src = SCRIPT;
      s.async = true;
      document.head.appendChild(s);
    }
    s.addEventListener("load", () => resolver(true));
    s.addEventListener("error", () => {
      s?.remove(); // así un intento posterior puede volver a cargarlo
      resolver(false);
    });
  });
}

// Captcha opcional: sin NEXT_PUBLIC_TURNSTILE_SITE_KEY, o sin `activo`, no hay script ni widget y obtener() da undefined.
// `esperando` es true mientras alguien espera un token que el widget aún no da (p. ej. un reto por resolver).
export function useCaptcha(activo: boolean): { widget: ReactNode; obtener: Captcha; esperando: boolean } {
  const clave = activo ? process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY : undefined;
  // Callback ref: el widget se pinta cuando existen los dos, script y contenedor, en el orden que lleguen.
  const [contenedor, setContenedor] = useState<HTMLDivElement | null>(null);
  const [esperando, setEsperando] = useState(false);
  const id = useRef<string>(undefined);
  const token = useRef<string>(undefined);
  const cola = useRef<((t: string | undefined) => void)[]>([]);
  const fallo = useRef(false);

  // Entrega el token vigente al primero que espera y pide otro (cada token sirve una sola vez).
  const entregar = useCallback(() => {
    const quien = cola.current[0];
    if (!quien || !token.current || !id.current) return;
    cola.current.shift();
    const t = token.current;
    token.current = undefined;
    api()?.reset(id.current);
    quien(t);
  }, []);

  useEffect(() => {
    if (!clave || !contenedor) return;
    let vivo = true;
    // Sin captcha utilizable nadie debe quedar esperando: Supabase rechazará con captcha_failed.
    const fallar = () => {
      fallo.current = true;
      cola.current.splice(0).forEach((r) => r(undefined));
    };
    void cargar().then((ok) => {
      if (!vivo) return;
      if (!ok || !api()) return fallar();
      try {
        id.current = api()!.render(contenedor, {
          sitekey: clave,
          callback: (t: string) => {
            token.current = t;
            entregar();
          },
          "error-callback": fallar,
          "refresh-expired": "auto",
          language: "es",
        });
      } catch {
        return fallar();
      }
      entregar();
    });
    return () => {
      vivo = false;
      if (id.current) api()?.remove(id.current);
      id.current = undefined;
      // Sin widget nadie recibirá token: se suelta a quien espera (y con eso se cancela su límite de 30 s).
      cola.current.splice(0).forEach((r) => r(undefined));
    };
  }, [clave, contenedor, entregar]);

  const obtener = useCallback<Captcha>(() => {
    if (!clave || fallo.current) return Promise.resolve(undefined);
    return new Promise((resolver) => {
      const quien = (t: string | undefined) => {
        clearTimeout(limite);
        cola.current = cola.current.filter((q) => q !== quien);
        if (!cola.current.length) setEsperando(false);
        resolver(t);
      };
      const limite = setTimeout(() => quien(undefined), LIMITE_MS);
      cola.current.push(quien);
      entregar();
      if (cola.current.includes(quien)) {
        setEsperando(true);
        contenedor?.scrollIntoView({ block: "nearest" });
      }
    });
  }, [clave, contenedor, entregar]);

  return { widget: clave ? <div ref={setContenedor} /> : null, obtener, esperando };
}
