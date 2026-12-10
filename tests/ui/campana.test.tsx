import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Campana from "@/components/ui/Campana";
import { indiceModulos } from "@/lib/contenido/cargar";
import type { Aviso } from "@/lib/notificaciones";
import { ProveedorProgreso } from "@/lib/progreso/contexto";
import { progresoGuardado } from "./entorno";

const envoltorio = ({ children }: { children: ReactNode }) => <ProveedorProgreso indice={indiceModulos()}>{children}</ProveedorProgreso>;
const avisos: Aviso[] = [
  { id: "destacado-a", tipo: "plataforma", titulo: "Curso nuevo disponible", detalle: "Ya puedes empezarlo.", href: "/cursos/ia-generativa" },
  { id: "evento-https://e.com/x", tipo: "evento", titulo: "DevFest Tepic", detalle: "18 de diciembre de 2026 · Tepic", href: "https://e.com/x" },
];
const conAvisos = () => vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, json: async () => avisos })));
const marcas = () => JSON.parse(localStorage["cgia-avisos"]);
const abrir = async (nombre: string | RegExp) => userEvent.click(await screen.findByRole("button", { name: nombre }));
const filas = () => screen.getAllByRole("listitem");

describe("Campana", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("lista los avisos con su etiqueta; abrirla no los marca leídos; Escape la cierra", async () => {
    conAvisos();
    render(<Campana />, { wrapper: envoltorio });
    await abrir("Notificaciones, 2 sin leer");
    expect(fetch).toHaveBeenCalledWith("/api/notificaciones");
    expect(filas()).toHaveLength(2);
    expect(filas()[0]).toHaveTextContent("Plataforma · sin leer");
    expect(within(filas()[0]).getByRole("link")).toHaveAttribute("href", "/cursos/ia-generativa");
    const externo = within(filas()[1]).getByRole("link", { name: /DevFest Tepic/ });
    expect(externo).toHaveAttribute("target", "_blank");
    expect(externo.getAttribute("rel")).toContain("noopener");
    expect(screen.getByRole("button", { name: "Notificaciones, 2 sin leer" })).toHaveAttribute("aria-expanded", "true");
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("listitem")).toBeNull();
  });

  it("marcar como leída baja el contador y se recuerda al recargar; marcar todo lo deja en cero", async () => {
    conAvisos();
    const { unmount } = render(<Campana />, { wrapper: envoltorio });
    await abrir("Notificaciones, 2 sin leer");
    await userEvent.click(screen.getByRole("button", { name: "Marcar como leída: Curso nuevo disponible" }));
    expect(filas()[0]).toHaveTextContent("Plataforma · leída");
    expect(screen.queryByRole("button", { name: "Marcar como leída: Curso nuevo disponible" })).toBeNull();
    expect(marcas().leidos).toEqual(["destacado-a"]);
    unmount();
    render(<Campana />, { wrapper: envoltorio });
    await abrir("Notificaciones, 1 sin leer");
    await userEvent.click(screen.getByRole("button", { name: "Marcar todo como leído" }));
    expect(screen.getByRole("button", { name: "Notificaciones" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Marcar todo como leído" })).toBeNull();
    expect(filas()).toHaveLength(2);
  });

  it("fijar sube el aviso y se puede quitar; borrar lo quita para siempre; el panel sigue abierto y cierra con Escape", async () => {
    conAvisos();
    const { unmount } = render(<Campana />, { wrapper: envoltorio });
    await abrir("Notificaciones, 2 sin leer");
    await userEvent.click(screen.getByRole("button", { name: "Fijar arriba: DevFest Tepic" }));
    expect(filas()[0]).toHaveTextContent("DevFest Tepic");
    expect(filas()[0]).toHaveTextContent("fijada");
    const quitar = screen.getByRole("button", { name: "Quitar de fijadas: DevFest Tepic" });
    expect(quitar).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(quitar);
    expect(filas()[0]).toHaveTextContent("Curso nuevo disponible");
    await userEvent.click(screen.getByRole("button", { name: "Borrar: Curso nuevo disponible" }));
    expect(filas()).toHaveLength(1);
    expect(marcas().borrados).toEqual(["destacado-a"]);
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("listitem")).toBeNull();
    unmount();
    render(<Campana />, { wrapper: envoltorio });
    await abrir("Notificaciones, 1 sin leer");
    expect(filas()).toHaveLength(1);
    await userEvent.click(screen.getByRole("button", { name: "Borrar: DevFest Tepic" }));
    expect(screen.getByText("No tienes notificaciones.")).toBeInTheDocument();
  });

  it("abrir un aviso lo marca leído y cierra el panel", async () => {
    conAvisos();
    render(<Campana />, { wrapper: envoltorio });
    await abrir("Notificaciones, 2 sin leer");
    const enlace = within(filas()[0]).getByRole("link");
    enlace.addEventListener("click", (e) => e.preventDefault()); // jsdom no navega
    await userEvent.click(enlace);
    expect(screen.queryByRole("listitem")).toBeNull();
    expect(screen.getByRole("button", { name: "Notificaciones, 1 sin leer" })).toBeInTheDocument();
  });

  it("una insignia ganada aparece arriba como Logro y lleva al perfil", async () => {
    conAvisos();
    progresoGuardado({ "ia-generativa/m0/m0l1": "2026-12-10" }, ["primera-leccion"]);
    render(<Campana />, { wrapper: envoltorio });
    await abrir("Notificaciones, 3 sin leer");
    expect(filas()[0]).toHaveTextContent("Logro");
    expect(filas()[0]).toHaveTextContent("Ganaste la insignia: Primera lección");
    expect(within(filas()[0]).getByRole("link")).toHaveAttribute("href", "/perfil");
  });

  it("sin avisos (o si el servidor falla) no hay contador y dice que no hay notificaciones", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 500 })));
    render(<Campana />, { wrapper: envoltorio });
    await vi.waitFor(() => expect(fetch).toHaveBeenCalled());
    await userEvent.click(screen.getByRole("button", { name: "Notificaciones" }));
    expect(await screen.findByText("No tienes notificaciones.")).toBeInTheDocument();
  });
});
