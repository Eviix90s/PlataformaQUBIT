import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import Cabecera from "@/components/perfil/Cabecera";
import ResumenNivel from "@/components/progreso/ResumenNivel";
import { indiceModulos } from "@/lib/contenido/cargar";
import { ProveedorCuenta } from "@/lib/cuenta/contexto";
import { ProveedorProgreso } from "@/lib/progreso/contexto";
import type { Cliente } from "@/lib/supabase";
import { sesionCon } from "../cuenta/token";

// Cliente falso: avisa de inmediato la sesión dada.
const clienteFalso = (sesion: unknown) =>
  ({
    auth: {
      onAuthStateChange: (cb: (e: string, s: unknown) => void) => {
        cb("INITIAL_SESSION", sesion);
        return { data: { subscription: { unsubscribe: () => {} } } };
      },
    },
  }) as unknown as Cliente;

const montar = (hijo: ReactNode, sesion: unknown) =>
  render(
    <ProveedorCuenta cliente={clienteFalso(sesion)}>
      <ProveedorProgreso indice={indiceModulos()}>{hijo}</ProveedorProgreso>
    </ProveedorCuenta>,
  );
const CUENTA = sesionCon(["otp"], "aal1", "docente@b.mx");

describe("Nombre de respaldo con cuenta", () => {
  it("el resumen del Tablero usa lo de antes de la @; como invitado sigue 'Modo invitado'", () => {
    const { unmount } = montar(<ResumenNivel />, CUENTA);
    expect(screen.getByText("docente")).toBeInTheDocument();
    expect(screen.queryByText("Modo invitado")).toBeNull();
    unmount();
    montar(<ResumenNivel />, null);
    expect(screen.getByText("Modo invitado")).toBeInTheDocument();
  });

  it("la cabecera del perfil usa lo de antes de la @; como invitado sigue 'Invitado'", () => {
    const { unmount } = montar(<Cabecera />, CUENTA);
    expect(screen.getByRole("heading", { level: 1, name: "docente" })).toBeInTheDocument();
    unmount();
    montar(<Cabecera />, sesionCon(["password"], "aal1", "docente@b.mx"));
    expect(screen.getByRole("heading", { level: 1, name: "Invitado" })).toBeInTheDocument();
  });

  it("el nombre del perfil manda sobre el correo", () => {
    localStorage.setItem("cgia-perfil", JSON.stringify({ nombre: "Profe QUBIT" }));
    montar(<ResumenNivel />, CUENTA);
    expect(screen.getByText("Profe QUBIT")).toBeInTheDocument();
  });
});
