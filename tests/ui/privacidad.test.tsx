import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Privacidad from "@/app/(publico)/privacidad/page";

describe("Aviso de privacidad (/privacidad)", () => {
  it("el aviso tiene sus ocho secciones y el contacto", () => {
    render(<Privacidad />);
    for (const h of ["Quién es responsable", "Qué datos guardamos", "Para qué los usamos", "Dónde se guardan", "Con quién se comparten", "Tus derechos", "Cambios a este aviso", "Contacto"])
      expect(screen.getByRole("heading", { level: 2, name: h })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "soporte@qubitlabtec.com" })).toHaveAttribute("href", "mailto:soporte@qubitlabtec.com");
    expect(screen.getByText(/Equipo QUBIT/)).toBeInTheDocument();
  });

  it("tiene un solo h1 y un enlace para volver a Entrar", () => {
    render(<Privacidad />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Volver a Entrar" })).toHaveAttribute("href", "/");
  });

  it("explica en palabras llanas cómo se guarda la contraseña", () => {
    render(<Privacidad />);
    expect(screen.getByText(/se guarda protegida de forma que nadie, ni el equipo, puede leerla/)).toBeInTheDocument();
    expect(screen.queryByText(/cifrada/)).toBeNull();
  });

  it("dice que por ahora el avance se queda en el navegador", () => {
    render(<Privacidad />);
    expect(screen.getByText(/por ahora, tu avance en los cursos se queda en tu navegador/i)).toBeInTheDocument();
  });
});
