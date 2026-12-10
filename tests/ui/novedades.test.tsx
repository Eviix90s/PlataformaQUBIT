import { act, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Carrusel from "@/components/novedades/Carrusel";
import { ProximosEventos } from "@/components/novedades/Lateral";
import Noticias from "@/components/novedades/Noticias";
import Encabezado from "@/components/ui/Encabezado";
import type { Destacado } from "@/lib/novedades/contenido";
import type { Evento, Noticia } from "@/lib/novedades/tipos";
import { ProveedorProgreso } from "@/lib/progreso/contexto";
import { entorno } from "./entorno";

const ruta = vi.hoisted(() => ({ actual: "/tablero" }));
vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  usePathname: () => ruta.actual,
}));
// Eventos simulados: sin red ni YAML.
const fuentes = vi.hoisted(() => ({ curados: [] as Evento[], devpost: [] as Evento[] }));
vi.mock("@/lib/novedades/contenido", () => ({ obtenerEventosCurados: () => fuentes.curados, obtenerCursosGratis: () => [] }));
vi.mock("@/lib/novedades/obtener", () => ({ obtenerEventosDevpost: async () => fuentes.devpost }));

const destacado = (i: number, extra: Partial<Destacado> = {}): Destacado => ({
  id: `d${i}`,
  tipo: "aviso",
  titulo: `Destacado ${i}`,
  resumen: `Resumen ${i}`,
  fecha: "2026-12-10",
  ...extra,
});
const tres = [1, 2, 3].map((i) => destacado(i));
// Solo la diapositiva activa queda visible para lectores de pantalla.
const activa = () => screen.getByRole("group", { name: /^\d de 3$/ });
const avanzar = (ms: number) => act(() => vi.advanceTimersByTime(ms));

describe("Carrusel de destacados", () => {
  beforeEach(() => {
    entorno();
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  it("avanza solo cada 9000 ms, con roles de carrusel y región en off mientras corre", () => {
    render(<Carrusel destacados={tres} />);
    expect(screen.getByRole("region", { name: "Destacados" })).toHaveAttribute("aria-roledescription", "carrusel");
    expect(activa()).toHaveAccessibleName("1 de 3");
    expect(activa()).toHaveAttribute("aria-roledescription", "diapositiva");
    expect(activa().parentElement).toHaveAttribute("aria-live", "off");
    avanzar(8999);
    expect(activa()).toHaveAccessibleName("1 de 3");
    avanzar(1);
    expect(activa()).toHaveAccessibleName("2 de 3");
    expect(activa()).toHaveTextContent("Destacado 2");
  });

  it("Pausar la detiene, el botón cambia a Reanudar y la región pasa a polite", () => {
    render(<Carrusel destacados={tres} />);
    fireEvent.click(screen.getByRole("button", { name: "Pausar" }));
    expect(screen.getByRole("button", { name: "Reanudar" })).toBeInTheDocument();
    expect(activa().parentElement).toHaveAttribute("aria-live", "polite");
    avanzar(27000);
    expect(activa()).toHaveAccessibleName("1 de 3");
    fireEvent.click(screen.getByRole("button", { name: "Reanudar" }));
    avanzar(9000);
    expect(activa()).toHaveAccessibleName("2 de 3");
  });

  it("tras Reanudar con clic (el botón conserva el foco) vuelve a avanzar a los 9 s", () => {
    render(<Carrusel destacados={tres} />);
    fireEvent.click(screen.getByRole("button", { name: "Pausar" }));
    const reanudar = screen.getByRole("button", { name: "Reanudar" });
    act(() => reanudar.focus()); // un clic real de mouse mueve el foco al botón
    fireEvent.click(reanudar);
    avanzar(9000);
    expect(activa()).toHaveAccessibleName("2 de 3");
  });

  it("muestra la categoría del destacado como etiqueta", () => {
    render(<Carrusel destacados={[destacado(1, { categoria: "ciberseguridad" })]} />);
    expect(screen.getByText("Ciberseguridad")).toBeInTheDocument();
  });

  it("se detiene con el mouse encima (no con un toque) y con el foco dentro", () => {
    render(<Carrusel destacados={tres} />);
    const carrusel = screen.getByRole("region", { name: "Destacados" });
    fireEvent.pointerEnter(carrusel, { pointerType: "mouse" });
    avanzar(9000);
    expect(activa()).toHaveAccessibleName("1 de 3");
    fireEvent.pointerLeave(carrusel, { pointerType: "mouse" });
    avanzar(9000);
    expect(activa()).toHaveAccessibleName("2 de 3");
    // En el teléfono no hay pointerleave tras un toque: el toque no debe dejarlo detenido.
    fireEvent.pointerEnter(carrusel, { pointerType: "touch" });
    avanzar(9000);
    expect(activa()).toHaveAccessibleName("3 de 3");
    act(() => screen.getByRole("button", { name: "Siguiente" }).focus());
    avanzar(9000);
    expect(activa()).toHaveAccessibleName("3 de 3");
  });

  it("flechas y puntos cambian de diapositiva; el punto activo lleva aria-current", () => {
    render(<Carrusel destacados={tres} />);
    fireEvent.click(screen.getByRole("button", { name: "Anterior" }));
    expect(activa()).toHaveAccessibleName("3 de 3");
    fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(activa()).toHaveAccessibleName("1 de 3");
    fireEvent.click(screen.getByRole("button", { name: "Ir a la diapositiva 2" }));
    expect(activa()).toHaveAccessibleName("2 de 3");
    expect(screen.getByRole("button", { name: "Ir a la diapositiva 2" })).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("button", { name: "Ir a la diapositiva 1" })).not.toHaveAttribute("aria-current");
  });

  it("con movimiento reducido (useQuieto) no avanza solo, pero las flechas siguen", () => {
    entorno({ reducido: true });
    render(<Carrusel destacados={tres} />);
    avanzar(27000);
    expect(activa()).toHaveAccessibleName("1 de 3");
    fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(activa()).toHaveAccessibleName("2 de 3");
  });

  it("con un solo destacado no hay controles ni avance", () => {
    render(<Carrusel destacados={[destacado(1)]} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByRole("heading", { name: "Destacado 1" })).toBeInTheDocument();
  });

  it("muestra tipo, fecha y el botón al enlace; uno https abre en otra pestaña", () => {
    render(
      <Carrusel
        destacados={[
          destacado(1, { enlace: "/cursos/ia-generativa", textoEnlace: "Ver el curso" }),
          destacado(2, { tipo: "evento", enlace: "https://ejemplo.com/evento" }),
        ]}
      />,
    );
    const primera = screen.getByRole("group", { name: "1 de 2" });
    expect(primera).toHaveTextContent("Aviso");
    expect(within(primera).getByText("10 de diciembre de 2026")).toHaveAttribute("datetime", "2026-12-10");
    const interno = within(primera).getByRole("link", { name: "Ver el curso" });
    expect(interno).toHaveAttribute("href", "/cursos/ia-generativa");
    expect(interno).not.toHaveAttribute("target");
    fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
    const externo = within(screen.getByRole("group", { name: "2 de 2" })).getByRole("link", { name: /abre en otra pestaña/ });
    expect(externo).toHaveAttribute("target", "_blank");
    expect(externo.getAttribute("rel")).toContain("noopener");
  });
});

const noticia = (titulo: string, categoria: Noticia["categoria"], idioma: Noticia["idioma"] = "es"): Noticia => ({
  titulo,
  enlace: `https://ejemplo.com/${encodeURIComponent(titulo)}`,
  fuente: "Fuente",
  fecha: "2026-12-10T20:05:00.000Z",
  categoria,
  idioma,
});
const lista = [noticia("IA uno", "ia"), noticia("Ciber uno", "ciberseguridad", "en"), noticia("Ciber dos", "ciberseguridad")];

describe("Noticias", () => {
  it("el filtro Ciberseguridad deja solo esas y la región dice N noticias", () => {
    render(<Noticias noticias={lista} />);
    const filtro = screen.getByRole("group", { name: "Filtrar noticias por categoría" });
    expect(within(filtro).getByRole("button", { name: "Todas" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getByText(/^3 noticias/)).toHaveAttribute("aria-live", "polite");
    fireEvent.click(within(filtro).getByRole("button", { name: "Ciberseguridad" }));
    expect(within(filtro).getByRole("button", { name: "Ciberseguridad" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.queryByRole("link", { name: /IA uno/ })).toBeNull();
    expect(screen.getByText(/^2 noticias/)).toHaveTextContent("2 noticias en Ciberseguridad");
  });

  it("cada titular es enlace externo con aviso, fuente, fecha y EN si está en inglés", () => {
    render(<Noticias noticias={lista} />);
    // jsdom recorta el espacio inicial del span sr-only; el navegador lo conserva.
    const enlace = screen.getByRole("link", { name: /^Ciber uno ?\(abre en otra pestaña\)$/ });
    expect(enlace).toHaveAttribute("target", "_blank");
    expect(enlace.getAttribute("rel")).toContain("noopener");
    const fila = enlace.closest("li")!;
    expect(within(fila).getByText("EN")).toBeInTheDocument();
    expect(within(fila).getByText("Fuente")).toBeInTheDocument();
    expect(within(fila).getByText(/^10 dic/)).toHaveAttribute("datetime", "2026-12-10T20:05:00.000Z");
    expect(within(screen.getByRole("link", { name: /IA uno/ }).closest("li")!).queryByText("EN")).toBeNull();
  });

  it("el titular en inglés va dentro de lang=en y el aviso sr-only queda en español", () => {
    render(<Noticias noticias={lista} />);
    const enlace = screen.getByRole("link", { name: /Ciber uno/ });
    const en = within(enlace).getByText("Ciber uno");
    expect(en.closest("[lang]")).toHaveAttribute("lang", "en");
    expect(within(enlace).getByText(/abre en otra pestaña/).closest("[lang]")).toBeNull();
    expect(screen.getByRole("link", { name: /IA uno/ }).querySelector("[lang]")).toBeNull();
  });

  it("una categoría sin noticias dice 0 noticias y un texto, sin lista vacía; los titulares largos se parten", () => {
    render(<Noticias noticias={lista} />);
    expect(screen.getByRole("heading", { name: /IA uno/ })).toHaveClass("break-words");
    fireEvent.click(screen.getByRole("button", { name: "Linux" }));
    expect(screen.getByText(/^0 noticias/)).toHaveTextContent("0 noticias en Linux");
    expect(screen.queryByRole("list")).toBeNull();
    expect(screen.getByText("No hay noticias de Linux por ahora.")).toBeInTheDocument();
  });

  it("con lista vacía muestra el aviso y no el filtro", () => {
    render(<Noticias noticias={[]} />);
    expect(screen.getByText("No pudimos cargar noticias por ahora. Vuelve más tarde.")).toBeInTheDocument();
    expect(screen.queryByRole("group")).toBeNull();
  });
});

const evento = (titulo: string, origen: Evento["origen"], inicio?: string): Evento => ({
  titulo,
  enlace: `https://ejemplo.com/${titulo}`,
  fechas: "1 al 3 de mayo",
  lugar: "En línea",
  origen,
  inicio,
});

describe("Próximos eventos", () => {
  it("curados primero por inicio, luego Devpost; máximo 6, con su origen", async () => {
    fuentes.curados = [evento("curado-b", "curado", "2027-03-01"), evento("curado-a", "curado", "2027-01-15")];
    fuentes.devpost = [1, 2, 3, 4, 5].map((i) => evento(`devpost-${i}`, "devpost"));
    render(await ProximosEventos());
    const nombres = screen.getAllByRole("link").map((a) => a.textContent!.replace(" (abre en otra pestaña)", ""));
    expect(nombres).toEqual(["curado-a", "curado-b", "devpost-1", "devpost-2", "devpost-3", "devpost-4"]);
    const filas = screen.getAllByRole("listitem");
    expect(filas[0]).toHaveTextContent("Recomendado");
    expect(filas[2]).toHaveTextContent("Devpost");
    expect(filas[2]).toHaveTextContent("1 al 3 de mayo");
  });
});

const envoltorio = ({ children }: { children: ReactNode }) => <ProveedorProgreso indice={{}}>{children}</ProveedorProgreso>;

describe("Menú principal del encabezado", () => {
  it("en /novedades el enlace Novedades lleva aria-current=page", () => {
    ruta.actual = "/novedades";
    render(<Encabezado />, { wrapper: envoltorio });
    const nav = screen.getByRole("navigation", { name: "Principal" });
    expect(within(nav).getByRole("link", { name: "Novedades" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("link", { name: "Novedades" })).toHaveAttribute("href", "/novedades");
    expect(within(nav).getByRole("link", { name: "Mi aprendizaje" })).toHaveAttribute("href", "/tablero");
    expect(within(nav).getByRole("link", { name: "Mi aprendizaje" })).not.toHaveAttribute("aria-current");
  });

  it("en /cursos/... Mi aprendizaje queda como página actual", () => {
    ruta.actual = "/cursos/ia-generativa/leccion-1";
    render(<Encabezado />, { wrapper: envoltorio });
    const nav = screen.getByRole("navigation", { name: "Principal" });
    expect(within(nav).getByRole("link", { name: "Mi aprendizaje" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("link", { name: "Novedades" })).not.toHaveAttribute("aria-current");
  });

  it("bajo sm va en su propia fila; de sm a lg solo íconos con aria-label y title; desde lg ícono y texto", () => {
    ruta.actual = "/tablero";
    render(<Encabezado />, { wrapper: envoltorio });
    const nav = screen.getByRole("navigation", { name: "Principal" });
    expect(screen.getAllByRole("navigation")).toHaveLength(1);
    expect(nav).toHaveClass("order-last", "w-full", "sm:order-none", "sm:w-auto");
    for (const texto of ["Mi aprendizaje", "Novedades"]) {
      const enlace = within(nav).getByRole("link", { name: texto });
      expect(enlace).toHaveAttribute("aria-label", texto);
      expect(enlace).toHaveAttribute("title", texto);
      expect(within(enlace).getByText(texto)).toHaveClass("sm:max-lg:sr-only");
    }
  });
});
