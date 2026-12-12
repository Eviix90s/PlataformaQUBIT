import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import MenuPerfil from "@/components/ui/MenuPerfil";
import { ProveedorCuenta } from "@/lib/cuenta/contexto";
import type { Cliente } from "@/lib/supabase";
import { sesionCon } from "../cuenta/token";

const push = vi.fn();
const router = { push };
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const signOut = vi.fn();

// Cliente falso: avisa de inmediato la sesión dada (o ninguna) y, con sesión, de nivel completo.
function clienteFalso(sesion: unknown = null, avisa = true) {
  return {
    auth: {
      onAuthStateChange: vi.fn((cb: (e: string, s: unknown) => void) => {
        if (avisa) cb("INITIAL_SESSION", sesion);
        return { data: { subscription: { unsubscribe: vi.fn() } } };
      }),
      signOut,
    },
  } as unknown as Cliente;
}

async function abrir(cliente: Cliente | null) {
  render(
    <ProveedorCuenta cliente={cliente}>
      <MenuPerfil />
    </ProveedorCuenta>,
  );
  await userEvent.click(screen.getByRole("button", { name: "Perfil" }));
}

beforeEach(() => {
  push.mockReset();
  signOut.mockReset().mockResolvedValue({ error: null });
});

describe("MenuPerfil con cuentas", () => {
  it("con cuenta muestra el correo y Cerrar sesión llama a salir y vuelve a Entrar", async () => {
    await abrir(clienteFalso(sesionCon(["otp"])));
    expect(await screen.findByText("a@b.mx")).toBeInTheDocument();
    expect(screen.queryByText("Tu avance se guarda en este navegador")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Cerrar sesión" }));
    expect(signOut).toHaveBeenCalled();
    expect(push).toHaveBeenCalledWith("/");
    expect(screen.queryByRole("button", { name: "Cerrar sesión" })).toBeNull();
  });

  it("si cerrar sesión falla (sin red), igual vuelve a Entrar", async () => {
    signOut.mockRejectedValue(new Error("fetch failed"));
    await abrir(clienteFalso(sesionCon(["otp"])));
    await userEvent.click(await screen.findByRole("button", { name: "Cerrar sesión" }));
    expect(push).toHaveBeenCalledWith("/");
  });

  it("invitado con cuentas disponibles ve Crear cuenta o entrar, con el ícono de entrar", async () => {
    await abrir(clienteFalso());
    const enlace = screen.getByRole("link", { name: "Crear cuenta o entrar" });
    expect(enlace).toHaveAttribute("href", "/");
    expect(enlace.querySelector("svg")).toHaveClass("lucide-log-in");
    expect(screen.getByText("Modo invitado")).toBeInTheDocument();
    expect(screen.getByText("Tu avance se guarda en este navegador")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Salir" })).toBeNull();
  });

  it("con cuenta y sin nombre en el perfil, el nombre es lo de antes de la @", async () => {
    await abrir(clienteFalso(sesionCon(["otp"], "aal1", "docente@b.mx")));
    expect(await screen.findByText("docente")).toBeInTheDocument();
    expect(screen.queryByText("Modo invitado")).toBeNull();
  });

  it("mientras carga la sesión no muestra ni Crear cuenta ni Salir", async () => {
    await abrir(clienteFalso(null, false));
    expect(screen.getByRole("link", { name: "Editar perfil" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Crear cuenta o entrar" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Salir" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Cerrar sesión" })).toBeNull();
  });

  it("sin cuentas disponibles se queda Salir", async () => {
    await abrir(null);
    expect(screen.getByRole("link", { name: "Salir" })).toHaveAttribute("href", "/");
  });
});
