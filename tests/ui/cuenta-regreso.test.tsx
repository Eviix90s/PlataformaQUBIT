import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import NuevaContrasena from "@/components/cuenta/NuevaContrasena";
import Regreso from "@/components/cuenta/Regreso";
import { ProveedorCuenta } from "@/lib/cuenta/contexto";
import type { Cliente } from "@/lib/supabase";
import { sesionCon } from "../cuenta/token";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

const VENCIDO = "Este enlace ya venció o ya se usó.";
const INCOMPLETO = "No se completó el inicio de sesión. Inténtalo de nuevo.";
const TITULO = { level: 1, name: "Entrando a QUBIT" };
const OK = { ok: true as const };
const cambiar = vi.fn();

// Cliente falso: avisa la sesión dada (o nada, para quedarse "cargando").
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

const SESION = sesionCon(["oauth"]);

const conCuenta = (cliente: Cliente | null, hijo: (c: Cliente | null) => React.ReactNode) =>
  render(<ProveedorCuenta cliente={cliente}>{hijo(cliente)}</ProveedorCuenta>);

beforeEach(() => {
  replace.mockReset();
  cambiar.mockReset().mockResolvedValue(OK);
  history.replaceState(null, "", "/");
});
afterEach(() => vi.useRealTimers());

describe("Regreso (/auth/callback)", () => {
  it("con error_code=otp_expired avisa y ofrece volver", () => {
    history.replaceState(null, "", "/auth/callback#error=access_denied&error_code=otp_expired");
    conCuenta(clienteFalso(), (c) => <Regreso cliente={c} />);
    expect(screen.getByText(VENCIDO)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Volver a Entrar" })).toHaveAttribute("href", "/");
    expect(screen.queryByRole("heading", TITULO)).toBeNull();
    expect(replace).not.toHaveBeenCalled();
  });

  it("con otro error (cancelar Google o GitHub) dice que no se completó y ofrece volver", () => {
    history.replaceState(null, "", "/auth/callback?error=access_denied&error_description=cancelado");
    conCuenta(clienteFalso(), (c) => <Regreso cliente={c} />);
    expect(screen.getByText(INCOMPLETO)).toBeInTheDocument();
    expect(screen.queryByText(VENCIDO)).toBeNull();
    expect(screen.getByRole("link", { name: "Volver a Entrar" })).toHaveAttribute("href", "/");
    expect(screen.queryByRole("heading", TITULO)).toBeNull();
    expect(replace).not.toHaveBeenCalled();
  });

  it("con otro error, a los 10 s sigue diciendo que no se completó (no cambia a enlace vencido)", () => {
    vi.useFakeTimers();
    history.replaceState(null, "", "/auth/callback?error=access_denied");
    conCuenta(clienteFalso(), (c) => <Regreso cliente={c} />);
    act(() => void vi.advanceTimersByTime(10_000));
    expect(screen.getByText(INCOMPLETO)).toBeInTheDocument();
    expect(screen.queryByText(VENCIDO)).toBeNull();
  });

  it("con sesión verificada lleva a Mi aprendizaje", async () => {
    conCuenta(clienteFalso(SESION), (c) => <Regreso cliente={c} />);
    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith("/tablero"));
  });

  it("mientras llega la sesión dice 'Un momento…' y sin sesión a los 10 s muestra el enlace vencido", () => {
    vi.useFakeTimers();
    conCuenta(clienteFalso(null, false), (c) => <Regreso cliente={c} />);
    expect(screen.getByText("Un momento…")).toBeInTheDocument();
    expect(screen.getByRole("heading", TITULO)).toBeInTheDocument();
    act(() => void vi.advanceTimersByTime(9_000));
    expect(screen.queryByText(VENCIDO)).toBeNull();
    act(() => void vi.advanceTimersByTime(1_000));
    expect(screen.getByText(VENCIDO)).toBeInTheDocument();
    expect(screen.queryByRole("heading", TITULO)).toBeNull();
    expect(replace).not.toHaveBeenCalled();
  });

  it("sin variables de entorno muestra el enlace vencido y no truena", () => {
    conCuenta(null, (c) => <Regreso cliente={c} />);
    expect(screen.getByText(VENCIDO)).toBeInTheDocument();
  });
});

describe("NuevaContrasena (/auth/nueva-contrasena)", () => {
  const montar = (cliente: Cliente | null = clienteFalso(SESION)) =>
    conCuenta(cliente, (c) => <NuevaContrasena cliente={c} cambiar={cambiar} />);
  const escribir = async (a: string, b: string) => {
    await userEvent.type(await screen.findByLabelText("Nueva contraseña"), a);
    await userEvent.type(screen.getByLabelText("Repite la contraseña"), b);
  };
  const guardar = () => userEvent.click(screen.getByRole("button", { name: "Guardar contraseña" }));

  it("si no coinciden avisa y no llama a Supabase", async () => {
    montar();
    await escribir("secreto12", "secreto13");
    await guardar();
    expect(await screen.findByRole("alert")).toHaveTextContent("Las contraseñas no coinciden.");
    expect(cambiar).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Nueva contraseña")).toHaveFocus();
  });

  it("al guardar lleva a Mi aprendizaje", async () => {
    montar();
    await escribir("secreto12", "secreto12");
    await guardar();
    expect(cambiar).toHaveBeenCalledWith(expect.anything(), "secreto12");
    expect(replace).toHaveBeenCalledWith("/tablero");
  });

  it("anuncia el error de la acción, incluso si lanza, y deja reintentar", async () => {
    cambiar.mockResolvedValueOnce({ ok: false, mensaje: "La contraseña es muy corta." });
    montar();
    await escribir("corta", "corta");
    await guardar();
    expect(await screen.findByRole("alert")).toHaveTextContent("La contraseña es muy corta.");
    cambiar.mockRejectedValueOnce(new Error("fetch failed"));
    await guardar();
    expect(await screen.findByRole("alert")).toHaveTextContent("Algo salió mal. Inténtalo de nuevo.");
    expect(screen.getByRole("button", { name: "Guardar contraseña" })).toBeEnabled();
    expect(replace).not.toHaveBeenCalled();
  });

  it("doble clic envía una sola vez", async () => {
    let terminar!: (r: typeof OK) => void;
    cambiar.mockReturnValue(new Promise((r) => (terminar = r)));
    montar();
    await escribir("secreto12", "secreto12");
    await userEvent.dblClick(screen.getByRole("button", { name: "Guardar contraseña" }));
    expect(cambiar).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Un momento…" })).toBeDisabled();
    await act(async () => terminar(OK));
  });

  it("los campos tienen etiqueta y autocompletado de contraseña nueva", async () => {
    montar();
    for (const rotulo of ["Nueva contraseña", "Repite la contraseña"]) {
      expect(await screen.findByLabelText(rotulo)).toHaveAttribute("autocomplete", "new-password");
    }
  });

  it("mientras carga la sesión no decide; sin sesión muestra el enlace vencido", async () => {
    const { unmount } = montar(clienteFalso(null, false));
    expect(screen.getByText("Un momento…")).toBeInTheDocument();
    expect(screen.queryByText(VENCIDO)).toBeNull();
    unmount();
    montar(clienteFalso(null));
    expect(screen.getByText(VENCIDO)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Volver a Entrar" })).toHaveAttribute("href", "/");
  });

  it("sin variables de entorno muestra el enlace vencido y no truena", () => {
    montar(null);
    expect(screen.getByText(VENCIDO)).toBeInTheDocument();
  });
});
