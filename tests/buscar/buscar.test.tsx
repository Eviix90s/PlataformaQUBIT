import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import Buscador from "@/components/ui/Buscador";
import { filtrar, type Entrada } from "@/lib/buscar/filtrar";

const indice: Entrada[] = [
  { tipo: "curso", titulo: "Qué es la IA generativa", detalle: "IA Generativa · Módulo 0", href: "/cursos/ia-generativa/m0/m0l1" },
  { tipo: "curso", titulo: "Linux desde cero", detalle: "Próximamente", href: "/cursos/linux" },
  { tipo: "noticia", titulo: "Ubuntu releases new kernel", detalle: "OMG! Ubuntu", href: "https://n.com/ubuntu", idioma: "en" },
  { tipo: "gratis", titulo: "Linux Unhatched", detalle: "Cisco Networking Academy", href: "https://c.com/linux" },
  { tipo: "evento", titulo: "DevFest Tepic", detalle: "18 de diciembre de 2026 · Tepic", href: "https://e.com/devfest" },
];

describe("filtrar", () => {
  it("ignora acentos y mayúsculas, y pide todas las palabras en título o detalle", () => {
    expect(filtrar(indice, "QUE ES ia").map((e) => e.href)).toEqual(["/cursos/ia-generativa/m0/m0l1"]);
    expect(filtrar(indice, "modulo generativa")).toHaveLength(1);
    expect(filtrar(indice, "linux").map((e) => e.tipo)).toEqual(["curso", "gratis"]);
    expect(filtrar(indice, "linux cisco")).toHaveLength(1);
    expect(filtrar(indice, "   ")).toEqual([]);
    expect(filtrar(indice, "zzz")).toEqual([]);
  });
});

describe("Buscador", () => {
  afterEach(() => vi.unstubAllGlobals());
  const conIndice = () => vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, json: async () => indice })));
  const campo = () => screen.getByRole("searchbox", { name: "Buscar cursos, noticias y eventos" });

  it("pide el índice una sola vez al enfocar y abre el panel desde 2 letras, en la primera pestaña con resultados", async () => {
    conIndice();
    render(<Buscador />);
    await userEvent.type(campo(), "u");
    expect(screen.queryByRole("group", { name: "Tipo de resultado" })).toBeNull();
    await userEvent.type(campo(), "buntu");
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith("/api/buscar");
    const pestanas = screen.getByRole("group", { name: "Tipo de resultado" });
    expect(within(pestanas).getByRole("button", { name: /Noticias 1/ })).toHaveAttribute("aria-pressed", "true");
    expect(within(pestanas).getByRole("button", { name: /Cursos 0/ })).toHaveAttribute("aria-pressed", "false");
    expect(pestanas).toHaveTextContent("Personas Próximamente");
    const enlace = screen.getByRole("link", { name: /Ubuntu releases new kernel/ });
    expect(enlace).toHaveAttribute("href", "https://n.com/ubuntu");
    expect(enlace).toHaveAttribute("target", "_blank");
    expect(enlace.getAttribute("rel")).toContain("noopener");
  });

  it("las pestañas cambian el tipo; una lección es enlace interno y al elegirla se cierra y se limpia", async () => {
    conIndice();
    render(<Buscador />);
    await userEvent.type(campo(), "linux");
    expect(screen.getByRole("link", { name: /Linux desde cero/ })).toHaveAttribute("href", "/cursos/linux");
    await userEvent.click(screen.getByRole("button", { name: /Cursos gratis 1/ }));
    expect(screen.getByRole("link", { name: /Linux Unhatched/ })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Linux desde cero/ })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: /Cursos 1/ }));
    const interno = screen.getByRole("link", { name: /Linux desde cero/ });
    expect(interno).not.toHaveAttribute("target");
    interno.addEventListener("click", (e) => e.preventDefault()); // jsdom no navega
    await userEvent.click(interno);
    expect(screen.queryByRole("group", { name: "Tipo de resultado" })).toBeNull();
    expect(campo()).toHaveValue("");
  });

  it("sin coincidencias lo dice; Escape cierra el panel; si el índice falla, avisa", async () => {
    conIndice();
    const { unmount } = render(<Buscador />);
    await userEvent.type(campo(), "zzzz");
    expect(screen.getByText("Sin resultados para “zzzz”.")).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByText(/Sin resultados/)).toBeNull();
    unmount();
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 500 })));
    render(<Buscador />);
    await userEvent.type(campo(), "linux");
    expect(await screen.findByText("No se pudo cargar la búsqueda. Intenta de nuevo.")).toBeInTheDocument();
  });
});
