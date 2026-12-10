import { act, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Carrusel from "@/components/novedades/Carrusel";
import { CursosGratis, ProximosEventos } from "@/components/novedades/Lateral";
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
const fuentes = vi.hoisted(() => ({ curados: [] as Evento[], mexico: [] as Evento[], devpost: [] as Evento[], cursos: [] as { titulo: string; plataforma: string; idioma: "es" | "en"; enlace: string; categoria: "ia"; logo?: string }[] }));
vi.mock("@/lib/novedades/contenido", () => ({ obtenerEventosCurados: () => fuentes.curados, obtenerCursosGratis: () => fuentes.cursos }));
vi.mock("@/lib/novedades/obtener", () => ({ obtenerEventosDevpost: async () => fuentes.devpost, obtenerEventosMexico: async () => fuentes.mexico }));

const destacado = (i: number, extra: Partial<Destacado> = {}): Destacado => ({
  id: `d${i}`,
  tipo: "aviso",
  titulo: `Destacado ${i}`,
  resumen: `Resumen ${i}`,
  fecha: "2026-12-10",
  ...extra,
});
const tres = [1, 2, 3].map((i) => destacado(i));
const cinco = [1, 2, 3, 4, 5].map((i) => destacado(i));
// Con una por vista, solo la diapositiva activa queda visible para lectores de pantalla.
const activa = () => screen.getByRole("group", { name: /^\d de 3$/ });
const visibles = () => screen.getAllByRole("group").map((g) => g.getAttribute("aria-label"));
const avanzar = (ms: number) => act(() => vi.advanceTimersByTime(ms));
// jsdom no trae ResizeObserver: se guarda el aviso para dispararlo a mano.
let medir = () => {};

describe("Carrusel de destacados", () => {
  beforeEach(() => {
    entorno();
    vi.useFakeTimers();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(aviso: () => void) {
          medir = aviso;
        }
        observe() {}
        disconnect() {}
      },
    );
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("con 5 destacados y 3 por vista hay 2 páginas; a los 9000 ms pasa a la segunda sin dejar hueco", () => {
    render(<Carrusel destacados={cinco} porVista={3} />);
    expect(screen.getAllByRole("button", { name: /^Ir a la página/ })).toHaveLength(2);
    expect(visibles()).toEqual(["1 de 5", "2 de 5", "3 de 5"]);
    // Las de fuera de vista no reciben el foco (el nombre accesible de un nodo oculto es vacío: se lee aria-label).
    const cuarta = screen.getAllByRole("group", { hidden: true })[3];
    expect(cuarta).toHaveAttribute("aria-label", "4 de 5");
    expect(cuarta).toHaveAttribute("inert");
    expect(screen.getByRole("button", { name: "Ir a la página 1" })).toHaveAttribute("aria-current", "true");
    avanzar(8999);
    expect(visibles()).toEqual(["1 de 5", "2 de 5", "3 de 5"]);
    avanzar(1);
    // La última página se recorre hacia atrás para llenar las 3: repite la 3 en vez de dejar un hueco.
    expect(visibles()).toEqual(["3 de 5", "4 de 5", "5 de 5"]);
    expect(screen.getByRole("button", { name: "Ir a la página 2" })).toHaveAttribute("aria-current", "true");
    avanzar(9000);
    expect(visibles()).toEqual(["1 de 5", "2 de 5", "3 de 5"]);
  });

  it("con 2 destacados y 3 por vista no hay controles ni avance", () => {
    render(<Carrusel destacados={tres.slice(0, 2)} porVista={3} />);
    expect(screen.queryByRole("button")).toBeNull();
    // Con una sola página tampoco queda la fila vacía de los puntos.
    expect(screen.getByRole("region", { name: "Destacados" }).lastElementChild).toHaveClass("@container");
    avanzar(27000);
    expect(visibles()).toEqual(["1 de 2", "2 de 2"]);
  });

  it("3 por vista solo desde 896 px (@4xl) y 2 desde 512 px (@lg); con 2 destacados la rejilla es de 2, sin columna vacía", () => {
    const { unmount } = render(<Carrusel destacados={cinco} porVista={3} />);
    const [g] = screen.getAllByRole("group");
    expect(g).toHaveClass("basis-full", "@lg:basis-1/2", "@4xl:basis-1/3");
    expect(g).not.toHaveClass("@2xl:basis-1/3");
    unmount();
    render(<Carrusel destacados={tres.slice(0, 2)} porVista={3} />);
    expect(screen.getAllByRole("group")[0]).toHaveClass("@lg:basis-1/2");
    expect(screen.getAllByRole("group")[0]).not.toHaveClass("@4xl:basis-1/3");
  });

  it("con menos destacados que lugares se ajusta a n: 2 visibles, sin hueco ni puntos, también al medir", () => {
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(function (this: HTMLElement) {
      return this.getAttribute("role") === "group" ? 300 : 900;
    });
    render(<Carrusel destacados={tres.slice(0, 2)} />);
    act(() => medir());
    expect(visibles()).toEqual(["1 de 2", "2 de 2"]);
    expect(screen.queryByRole("button", { name: /^Ir a la página/ })).toBeNull();
    expect(screen.getAllByRole("group").filter((g) => !g.hasAttribute("inert"))).toHaveLength(2);
  });

  it("cada tarjeta lleva la imagen arriba o, sin imagen, la portada de su categoría o tipo", () => {
    render(
      <Carrusel
        destacados={[destacado(1, { imagen: "https://i.com/d.jpg" }), destacado(2, { categoria: "linux" }), destacado(3, { tipo: "evento" })]}
        porVista={3}
      />,
    );
    const [a, b, c] = screen.getAllByRole("group");
    expect(a.querySelector("img")).toHaveAttribute("src", "https://i.com/d.jpg");
    expect(a.querySelector("img")).toHaveAttribute("alt", "");
    expect(b.querySelector("[data-portada]")).toHaveAttribute("data-portada", "linux");
    expect(c.querySelector("[data-portada]")).toHaveAttribute("data-portada", "evento");
  });

  it("sin porVista arranca con 3 (igual que el HTML del servidor) y luego mide ancho de la pista entre ancho de una tarjeta", () => {
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(function (this: HTMLElement) {
      return this.getAttribute("role") === "group" ? 300 : 600;
    });
    render(<Carrusel destacados={cinco} />);
    expect(screen.getAllByRole("button", { name: /^Ir a la página/ })).toHaveLength(2);
    act(() => medir());
    expect(screen.getAllByRole("button", { name: /^Ir a la página/ })).toHaveLength(3);
    expect(visibles()).toEqual(["1 de 5", "2 de 5"]);
  });

  it("avanza solo cada 9000 ms, con roles de carrusel y región en off mientras corre", () => {
    render(<Carrusel destacados={tres} porVista={1} />);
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
    render(<Carrusel destacados={tres} porVista={1} />);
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
    render(<Carrusel destacados={tres} porVista={1} />);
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
    render(<Carrusel destacados={tres} porVista={1} />);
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

  it("flechas y puntos cambian de página; el punto activo lleva aria-current", () => {
    render(<Carrusel destacados={tres} porVista={1} />);
    fireEvent.click(screen.getByRole("button", { name: "Anterior" }));
    expect(activa()).toHaveAccessibleName("3 de 3");
    fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(activa()).toHaveAccessibleName("1 de 3");
    fireEvent.click(screen.getByRole("button", { name: "Ir a la página 2" }));
    expect(activa()).toHaveAccessibleName("2 de 3");
    expect(screen.getByRole("button", { name: "Ir a la página 2" })).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("button", { name: "Ir a la página 1" })).not.toHaveAttribute("aria-current");
  });

  it("con movimiento reducido (useQuieto) no avanza solo, pero las flechas siguen", () => {
    entorno({ reducido: true });
    render(<Carrusel destacados={tres} porVista={1} />);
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
        porVista={1}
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
  imagen: null,
  fecha: "2026-12-10T20:05:00.000Z",
  categoria,
  idioma,
});
const lista = [noticia("IA uno", "ia"), noticia("Ciber uno", "ciberseguridad", "en"), noticia("Ciber dos", "ciberseguridad")];
// En jsdom no hay CSS: el menú lateral (xl+) y la barra (bajo xl) están los dos; cada prueba busca dentro del suyo.
const feed = () => screen.getByRole("region", { name: "Explorar" });
const menu = () => screen.getByRole("navigation", { name: "Secciones de novedades" });
const barra = () => screen.getByRole("group", { name: "Filtrar noticias por categoría" });

describe("Noticias", () => {
  it("el menú lateral tiene Inicio, las 4 categorías, Comunidad próximamente y anclas a eventos y cursos", () => {
    render(<Noticias noticias={lista} />);
    const nav = menu();
    for (const t of ["Inicio", "IA Generativa", "Ciberseguridad", "Automatización", "Linux"]) {
      expect(within(nav).getByRole("button", { name: t })).toBeInTheDocument();
    }
    expect(within(nav).getByRole("button", { name: "Inicio" })).toHaveAttribute("aria-pressed", "true");
    expect(within(nav).getByText("Próximamente")).toBeInTheDocument();
    for (const t of ["Publicaciones", "Siguiendo"]) {
      const item = within(nav).getByRole("link", { name: t });
      expect(item).toHaveAttribute("aria-disabled", "true");
      expect(item).not.toHaveAttribute("href");
    }
    expect(within(nav).getByRole("link", { name: "Eventos" })).toHaveAttribute("href", "#eventos");
    expect(within(nav).getByRole("link", { name: "Cursos gratis" })).toHaveAttribute("href", "#cursos");
    expect(within(nav).getByRole("link", { name: "Mi aprendizaje" })).toHaveAttribute("href", "/tablero");
    expect(nav).toHaveClass("hidden", "xl:flex", "sticky", "top-20");
    // La barra de abajo de xl no trae Comunidad.
    expect(barra()).toHaveClass("xl:hidden");
    expect(within(barra()).queryByText(/Publicaciones|Próximamente/)).toBeNull();
  });

  it("Explorar: cuadrícula por defecto; Lista cambia el acomodo y se guarda", () => {
    localStorage.clear();
    render(<Noticias noticias={lista} />);
    const ul = within(feed()).getAllByRole("listitem")[0].parentElement!;
    expect(ul).toHaveClass("grid");
    fireEvent.click(screen.getByRole("button", { name: "Lista" }));
    expect(ul).toHaveClass("flex-col");
    expect(ul).not.toHaveClass("grid");
    expect(screen.getByRole("button", { name: "Lista" })).toHaveAttribute("aria-pressed", "true");
    expect(JSON.parse(localStorage.getItem("cgia-config")!).vista).toBe("lista");
    localStorage.clear();
  });

  it("Linux en el menú filtra el feed, queda activo (también en la barra) y la región lo dice", () => {
    render(<Noticias noticias={[...lista, noticia("Linux uno", "linux")]} />);
    const linux = within(menu()).getByRole("button", { name: "Linux" });
    fireEvent.click(linux);
    expect(linux).toHaveAttribute("aria-pressed", "true");
    expect(linux).toHaveClass("bg-accent", "text-on-accent");
    expect(within(menu()).getByRole("button", { name: "Inicio" })).toHaveAttribute("aria-pressed", "false");
    expect(within(barra()).getByRole("button", { name: "Linux" })).toHaveAttribute("aria-pressed", "true");
    expect(within(feed()).getAllByRole("listitem")).toHaveLength(1);
    expect(within(feed()).getByRole("link", { name: /Linux uno/ })).toBeInTheDocument();
    expect(screen.getByText(/^1 noticia/)).toHaveTextContent("1 noticia en Linux");
    fireEvent.click(within(menu()).getByRole("button", { name: "Inicio" }));
    expect(within(feed()).getAllByRole("listitem")).toHaveLength(4);
  });

  it("cada tarjeta lleva insignia Noticia, etiqueta #categoría y miniatura o, sin imagen, la portada", () => {
    render(<Noticias noticias={[{ ...noticia("Con foto", "ia"), imagen: "https://i.com/a.jpg" }, noticia("Sin foto", "automatizacion")]} />);
    const con = screen.getByRole("link", { name: /Con foto/ }).closest("li")!;
    expect(within(con).getByText("Noticia")).toBeInTheDocument();
    expect(within(con).getByText("#ia-generativa")).toBeInTheDocument();
    const img = con.querySelector("img")!;
    expect(img).toHaveAttribute("src", "https://i.com/a.jpg");
    expect(img).toHaveAttribute("alt", "");
    expect(img).toHaveAttribute("referrerpolicy", "no-referrer");
    expect(img).toHaveAttribute("loading", "lazy");
    const sin = screen.getByRole("link", { name: /Sin foto/ }).closest("li")!;
    expect(sin.querySelector("img")).toBeNull();
    expect(sin.querySelector("[data-portada]")).toHaveAttribute("data-portada", "automatizacion");
    expect(within(sin).getByText("#automatizacion")).toBeInTheDocument();
  });

  it("una fuente oficial lleva insignia Oficial e íconos a sus redes; un medio no", () => {
    render(<Noticias noticias={[{ ...noticia("De OpenAI", "ia", "en"), fuente: "OpenAI" }, noticia("De un medio", "ia")]} />);
    const oficial = screen.getByRole("link", { name: /De OpenAI/ }).closest("li")!;
    expect(within(oficial).getByText("Oficial")).toBeInTheDocument();
    expect(within(oficial).queryByText("Noticia")).toBeNull();
    const x = within(oficial).getByRole("link", { name: /OpenAI en X ?\(abre en otra pestaña\)/ });
    expect(x).toHaveAttribute("href", "https://x.com/OpenAI");
    expect(x).toHaveAttribute("target", "_blank");
    expect(x.getAttribute("rel")).toContain("noopener");
    expect(within(oficial).getByRole("link", { name: /OpenAI en Instagram/ })).toHaveAttribute("href", "https://www.instagram.com/openai");
    expect(within(oficial).queryByRole("link", { name: /Facebook/ })).toBeNull();
    const medio = screen.getByRole("link", { name: /De un medio/ }).closest("li")!;
    expect(within(medio).getByText("Noticia")).toBeInTheDocument();
    expect(within(medio).queryByRole("list")).toBeNull();
  });

  it("una imagen que no carga deja la portada en el mismo marco", () => {
    render(<Noticias noticias={[{ ...noticia("Rota", "linux"), imagen: "https://i.com/rota.jpg" }]} />);
    const fila = screen.getByRole("link", { name: /Rota/ }).closest("li")!;
    const marco = fila.querySelector("img")!.parentElement!;
    fireEvent.error(fila.querySelector("img")!);
    expect(fila.querySelector("img")).toBeNull();
    expect(marco.querySelector("[data-portada]")).toHaveAttribute("data-portada", "linux");
  });

  it("elegir categoría con el inicio de Explorar arriba de la pantalla lo trae a la vista; si ya se ve, no mueve nada", () => {
    const ir = vi.fn();
    Element.prototype.scrollIntoView = ir;
    let arriba = -300;
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      return { top: this.id === "explorar" ? arriba : 0 } as DOMRect;
    });
    render(<Noticias noticias={[...lista, noticia("Linux uno", "linux")]} />);
    fireEvent.click(within(menu()).getByRole("button", { name: "Linux" }));
    expect(ir).toHaveBeenCalledTimes(1);
    expect(ir.mock.contexts[0]).toBe(screen.getByRole("heading", { name: "Explorar" }));
    expect(ir).toHaveBeenCalledWith({ block: "start" });
    arriba = 40;
    fireEvent.click(within(barra()).getByRole("button", { name: "Todas" }));
    expect(ir).toHaveBeenCalledTimes(1);
    vi.restoreAllMocks();
  });

  it("el filtro Ciberseguridad deja solo esas y la región dice N noticias", () => {
    render(<Noticias noticias={lista} />);
    const filtro = barra();
    expect(within(filtro).getByRole("button", { name: "Todas" })).toHaveAttribute("aria-pressed", "true");
    expect(within(feed()).getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getByText(/^3 noticias/)).toHaveAttribute("aria-live", "polite");
    fireEvent.click(within(filtro).getByRole("button", { name: "Ciberseguridad" }));
    expect(within(filtro).getByRole("button", { name: "Ciberseguridad" })).toHaveAttribute("aria-pressed", "true");
    expect(within(feed()).getAllByRole("listitem")).toHaveLength(2);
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
    fireEvent.click(within(barra()).getByRole("button", { name: "Linux" }));
    expect(screen.getByText(/^0 noticias/)).toHaveTextContent("0 noticias en Linux");
    expect(within(feed()).queryByRole("list")).toBeNull();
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
  imagen: null,
});

describe("Próximos eventos", () => {
  it("México primero (curados por inicio y luego GDG), después Devpost; máximo 6, con su origen", async () => {
    fuentes.curados = [evento("curado-b", "curado", "2027-03-01"), evento("curado-a", "curado", "2027-01-15")];
    fuentes.mexico = [evento("gdg-1", "gdg")];
    fuentes.devpost = [1, 2, 3, 4, 5].map((i) => evento(`devpost-${i}`, "devpost"));
    render(await ProximosEventos());
    const nombres = screen.getAllByRole("link").map((a) => a.textContent!.replace(" (abre en otra pestaña)", ""));
    expect(nombres).toEqual(["curado-a", "curado-b", "gdg-1", "devpost-1", "devpost-2", "devpost-3"]);
    const filas = screen.getAllByRole("listitem");
    expect(filas[0]).toHaveTextContent("Recomendado");
    expect(filas[2]).toHaveTextContent("Google Developer Groups");
    expect(filas[3]).toHaveTextContent("Devpost");
    expect(filas[3]).toHaveTextContent("1 al 3 de mayo");
  });

  it("cada evento lleva miniatura (imagen o portada) y las secciones tienen id para las anclas del menú", async () => {
    fuentes.curados = [];
    fuentes.mexico = [];
    fuentes.devpost = [{ ...evento("con", "devpost"), imagen: "https://i.com/e.png" }, evento("sin", "devpost")];
    const { container } = render(
      <>
        {await ProximosEventos()}
        <CursosGratis />
      </>,
    );
    const [con, sin] = screen.getAllByRole("listitem");
    expect(con.querySelector("img")).toHaveAttribute("src", "https://i.com/e.png");
    expect(sin.querySelector("img")).toBeNull();
    expect(sin.querySelector("[data-portada]")).toHaveAttribute("data-portada", "evento");
    expect(container.querySelector("#eventos")).toHaveTextContent("Próximos eventos");
    expect(container.querySelector("#cursos")).toHaveTextContent("Cursos gratis");
    expect(container.querySelector("#eventos")).toHaveClass("scroll-mt-32");
  });

  it("cada curso gratis lleva el logo de su plataforma o, sin logo, el ícono de curso", () => {
    const curso = (titulo: string, logo?: string) => ({ titulo, plataforma: "Plataforma", idioma: "en" as const, enlace: `https://c.com/${titulo}`, categoria: "ia" as const, logo });
    fuentes.cursos = [curso("con", "https://c.com/logo.png"), curso("sin")];
    render(<CursosGratis />);
    fuentes.cursos = [];
    const [con, sin] = screen.getAllByRole("listitem");
    expect(con.querySelector("img")).toHaveAttribute("src", "https://c.com/logo.png");
    expect(con.querySelector("img")).toHaveAttribute("alt", "");
    expect(sin.querySelector("[data-portada]")).toHaveAttribute("data-portada", "curso");
    expect(within(sin).getByRole("link", { name: /sin/ })).toHaveAttribute("href", "https://c.com/sin");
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

  it("bajo lg va con la búsqueda en su propia fila; bajo sm solo íconos con aria-label y title", () => {
    ruta.actual = "/tablero";
    render(<Encabezado />, { wrapper: envoltorio });
    const nav = screen.getByRole("navigation", { name: "Principal" });
    expect(screen.getAllByRole("navigation")).toHaveLength(1);
    expect(nav.parentElement).toHaveClass("order-last", "w-full", "lg:order-none", "lg:w-auto");
    expect(within(nav.parentElement!).getByRole("search")).toBeInTheDocument();
    for (const texto of ["Mi aprendizaje", "Novedades"]) {
      const enlace = within(nav).getByRole("link", { name: texto });
      expect(enlace).toHaveAttribute("aria-label", texto);
      expect(enlace).toHaveAttribute("title", texto);
      expect(within(enlace).getByText(texto)).toHaveClass("max-sm:sr-only");
    }
  });
});
