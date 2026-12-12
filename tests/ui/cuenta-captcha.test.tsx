import { act, render, screen, waitFor } from "@testing-library/react";
import { useEffect } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useCaptcha } from "@/components/cuenta/captcha";
import type { Captcha } from "@/lib/cuenta/acciones";

let obtener: Captcha;
function Prueba({ activo = true, mostrar = true }: { activo?: boolean; mostrar?: boolean }) {
  const c = useCaptcha(activo);
  useEffect(() => {
    obtener = c.obtener;
  });
  return (
    <>
      {c.esperando && <p>esperando</p>}
      {mostrar && c.widget}
    </>
  );
}

type Opciones = { sitekey: string; callback: (t: string) => void; "refresh-expired": string; language: string };
const turnstile = (window as unknown as { turnstile?: unknown });
// Pide un token dentro de act (cambia `esperando`). Va envuelto: un async que devuelve la promesa esperaría al token.
const pedir = async () => {
  let p!: Promise<string | undefined>;
  await act(async () => void (p = obtener()));
  return { p };
};

// jsdom no implementa scrollIntoView.
const desplazar = vi.fn();
beforeEach(() => {
  desplazar.mockReset();
  Element.prototype.scrollIntoView = desplazar;
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  delete turnstile.turnstile;
  document.querySelectorAll("script[src*='turnstile']").forEach((s) => s.remove());
});

it("sin clave no hay widget ni script y obtener da undefined", async () => {
  vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "");
  const { container } = render(<Prueba />);
  expect(container.firstChild).toBeNull();
  expect(document.querySelector("script[src*='turnstile']")).toBeNull();
  await expect(obtener()).resolves.toBeUndefined();
});

it("inactivo (con clave) no carga el script ni pinta el widget y obtener da undefined", async () => {
  vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "clave-publica");
  const { container } = render(<Prueba activo={false} />);
  expect(container.firstChild).toBeNull();
  expect(document.querySelector("script[src*='turnstile']")).toBeNull();
  await expect(obtener()).resolves.toBeUndefined();
});

it("con clave, cada obtener da un token distinto y reinicia el widget", async () => {
  vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "clave-publica");
  let opciones: Opciones | undefined;
  let n = 1;
  const reset = vi.fn(() => opciones?.callback(`t${++n}`));
  turnstile.turnstile = {
    render: vi.fn((_el: HTMLElement, o: Opciones) => {
      opciones = o;
      o.callback("t1");
      return "id-1";
    }),
    reset,
    remove: vi.fn(),
  };
  render(<Prueba />);
  await expect(obtener()).resolves.toBe("t1");
  await expect(obtener()).resolves.toBe("t2");
  expect(reset).toHaveBeenCalledTimes(2);
  expect(reset).toHaveBeenCalledWith("id-1");
  expect(opciones).toMatchObject({ sitekey: "clave-publica", "refresh-expired": "auto", language: "es" });
});

it("obtener espera al token si todavía no llega: avisa con esperando y lleva el widget a la vista", async () => {
  vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "clave-publica");
  let callback: (t: string) => void = () => {};
  turnstile.turnstile = {
    render: vi.fn((_el: HTMLElement, o: Opciones) => ((callback = o.callback), "id-1")),
    reset: vi.fn(),
    remove: vi.fn(),
  };
  render(<Prueba />);
  await waitFor(() => expect((turnstile.turnstile as { render: unknown }).render).toHaveBeenCalled());
  expect(screen.queryByText("esperando")).toBeNull();
  const { p } = await pedir();
  expect(screen.getByText("esperando")).toBeInTheDocument();
  expect(desplazar).toHaveBeenCalledWith({ block: "nearest" });
  act(() => callback("tarde"));
  await expect(p).resolves.toBe("tarde");
  expect(screen.queryByText("esperando")).toBeNull();
});

it("si el script carga antes que exista el contenedor, el widget se pinta al aparecer y sí da token", async () => {
  vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "clave-publica");
  const pintar = vi.fn((_el: HTMLElement, o: Opciones) => (o.callback("t1"), "id-1"));
  turnstile.turnstile = { render: pintar, reset: vi.fn(), remove: vi.fn() };
  const { rerender } = render(<Prueba mostrar={false} />);
  await act(async () => {}); // el script ya está: su promesa se resuelve sin contenedor
  rerender(<Prueba />);
  await waitFor(() => expect(pintar).toHaveBeenCalled());
  expect(pintar.mock.calls[0][0]).toBeInstanceOf(HTMLDivElement);
  await expect(obtener()).resolves.toBe("t1");
});

it("sin token en 30 s, obtener da undefined y deja de esperar", async () => {
  vi.useFakeTimers();
  vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "clave-publica");
  turnstile.turnstile = { render: vi.fn(() => "id-1"), reset: vi.fn(), remove: vi.fn() };
  render(<Prueba />);
  const { p } = await pedir();
  let resuelto = false;
  void p.then(() => (resuelto = true));
  await act(async () => void vi.advanceTimersByTime(29_999));
  expect(resuelto).toBe(false);
  expect(screen.getByText("esperando")).toBeInTheDocument();
  await act(async () => void vi.advanceTimersByTime(1));
  await expect(p).resolves.toBeUndefined();
  expect(screen.queryByText("esperando")).toBeNull();
});

it("al desmontar con alguien esperando, obtener da undefined sin esperar los 30 s", async () => {
  vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "clave-publica");
  const pintar = vi.fn(() => "id-1");
  turnstile.turnstile = { render: pintar, reset: vi.fn(), remove: vi.fn() };
  const { unmount } = render(<Prueba />);
  await waitFor(() => expect(pintar).toHaveBeenCalled());
  const { p } = await pedir();
  unmount();
  const colgado = new Promise((r) => setTimeout(() => r("colgado"), 50));
  await expect(Promise.race([p, colgado])).resolves.toBeUndefined();
});

it("si el script falla, obtener da undefined en vez de colgarse", async () => {
  vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "clave-publica");
  render(<Prueba />);
  const script = document.querySelector("script[src*='turnstile']");
  expect(script).not.toBeNull();
  const { p } = await pedir();
  await act(async () => void script!.dispatchEvent(new Event("error")));
  await expect(p).resolves.toBeUndefined();
  await expect(obtener()).resolves.toBeUndefined();
});

it("si el widget avisa error-callback, obtener da undefined en vez de colgarse", async () => {
  vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "clave-publica");
  let alError: () => void = () => {};
  turnstile.turnstile = {
    render: vi.fn((_el: HTMLElement, o: Opciones & { "error-callback": () => void }) => ((alError = o["error-callback"]), "id-1")),
    reset: vi.fn(),
    remove: vi.fn(),
  };
  render(<Prueba />);
  await waitFor(() => expect((turnstile.turnstile as { render: unknown }).render).toHaveBeenCalled());
  const { p } = await pedir();
  act(() => alError());
  await expect(p).resolves.toBeUndefined();
  await expect(obtener()).resolves.toBeUndefined();
});

it("si render lanza, obtener da undefined en vez de colgarse", async () => {
  vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "mala");
  turnstile.turnstile = {
    render: vi.fn(() => {
      throw new Error("sitekey inválida");
    }),
    reset: vi.fn(),
    remove: vi.fn(),
  };
  render(<Prueba />);
  const { p } = await pedir();
  await expect(p).resolves.toBeUndefined();
  await expect(obtener()).resolves.toBeUndefined();
});
