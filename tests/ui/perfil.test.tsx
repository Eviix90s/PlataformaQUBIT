import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it } from "vitest";
import PaginaAjustes from "@/app/(app)/ajustes/page";
import Perfil from "@/app/(app)/perfil/page";
import { indiceModulos } from "@/lib/contenido/cargar";
import { ProveedorProgreso } from "@/lib/progreso/contexto";
import { ESTADO_VACIO } from "@/lib/progreso/tipos";
import { entorno, progresoGuardado } from "./entorno";

const envoltorio = ({ children }: { children: ReactNode }) => (
  <ProveedorProgreso indice={indiceModulos()}>{children}</ProveedorProgreso>
);
const guardado = () => JSON.parse(localStorage["cgia-progreso"]);
const config = () => JSON.parse(localStorage["cgia-config"]);

// La flama de la racha consulta el movimiento reducido del sistema (matchMedia).
beforeEach(() => entorno());

describe("Ajustes — reiniciar progreso", () => {
  it("pide confirmación y deja ESTADO_VACIO", async () => {
    progresoGuardado({ "ia-generativa/m0/m0l1": "2026-11-29" }, ["primera-leccion"]);
    render(<PaginaAjustes />, { wrapper: envoltorio });
    await userEvent.click(screen.getByRole("button", { name: "Reiniciar progreso" }));
    expect(guardado().lecciones).toEqual({ "ia-generativa/m0/m0l1": "2026-11-29" }); // el primer clic no borra
    expect(screen.getByRole("button", { name: "Cancelar" })).toHaveFocus();
    await userEvent.click(screen.getByRole("button", { name: "Sí, borrar mi avance" }));
    expect(guardado()).toEqual(ESTADO_VACIO);
    expect(screen.getByRole("status")).toHaveTextContent("Tu progreso se reinició");
  });

  it("cancelar no borra nada", async () => {
    progresoGuardado({ "ia-generativa/m0/m0l1": "2026-11-29" });
    render(<PaginaAjustes />, { wrapper: envoltorio });
    await userEvent.click(screen.getByRole("button", { name: "Reiniciar progreso" }));
    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(guardado().lecciones).toEqual({ "ia-generativa/m0/m0l1": "2026-11-29" });
    expect(screen.queryByRole("button", { name: "Sí, borrar mi avance" })).toBeNull();
  });
});

describe("Ajustes — preferencias", () => {
  it("tamaño de texto aplica data-texto en <html> y se guarda", async () => {
    render(<PaginaAjustes />, { wrapper: envoltorio });
    await userEvent.click(screen.getByRole("radio", { name: "Muy grande" }));
    expect(document.documentElement.dataset.texto).toBe("muy-grande");
    expect(config().texto).toBe("muy-grande");
    expect(screen.getByRole("radio", { name: "Muy grande" })).toBeChecked();
  });

  it("tema oscuro desde Ajustes", async () => {
    render(<PaginaAjustes />, { wrapper: envoltorio });
    await userEvent.click(screen.getByRole("radio", { name: "Oscuro" }));
    expect(document.documentElement.classList.contains("light")).toBe(false);
    expect(config().tema).toBe("oscuro");
  });

  it("animaciones se apagan y se guardan", async () => {
    render(<PaginaAjustes />, { wrapper: envoltorio });
    const interruptor = screen.getByRole("switch", { name: /animaciones/i });
    expect(interruptor).toBeChecked();
    await userEvent.click(interruptor);
    expect(interruptor).not.toBeChecked();
    expect(config().animaciones).toBe(false);
  });

  it("con animaciones apagadas el interruptor cambia sin transición", async () => {
    render(<PaginaAjustes />, { wrapper: envoltorio });
    const interruptor = screen.getByRole("switch", { name: /animaciones/i });
    expect(interruptor.className).toContain("transition");
    await userEvent.click(interruptor);
    expect(interruptor.className).not.toContain("transition");
  });
});

describe("Perfil — insignias", () => {
  it("muestra las ganadas con nombre en español y las genéricas bloqueadas", () => {
    progresoGuardado({}, ["curso-ia-generativa", "primera-leccion"]);
    render(<Perfil />, { wrapper: envoltorio });
    const lista = screen.getByRole("list", { name: "Insignias" });
    expect(within(lista).getByText("Primera lección").closest("li")).not.toHaveTextContent("Bloqueada");
    expect(within(lista).getByText("Curso completo: IA Generativa")).toBeInTheDocument();
    expect(within(lista).getByText("Primer módulo").closest("li")).toHaveTextContent("Bloqueada");
    expect(within(lista).getByText("Racha de 3 días").closest("li")).toHaveTextContent("Bloqueada");
  });
});

describe("Ajustes — pestañas", () => {
  it("Apariencia va primero; Notificaciones y Cuenta dicen Próximamente; Perfil ya no trae la configuración", async () => {
    const { unmount } = render(<PaginaAjustes />, { wrapper: envoltorio });
    expect(screen.getByRole("tab", { name: "Apariencia" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("radio", { name: "Claro" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("tab", { name: "Notificaciones" }));
    expect(screen.getByRole("tabpanel", { name: "Notificaciones" })).toHaveTextContent(/Próximamente.*correo diario o semanal/);
    expect(screen.queryByRole("radio", { name: "Claro" })).toBeNull();
    await userEvent.click(screen.getByRole("tab", { name: "Cuenta" }));
    expect(screen.getByRole("tabpanel", { name: "Cuenta" })).toHaveTextContent("nombre de usuario");
    unmount();
    render(<Perfil />, { wrapper: envoltorio });
    expect(screen.queryByRole("radio", { name: "Claro" })).toBeNull();
    expect(screen.getByRole("heading", { level: 1, name: "Invitado" })).toBeInTheDocument();
  });
});
