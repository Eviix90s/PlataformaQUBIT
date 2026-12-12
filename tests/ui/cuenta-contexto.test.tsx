import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode, useEffect } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import type { Cliente } from "@/lib/supabase";
import { ProveedorCuenta, useCuenta } from "@/lib/cuenta/contexto";
import { sesionCon, token } from "../cuenta/token";

// Cliente falso: avisa INITIAL_SESSION (si se pide) y guarda el callback para disparar más eventos.
function clienteFalso(sesion: unknown, avisa = true) {
  const unsubscribe = vi.fn();
  let avisar: (e: string, s: unknown) => void = () => {};
  const c = {
    auth: {
      onAuthStateChange: vi.fn((cb: (e: string, s: unknown) => void) => {
        avisar = cb;
        if (avisa) cb("INITIAL_SESSION", sesion);
        return { data: { subscription: { unsubscribe } } };
      }),
      signOut: vi.fn().mockResolvedValue({ error: null }),
      setSession: vi.fn(),
    },
  };
  const evento = (e: string, s: unknown) => act(() => avisar(e, s));
  return { c, unsubscribe, evento, cliente: c as unknown as Cliente };
}

// Cada estado que llega a pantalla, en orden.
let vistos: string[] = [];
function Estado() {
  const c = useCuenta();
  useEffect(() => void vistos.push(c.estado), [c.estado]);
  return (
    <>
      <p>{c.estado}:{c.correo ?? "-"}:{String(c.disponible)}</p>
      <button onClick={() => void c.salir()}>salir</button>
    </>
  );
}
const montar = (cliente: Cliente) => render(<ProveedorCuenta cliente={cliente}><Estado /></ProveedorCuenta>);

beforeEach(() => {
  vistos = [];
  history.replaceState(null, "", "/");
});

it("sin cliente es invitado y no disponible", () => {
  render(<ProveedorCuenta cliente={null}><Estado /></ProveedorCuenta>);
  expect(screen.getByText("invitado:-:false")).toBeInTheDocument();
});

it("sin proveedor es invitado no disponible", () => {
  render(<Estado />);
  expect(screen.getByText("invitado:-:false")).toBeInTheDocument();
});

it("sesión con código por correo es cuenta", () => {
  montar(clienteFalso(sesionCon(["otp"])).cliente);
  expect(screen.getByText("cuenta:a@b.mx:true")).toBeInTheDocument();
});

it("sesión de solo contraseña se trata como invitado", () => {
  montar(clienteFalso(sesionCon(["password"])).cliente);
  expect(screen.getByText("invitado:-:true")).toBeInTheDocument();
});

it("contraseña más app (aal2) es cuenta", () => {
  montar(clienteFalso(sesionCon(["password", "totp"], "aal2")).cliente);
  expect(screen.getByText("cuenta:a@b.mx:true")).toBeInTheDocument();
});

it("antes del primer evento es cargando", () => {
  montar(clienteFalso(null, false).cliente);
  expect(screen.getByText("cargando:-:true")).toBeInTheDocument();
});

it("un token ilegible o sin aal/amr es invitado", () => {
  const { evento, cliente } = clienteFalso({ access_token: "basura", user: { email: "a@b.mx" } });
  montar(cliente);
  expect(screen.getByText("invitado:-:true")).toBeInTheDocument();
  evento("SIGNED_IN", { access_token: token({ aal: "aal1" }), user: { email: "a@b.mx" } });
  expect(screen.getByText("invitado:-:true")).toBeInTheDocument();
  evento("SIGNED_IN", { user: { email: "a@b.mx" } });
  expect(screen.getByText("invitado:-:true")).toBeInTheDocument();
});

it("sin sesión es invitado", () => {
  montar(clienteFalso(null).cliente);
  expect(screen.getByText("invitado:-:true")).toBeInTheDocument();
});

it("verificada, salir y volver a entrar solo con contraseña del mismo usuario da invitado", () => {
  const { evento, cliente } = clienteFalso(sesionCon(["otp"]));
  montar(cliente);
  expect(screen.getByText("cuenta:a@b.mx:true")).toBeInTheDocument();
  evento("SIGNED_OUT", null);
  evento("SIGNED_IN", sesionCon(["password"]));
  expect(screen.getByText("invitado:-:true")).toBeInTheDocument();
});

it("renovar el token de la sesión verificada no pasa por cargando", () => {
  const { evento, cliente } = clienteFalso(sesionCon(["otp"]));
  montar(cliente);
  evento("TOKEN_REFRESHED", sesionCon(["otp"]));
  evento("SIGNED_IN", sesionCon(["otp"])); // al volver el foco a la pestaña
  expect(screen.getByText("cuenta:a@b.mx:true")).toBeInTheDocument();
  expect(vistos).toEqual(["cargando", "cuenta"]); // "cargando" solo antes del primer evento
});

it("entrada real (contraseña, salida, código): nunca es cuenta antes del código", () => {
  const { evento, cliente } = clienteFalso(null);
  montar(cliente);
  evento("SIGNED_IN", sesionCon(["password"]));
  evento("SIGNED_OUT", null);
  expect(vistos).toEqual(["cargando", "invitado"]);
  evento("SIGNED_IN", sesionCon(["otp"]));
  expect(vistos).toEqual(["cargando", "invitado", "cuenta"]);
});

it("salir cierra solo la sesión local", async () => {
  const { c, cliente } = clienteFalso(sesionCon(["otp"]));
  montar(cliente);
  await userEvent.click(screen.getByText("salir"));
  expect(c.auth.signOut).toHaveBeenCalledWith({ scope: "local" });
});

it("al desmontar cancela la suscripción", async () => {
  const { c, unsubscribe, cliente } = clienteFalso(sesionCon(["otp"]));
  const { unmount } = montar(cliente);
  expect(c.auth.onAuthStateChange).toHaveBeenCalledTimes(1);
  unmount();
  await waitFor(() => expect(unsubscribe).toHaveBeenCalledTimes(1));
});

// Regreso de un enlace de correo o de Google/GitHub: los tokens llegan en el hash de la URL.
const conTokens = (extra = "&refresh_token=RRR") => {
  const t = token({ exp: Math.floor(Date.now() / 1000) + 3600 });
  history.replaceState(null, "", `/auth/callback#access_token=${t}${extra}`);
  return t;
};

it("con tokens en la URL espera en cargando hasta abrir esa sesión, sin pasar por invitado, y los borra de la URL", async () => {
  const t = conTokens();
  const { c, evento, cliente } = clienteFalso(null); // INITIAL_SESSION sin sesión: aún no se abre la de la URL
  let responder!: (v: unknown) => void;
  c.auth.setSession.mockReturnValue(new Promise((r) => (responder = r)));
  montar(cliente);
  expect(c.auth.setSession).toHaveBeenCalledWith({ access_token: t, refresh_token: "RRR" });
  expect(location.hash).toBe("");
  expect(screen.getByText("cargando:-:true")).toBeInTheDocument();
  evento("SIGNED_IN", sesionCon(["otp"]));
  await act(async () => responder({ data: {}, error: null }));
  expect(screen.getByText("cuenta:a@b.mx:true")).toBeInTheDocument();
  expect(vistos).toEqual(["cargando", "cuenta"]);
});

it("mientras abre la sesión de la URL no muestra la cuenta de otra persona que ya estaba guardada", async () => {
  conTokens();
  const { c, evento, cliente } = clienteFalso(sesionCon(["otp"], "aal1", "otra@b.mx")); // sesión previa en este navegador
  let responder!: (v: unknown) => void;
  c.auth.setSession.mockReturnValue(new Promise((r) => (responder = r)));
  montar(cliente);
  expect(screen.getByText("cargando:-:true")).toBeInTheDocument();
  expect(screen.queryByText(/otra@b\.mx/)).toBeNull();
  evento("SIGNED_IN", sesionCon(["otp"]));
  await act(async () => responder({ data: {}, error: null }));
  expect(screen.getByText("cuenta:a@b.mx:true")).toBeInTheDocument();
  expect(vistos).toEqual(["cargando", "cuenta"]);
});

it("si la sesión de la URL no se puede abrir (Supabase responde error o no hay red), queda invitado", async () => {
  conTokens();
  const a = clienteFalso(null);
  a.c.auth.setSession.mockResolvedValue({ data: { session: null, user: null }, error: { code: "session_not_found" } });
  const { unmount } = montar(a.cliente);
  expect(await screen.findByText("invitado:-:true")).toBeInTheDocument();
  unmount();
  conTokens();
  const b = clienteFalso(null);
  b.c.auth.setSession.mockRejectedValue(new Error("sin red"));
  montar(b.cliente);
  expect(await screen.findByText("invitado:-:true")).toBeInTheDocument();
});

it("con access_token pero sin refresh_token no se queda cargando", async () => {
  conTokens("");
  const { c, cliente } = clienteFalso(null);
  montar(cliente);
  expect(await screen.findByText("invitado:-:true")).toBeInTheDocument();
  expect(c.auth.setSession).not.toHaveBeenCalled();
  expect(location.hash).toBe("");
});

it("con el doble efecto de desarrollo (StrictMode) abre la sesión de la URL una sola vez", async () => {
  conTokens();
  const { c, cliente } = clienteFalso(null);
  c.auth.setSession.mockResolvedValue({ data: {}, error: null });
  render(<StrictMode><ProveedorCuenta cliente={cliente}><Estado /></ProveedorCuenta></StrictMode>);
  await screen.findByText("invitado:-:true");
  expect(c.auth.setSession).toHaveBeenCalledTimes(1);
});
