import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import PanelEntrar from "@/components/cuenta/PanelEntrar";
import { ProveedorCuenta } from "@/lib/cuenta/contexto";
import type { Cliente } from "@/lib/supabase";
import { sesionCon } from "../cuenta/token";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

const OK = { ok: true as const };
const acciones = {
  crearCuenta: vi.fn(),
  pedirCodigo: vi.fn(),
  reenviarCodigo: vi.fn(),
  verificarCodigo: vi.fn(),
  entrarCon: vi.fn(),
  pedirRecuperacion: vi.fn(),
};

// Cliente falso: sin sesión (la baja de la suscripción es un no-op).
function clienteFalso(sesion: unknown = null, avisa = true) {
  return {
    auth: {
      onAuthStateChange: vi.fn((cb: (e: string, s: unknown) => void) => {
        if (avisa) cb("INITIAL_SESSION", sesion);
        return { data: { subscription: { unsubscribe: vi.fn() } } };
      }),
      signOut: vi.fn().mockResolvedValue({ error: null }),
    },
  } as unknown as Cliente;
}

function montar(cliente: Cliente | null = clienteFalso()) {
  return render(
    <ProveedorCuenta cliente={cliente}>
      <PanelEntrar acciones={acciones} cliente={cliente} />
    </ProveedorCuenta>,
  );
}

const escribir = (rotulo: string, texto: string) => userEvent.type(screen.getByLabelText(rotulo), texto);
const pulsar = (nombre: string | RegExp) => userEvent.click(screen.getByRole("button", { name: nombre }));

async function entrar() {
  await escribir("Correo", "a@b.mx");
  await escribir("Contraseña", "secreto12");
  await pulsar("Entrar");
}

beforeEach(() => {
  Object.values(acciones).forEach((f) => f.mockReset().mockResolvedValue(OK));
  replace.mockReset();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  delete (window as { turnstile?: unknown }).turnstile;
});

describe("PanelEntrar", () => {
  it("el captcha se pinta solo como invitado y, si falta resolverlo, lo pide y lleva a él", async () => {
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "clave-publica");
    const desplazar = vi.fn();
    Element.prototype.scrollIntoView = desplazar; // jsdom no lo implementa
    let darToken: (t: string) => void = () => {};
    const pintar = vi.fn((_el: HTMLElement, o: { callback: (t: string) => void }) => ((darToken = o.callback), "id-1"));
    Object.assign(window, { turnstile: { render: pintar, reset: vi.fn(), remove: vi.fn() } });
    const { unmount } = montar(clienteFalso(null, false)); // cargando
    await act(async () => {});
    expect(pintar).not.toHaveBeenCalled();
    unmount();

    acciones.pedirCodigo.mockImplementation(async (_c: unknown, _e: string, _p: string, captcha: () => Promise<unknown>) => (await captcha(), OK));
    montar();
    await vi.waitFor(() => expect(pintar).toHaveBeenCalledTimes(1));
    await entrar();
    expect(await screen.findByRole("status")).toHaveTextContent("Completa la verificación de abajo.");
    expect(desplazar).toHaveBeenCalledWith({ block: "nearest" });
    act(() => darToken("t1"));
    expect(await screen.findByRole("status")).toHaveTextContent("Te enviamos un código");
    expect(screen.queryByText("Completa la verificación de abajo.")).toBeNull();
  });

  it("sin cuentas disponibles solo ofrece invitado", () => {
    montar(null);
    expect(screen.getByRole("link", { name: "Continuar como invitado" })).toHaveAttribute("href", "/tablero");
    expect(screen.getByText("Tu avance se guarda en este navegador.")).toBeInTheDocument();
    expect(screen.queryByLabelText("Correo")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("mientras carga la sesión no muestra los formularios ni 'Ya iniciaste sesión', y el invitado sigue activo", () => {
    montar(clienteFalso(null, false));
    expect(screen.getByRole("link", { name: "Continuar como invitado" })).toHaveAttribute("href", "/tablero");
    expect(screen.queryByLabelText("Correo")).toBeNull();
    expect(screen.queryByText(/Ya iniciaste sesión/)).toBeNull();
    expect(replace).not.toHaveBeenCalled();
  });

  it("con sesión iniciada ofrece ir a Mi aprendizaje", async () => {
    montar(clienteFalso(sesionCon(["otp"])));
    expect(await screen.findByText("Ya iniciaste sesión como a@b.mx.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ir a Mi aprendizaje" })).toHaveAttribute("href", "/tablero");
  });

  it("entrar: contraseña correcta lleva al código, y el código correcto a Mi aprendizaje", async () => {
    montar();
    await entrar();
    expect(acciones.pedirCodigo).toHaveBeenCalledWith(expect.anything(), "a@b.mx", "secreto12", expect.any(Function));
    expect(await screen.findByRole("status")).toHaveTextContent("Te enviamos un código de 6 dígitos a a@b.mx.");
    const codigo = screen.getByLabelText("Código");
    expect(codigo).toHaveFocus();
    expect(codigo).toHaveAttribute("autocomplete", "one-time-code");
    expect(codigo).toHaveAttribute("inputmode", "numeric");
    await userEvent.type(codigo, "123456");
    await pulsar("Verificar");
    expect(acciones.verificarCodigo).toHaveBeenCalledWith(expect.anything(), "a@b.mx", "123456");
    expect(replace).toHaveBeenCalledWith("/tablero");
  });

  it("entrar: un error se anuncia, no cambia de vista y el foco vuelve al primer campo", async () => {
    acciones.pedirCodigo.mockResolvedValue({ ok: false, mensaje: "Correo o contraseña incorrectos." });
    montar();
    await entrar();
    expect(await screen.findByRole("alert")).toHaveTextContent("Correo o contraseña incorrectos.");
    expect(screen.queryByLabelText("Código")).toBeNull();
    expect(screen.getByLabelText("Correo")).toHaveFocus();
  });

  it("si una acción lanza (sin red), avisa con un mensaje genérico", async () => {
    acciones.pedirCodigo.mockRejectedValue(new Error("fetch failed"));
    montar();
    await entrar();
    expect(await screen.findByRole("alert")).toHaveTextContent("Algo salió mal. Inténtalo de nuevo.");
    expect(screen.getByRole("button", { name: "Entrar" })).toBeEnabled();
  });

  it("código incorrecto: se anuncia, el campo conserva lo escrito y se puede reenviar tras 60 s", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    acciones.verificarCodigo.mockResolvedValue({ ok: false, mensaje: "El código no es correcto o ya venció. Pide uno nuevo." });
    montar();
    await entrar();
    await escribir("Código", "000000");
    await pulsar("Verificar");
    expect(await screen.findByRole("alert")).toHaveTextContent("ya venció");
    expect(screen.getByLabelText("Código")).toHaveValue("000000");
    expect(screen.getByRole("button", { name: /Enviar otro código/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: /Enviar otro código/ })).toHaveTextContent(/\d+ s/);
    act(() => void vi.advanceTimersByTime(60_000));
    const reenviar = screen.getByRole("button", { name: "Enviar otro código" });
    expect(reenviar).toBeEnabled();
    await pulsar("Enviar otro código");
    expect(acciones.reenviarCodigo).toHaveBeenCalledWith(expect.anything(), "a@b.mx", expect.any(Function));
    expect(screen.getByRole("button", { name: /Enviar otro código/ })).toBeDisabled();
  });

  it("código con menos de 6 dígitos no se envía", async () => {
    montar();
    await entrar();
    await escribir("Código", "123");
    await pulsar("Verificar");
    expect(acciones.verificarCodigo).not.toHaveBeenCalled();
    expect(await screen.findByRole("alert")).toHaveTextContent("6 dígitos");
  });

  it("'Usar otro correo' regresa a entrar con la contraseña vacía y el foco en el correo", async () => {
    montar();
    expect(screen.getByLabelText("Correo")).not.toHaveFocus(); // al abrir la página no se mueve el foco
    await entrar();
    await pulsar("Usar otro correo");
    expect(screen.getByRole("button", { name: "Entrar" })).toBeInTheDocument();
    expect(screen.getByLabelText("Contraseña")).toHaveValue("");
    expect(screen.getByLabelText("Correo")).toHaveFocus();
  });

  it("tras crear la cuenta la contraseña no se queda en memoria", async () => {
    montar();
    await pulsar("Crear cuenta");
    await escribir("Correo", "a@b.mx");
    await escribir("Contraseña", "secreto12");
    await userEvent.click(screen.getByRole("checkbox", { name: /Acepto el aviso de privacidad/ }));
    await pulsar("Crear cuenta");
    await pulsar("Volver a entrar");
    expect(screen.getByLabelText("Contraseña")).toHaveValue("");
  });

  it("crear cuenta: sin aceptar el aviso de privacidad no envía", async () => {
    montar();
    await pulsar("Crear cuenta");
    await escribir("Correo", "a@b.mx");
    await escribir("Contraseña", "secreto12");
    await pulsar("Crear cuenta");
    expect(acciones.crearCuenta).not.toHaveBeenCalled();
    expect(await screen.findByRole("alert")).toHaveTextContent("aviso de privacidad");
    expect(screen.getByRole("checkbox", { name: /Acepto el aviso de privacidad/ })).toHaveFocus();
  });

  it("crear cuenta: aceptado, muestra y anuncia la pantalla de revisar correo con el foco en el aviso", async () => {
    montar();
    await pulsar("Crear cuenta");
    expect(screen.getByLabelText("Correo")).toHaveFocus();
    const privacidad = screen.getByRole("link", { name: "aviso de privacidad (abre en otra pestaña)" });
    expect(privacidad).toHaveAttribute("href", "/privacidad");
    expect(privacidad).toHaveAttribute("target", "_blank");
    expect(privacidad).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByText("Mínimo 8 caracteres")).toBeInTheDocument();
    await escribir("Correo", "a@b.mx");
    await escribir("Contraseña", "secreto12");
    await userEvent.click(screen.getByRole("checkbox", { name: /Acepto el aviso de privacidad/ }));
    await pulsar("Crear cuenta");
    expect(acciones.crearCuenta).toHaveBeenCalledWith(expect.anything(), "a@b.mx", "secreto12", expect.any(Function));
    const aviso = await screen.findByRole("status");
    expect(aviso).toHaveTextContent("Revisa tu correo: te enviamos un enlace para confirmar tu cuenta. Si ya tenías cuenta, entra o recupera tu contraseña.");
    expect(aviso).toHaveFocus();
  });

  it("recuperar: siempre muestra el mismo mensaje, anunciado y con el foco; al volver, el foco va al correo", async () => {
    montar();
    await pulsar("¿Olvidaste tu contraseña?");
    expect(screen.getByLabelText("Correo")).toHaveFocus();
    await escribir("Correo", "a@b.mx");
    await pulsar("Enviar enlace");
    expect(acciones.pedirRecuperacion).toHaveBeenCalledWith(expect.anything(), "a@b.mx", expect.any(Function));
    const aviso = await screen.findByRole("status");
    expect(aviso).toHaveTextContent("Si ese correo tiene cuenta, te llegará un enlace para crear una contraseña nueva.");
    expect(aviso).toHaveFocus();
    await pulsar("Volver a entrar");
    expect(screen.getByLabelText("Correo")).toHaveFocus();
  });

  it("Google y GitHub llaman a entrarCon con su proveedor", async () => {
    montar();
    await pulsar("Continuar con GitHub");
    expect(acciones.entrarCon).toHaveBeenCalledWith(expect.anything(), "github");
    await pulsar("Continuar con Google");
    expect(acciones.entrarCon).toHaveBeenLastCalledWith(expect.anything(), "google");
  });

  it("doble clic en Entrar envía una sola vez", async () => {
    let terminar!: (r: typeof OK) => void;
    acciones.pedirCodigo.mockReturnValue(new Promise((r) => (terminar = r)));
    montar();
    await escribir("Correo", "a@b.mx");
    await escribir("Contraseña", "secreto12");
    await userEvent.dblClick(screen.getByRole("button", { name: "Entrar" }));
    expect(acciones.pedirCodigo).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Un momento…" })).toBeDisabled();
    await act(async () => terminar(OK));
  });

  it("cada campo tiene etiqueta y autocompletado correctos; invitado sigue disponible", async () => {
    montar();
    expect(screen.getByLabelText("Correo")).toHaveAttribute("autocomplete", "email");
    expect(screen.getByLabelText("Contraseña")).toHaveAttribute("autocomplete", "current-password");
    expect(screen.getByRole("link", { name: "Continuar como invitado" })).toBeInTheDocument();
    await pulsar("Crear cuenta");
    expect(screen.getByLabelText("Contraseña")).toHaveAttribute("autocomplete", "new-password");
    for (const campo of screen.getAllByRole("textbox").concat(screen.getAllByLabelText("Contraseña"))) {
      expect(campo).toHaveAccessibleName();
    }
  });
});

it("la contraseña se puede ver y volver a ocultar con el botón del ojo", async () => {
  montar();
  const campo = screen.getByLabelText("Contraseña");
  await userEvent.type(campo, "secreto12");
  expect(campo).toHaveAttribute("type", "password");
  const ojo = screen.getByRole("button", { name: "Mostrar contraseña" });
  expect(ojo).toHaveAttribute("aria-pressed", "false");
  await userEvent.click(ojo);
  expect(campo).toHaveAttribute("type", "text");
  expect(campo).toHaveValue("secreto12");
  await userEvent.click(screen.getByRole("button", { name: "Ocultar contraseña" }));
  expect(campo).toHaveAttribute("type", "password");
  // El correo no lleva ojo.
  expect(screen.getAllByRole("button", { name: /contraseña/i }).filter((b) => b.hasAttribute("aria-pressed"))).toHaveLength(1);
});
