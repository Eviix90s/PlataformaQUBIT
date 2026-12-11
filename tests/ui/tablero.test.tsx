import { fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { empezado } from "@/components/curso/datos";
import Tablero from "@/app/(app)/tablero/page";
import Continua from "@/components/tablero/Continua";
import { indiceModulos } from "@/lib/contenido/cargar";
import { ProveedorProgreso } from "@/lib/progreso/contexto";
import { ESTADO_VACIO } from "@/lib/progreso/tipos";
import { progresoGuardado } from "./entorno";

const envoltorio = ({ children }: { children: ReactNode }) => (
  <ProveedorProgreso indice={indiceModulos()}>{children}</ProveedorProgreso>
);

const candidatos = [
  { key: "ia-generativa/m0/m0l1", titulo: "Bienvenida al curso", modulo: "M0" },
  { key: "ia-generativa/m0/m0l2", titulo: "¿Cómo funciona la plataforma?", modulo: "M0" },
  { key: "ia-generativa/m1/m1l1", titulo: "¿Qué es la IA Generativa?", modulo: "M1" },
];
const props = { cursoId: "ia-generativa", curso: "IA Generativa", candidatos };

describe("Continúa donde te quedaste", () => {
  it("apunta a la primera lección no completada", () => {
    progresoGuardado({ "ia-generativa/m0/m0l1": "2026-11-28", "ia-generativa/m1/m1l1": "2026-11-29" });
    render(<Continua {...props} />, { wrapper: envoltorio });
    expect(screen.getByRole("link", { name: /continuar/i })).toHaveAttribute("href", "/cursos/ia-generativa/m0/m0l2");
    expect(screen.getByText("¿Cómo funciona la plataforma?")).toBeInTheDocument();
    expect(screen.getByText("Módulo 0 · siguiente lección")).toBeInTheDocument(); // no «Módulo M0»
  });

  it("sin avance invita a empezar por la primera lección", () => {
    render(<Continua {...props} />, { wrapper: envoltorio });
    expect(screen.getByRole("link", { name: /empezar/i })).toHaveAttribute("href", "/cursos/ia-generativa/m0/m0l1");
    expect(screen.getByRole("heading", { name: "Empieza aquí" })).toHaveClass("text-accent"); // aún no es logro
  });

  it("con todo lo disponible completado dice ¡Vas al día! y lleva al curso", () => {
    progresoGuardado(Object.fromEntries(candidatos.map((c) => [c.key, "2026-11-29"])));
    render(<Continua {...props} />, { wrapper: envoltorio });
    expect(screen.getByText("¡Vas al día!")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "¡Vas al día!" })).toHaveClass("text-logro"); // terminado = logro
    expect(screen.getByRole("link", { name: /ver el curso/i })).toHaveAttribute("href", "/cursos/ia-generativa");
  });
});

const catalogo = () => screen.getByRole("region", { name: "Explorar cursos" });
const misCursos = () => screen.getByRole("region", { name: "Mis cursos" });

describe("Tablero", () => {
  it("'Continúa' usa el contenido real: primera lección con archivo", () => {
    render(<Tablero />, { wrapper: envoltorio });
    // Quien acaba de llegar: se le invita a Primeros pasos y puede saltárselo.
    expect(screen.getByRole("link", { name: /empezar/i })).toHaveAttribute("href", "/cursos/primeros-pasos/m1/l1");
    expect(screen.getByRole("link", { name: "Explorar por mi cuenta" })).toHaveAttribute("href", "#explorar");
  });

  it("'Continúa' sigue el curso empezado; al terminar Primeros pasos, invita al siguiente curso", () => {
    progresoGuardado({ "ia-generativa/m1/m1l1": "2026-12-10" });
    const { unmount } = render(<Tablero />, { wrapper: envoltorio });
    expect(screen.getByRole("link", { name: /continuar/i })).toHaveAttribute("href", "/cursos/ia-generativa/m1/m1l2");
    expect(screen.queryByRole("link", { name: "Explorar por mi cuenta" })).toBeNull();
    unmount();
    progresoGuardado(Object.fromEntries(["l1", "l2", "l3", "l4", "l5", "l6", "l7"].map((l) => [`primeros-pasos/m1/${l}`, "2026-12-10"])));
    render(<Tablero />, { wrapper: envoltorio });
    expect(screen.getByRole("link", { name: /empezar/i })).toHaveAttribute("href", "/cursos/ia-generativa/m1/m1l1");
  });

  it("Primeros pasos va primero en el catálogo, con la etiqueta Recomendado", () => {
    render(<Tablero />, { wrapper: envoltorio });
    const tarjetas = within(catalogo()).getAllByRole("article");
    expect(tarjetas[0]).toHaveAccessibleName("Primeros pasos en QUBIT");
    expect(tarjetas[0]).toHaveTextContent("Recomendado");
    expect(tarjetas[1]).toHaveTextContent("Disponible");
  });

  it("un curso pronto no es enlace y dice Próximamente", () => {
    render(<Tablero />, { wrapper: envoltorio });
    const linux = within(catalogo()).getByRole("article", { name: "Linux para todos" });
    expect(within(linux).queryByRole("link")).toBeNull();
    expect(linux).toHaveTextContent("Próximamente");
  });

  it("el curso activo enlaza a su vista general", () => {
    render(<Tablero />, { wrapper: envoltorio });
    const ia = within(catalogo()).getByRole("article", { name: "IA Generativa" });
    expect(within(ia).getByRole("link", { name: "IA Generativa" })).toHaveAttribute("href", "/cursos/ia-generativa");
    expect(within(ia).getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
  });

  it("tras completar las 23 lecciones con archivo (M1 a M6) la tarjeta dice '23 de 23 lecciones disponibles' junto al 100%", () => {
    progresoGuardado(Object.fromEntries(
      ["m1/m1l1", "m1/m1l2", "m1/m1l3", "m1/m1l4", "m2/m2l1", "m2/m2l2", "m2/m2l3", "m2/m2l4", "m3/m3l1", "m3/m3l2", "m3/m3l3", "m3/m3l4", "m4/m4l1", "m4/m4l2", "m4/m4l3", "m4/m4l4", "m5/m5l1", "m5/m5l2", "m5/m5l3", "m5/m5l4", "m6/m6l1", "m6/m6l2", "m6/m6l3"].map((l) => [`ia-generativa/${l}`, "2026-11-29"]),
    ));
    render(<Tablero />, { wrapper: envoltorio });
    const ia = within(catalogo()).getByRole("article", { name: "IA Generativa" });
    expect(within(ia).getByText("23 de 23 lecciones disponibles")).toBeInTheDocument();
    expect(
      within(ia).getByRole("progressbar", { name: "Avance en IA Generativa: 23 de 23 lecciones disponibles" }),
    ).toHaveAttribute("aria-valuenow", "100");
    expect(within(ia).getByText(/· 23 lecciones ·/)).toBeInTheDocument(); // total del curso, aparte del avance
  });

  it("muestra nivel, XP, racha e insignias (ganadas y bloqueadas)", () => {
    progresoGuardado({ "ia-generativa/m0/m0l1": "2026-11-29" }, ["primera-leccion"]);
    render(<Tablero />, { wrapper: envoltorio });
    expect(screen.getByText("Nivel 1")).toBeInTheDocument();
    expect(screen.getByText(/50 \/ 150 XP/)).toBeInTheDocument();
    expect(screen.getByText(/racha de estudio: 0 días/i)).toBeInTheDocument();
    const insignias = screen.getByRole("list", { name: "Insignias" });
    expect(within(insignias).getByText("Primera lección")).toBeInTheDocument();
    expect(within(insignias).getByText("Racha de 3 días").closest("li")).toHaveTextContent("Bloqueada");
  });
});

describe("Mis cursos y Explorar cursos", () => {
  it("sin progreso: Mis cursos invita a explorar y el catálogo muestra los 5 cursos", async () => {
    render(<Tablero />, { wrapper: envoltorio });
    expect(await within(misCursos()).findByText(/Aún no empiezas un curso/)).toBeInTheDocument();
    expect(within(misCursos()).getByRole("link", { name: "Explorar cursos" })).toHaveAttribute("href", "#explorar");
    expect(within(catalogo()).getAllByRole("article")).toHaveLength(5);
  });

  it("con una lección hecha, Mis cursos tiene solo ese curso con su avance", () => {
    progresoGuardado({ "ia-generativa/m0/m0l1": "2026-11-29" });
    render(<Tablero />, { wrapper: envoltorio });
    const mis = within(misCursos()).getAllByRole("article");
    expect(mis).toHaveLength(1);
    expect(mis[0]).toHaveAccessibleName("IA Generativa");
    expect(within(mis[0]).getByRole("progressbar")).toBeInTheDocument();
    expect(within(catalogo()).getAllByRole("article")).toHaveLength(5); // sigue en el catálogo
  });

  it("empezado: una actividad basta; otro curso no", () => {
    const e = { ...ESTADO_VACIO, actividades: { "ia-generativa/m0/m0l2#a1": {} } } as unknown as typeof ESTADO_VACIO;
    expect(empezado(e, "ia-generativa")).toBe(true);
    expect(empezado(e, "linux")).toBe(false);
  });

  it("filtra por categoría con aria-pressed y anuncia el conteo", () => {
    render(<Tablero />, { wrapper: envoltorio });
    const filtro = screen.getByRole("group", { name: "Filtrar por categoría" });
    expect(within(filtro).getByRole("button", { name: "Todas" })).toHaveAttribute("aria-pressed", "true");
    expect(within(catalogo()).getByText("5 cursos")).toBeInTheDocument();
    fireEvent.click(within(filtro).getByRole("button", { name: "Ciberseguridad" }));
    expect(within(catalogo()).getAllByRole("article")).toHaveLength(1);
    expect(within(filtro).getByRole("button", { name: "Ciberseguridad" })).toHaveAttribute("aria-pressed", "true");
    expect(within(catalogo()).getByText(/^1 curso/)).toHaveTextContent("1 curso en Ciberseguridad"); // cambia al pasar a otra categoría de 1 curso
    fireEvent.click(within(filtro).getByRole("button", { name: "Todas" }));
    expect(within(catalogo()).getAllByRole("article")).toHaveLength(5);
    expect(within(filtro).getByRole("button", { name: "Todas" })).toHaveAttribute("aria-pressed", "true");
  });

  it("los ids de los títulos (aria-labelledby) son únicos aunque un curso esté en Mis cursos y en el catálogo", () => {
    progresoGuardado({ "ia-generativa/m0/m0l1": "2026-11-29" });
    render(<Tablero />, { wrapper: envoltorio });
    const ids = [...document.querySelectorAll("[id]")].map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    const apuntados = [...document.querySelectorAll("[aria-labelledby]")].map((e) => e.getAttribute("aria-labelledby")!);
    expect(apuntados.length).toBeGreaterThan(0);
    apuntados.forEach((id) => expect(document.getElementById(id)).not.toBeNull());
  });

  it("la vista Lista se guarda y arranca guardada", () => {
    const { unmount } = render(<Tablero />, { wrapper: envoltorio });
    const vista = screen.getByRole("group", { name: "Vista" });
    expect(within(vista).getByRole("button", { name: "Cuadrícula" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(within(vista).getByRole("button", { name: "Lista" }));
    expect(JSON.parse(localStorage.getItem("cgia-config")!).vista).toBe("lista");
    expect(within(vista).getByRole("button", { name: "Lista" })).toHaveAttribute("aria-pressed", "true");
    unmount();
    render(<Tablero />, { wrapper: envoltorio });
    expect(within(screen.getByRole("group", { name: "Vista" })).getByRole("button", { name: "Lista" })).toHaveAttribute("aria-pressed", "true");
  });
});
