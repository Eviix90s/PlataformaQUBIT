import { render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import PaginaCurso, { generateStaticParams } from "@/app/(app)/cursos/[cursoId]/page";
import VistaCurso from "@/components/curso/VistaCurso";
import { indiceModulos } from "@/lib/contenido/cargar";
import { ProveedorProgreso } from "@/lib/progreso/contexto";
import { progresoGuardado } from "./entorno";

// Todas las lecciones de IA Generativa ya tienen archivo: para seguir probando "En preparación",
// una prueba puede ocultar una clave aquí; se limpia después de cada prueba.
const oculta = vi.hoisted(() => ({ clave: "" }));
vi.mock("@/lib/contenido/cargar", async (orig) => {
  const real = await orig<typeof import("@/lib/contenido/cargar")>();
  return {
    ...real,
    clavesConArchivo: (...args: Parameters<typeof real.clavesConArchivo>) => {
      const claves = real.clavesConArchivo(...args);
      claves.delete(oculta.clave);
      return claves;
    },
  };
});
afterEach(() => {
  oculta.clave = "";
});

const envoltorio = ({ children }: { children: ReactNode }) => (
  <ProveedorProgreso indice={indiceModulos()}>{children}</ProveedorProgreso>
);
const pintar = (cursoId: string) => render(<VistaCurso cursoId={cursoId} />, { wrapper: envoltorio });

describe("Vista de curso", () => {
  it("generateStaticParams incluye los 5 cursos", () => {
    expect(generateStaticParams()).toEqual([
      { cursoId: "primeros-pasos" },
      { cursoId: "ia-generativa" },
      { cursoId: "ciberseguridad" },
      { cursoId: "linux" },
      { cursoId: "automatizacion" },
    ]);
  });

  it("un curso desconocido da 404 antes de pintar nada", async () => {
    await expect(PaginaCurso({ params: Promise.resolve({ cursoId: "no-existe" }) })).rejects.toThrow(/404/);
  });

  it("muestra hero con lema y objetivos", () => {
    pintar("ia-generativa");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("IA Generativa: Usa la IA a tu favor");
    expect(screen.getByText("Usarla con ética y responsabilidad en el aula.")).toBeInTheDocument();
  });

  it("lecciones con archivo son enlaces; sin archivo dicen En preparación", () => {
    oculta.clave = "ia-generativa/m6/m6l3"; // como si m6l3 aún no tuviera archivo
    pintar("ia-generativa");
    expect(screen.getByRole("link", { name: /ChatGPT, Claude y Gemini/ })).toHaveAttribute("href", "/cursos/ia-generativa/m1/m1l2");
    expect(screen.queryByRole("link", { name: /Bienvenida/ })).toBeNull(); // la introducción ya no vive en este curso
    expect(screen.queryByRole("link", { name: /Cierre del curso/ })).toBeNull();
    expect(screen.getByText("Cierre del curso").closest("li")).toHaveTextContent("En preparación");
    expect(screen.getByRole("link", { name: /Plan de acción personal/ })).toHaveAttribute("href", "/cursos/ia-generativa/m6/m6l2");
  });

  it("lección completada lleva check y el módulo cuenta solo lecciones con archivo", () => {
    progresoGuardado({ "ia-generativa/m1/m1l2": "2026-11-29" });
    pintar("ia-generativa");
    expect(screen.getByRole("link", { name: /ChatGPT, Claude y Gemini/ })).toHaveTextContent("Completada");
    expect(
      screen.getByRole("progressbar", { name: "Avance de ¿Qué es la IA Generativa?: 1 de 4 lecciones disponibles" }),
    ).toHaveAttribute("aria-valuenow", "25");
  });

  it("el 100% dice en pantalla que cuenta lecciones disponibles, aparte del total del curso", () => {
    progresoGuardado(Object.fromEntries(
      ["m1/m1l1", "m1/m1l2", "m1/m1l3", "m1/m1l4", "m2/m2l1", "m2/m2l2", "m2/m2l3", "m2/m2l4", "m3/m3l1", "m3/m3l2", "m3/m3l3", "m3/m3l4", "m4/m4l1", "m4/m4l2", "m4/m4l3", "m4/m4l4", "m5/m5l1", "m5/m5l2", "m5/m5l3", "m5/m5l4", "m6/m6l1", "m6/m6l2", "m6/m6l3"].map((l) => [`ia-generativa/${l}`, "2026-11-29"]),
    ));
    pintar("ia-generativa");
    expect(screen.getByText("23 de 23 lecciones disponibles")).toBeInTheDocument(); // hero
    expect(screen.getAllByText("3 de 3 lecciones disponibles")).toHaveLength(1); // módulo M6
    expect(screen.getAllByText("4 de 4 lecciones disponibles")).toHaveLength(5); // módulos M1, M2, M3, M4 y M5
    expect(screen.getByText("23 lecciones")).toBeInTheDocument(); // tamaño del curso, por separado (texto exacto: "23 de 23…" también contiene "23 lecciones")
  });

  it("Primeros pasos tiene su propia página con las 7 lecciones del recorrido", () => {
    pintar("primeros-pasos");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Primeros pasos en QUBIT: Conoce la plataforma");
    expect(screen.getByRole("link", { name: /La barra de arriba/ })).toHaveAttribute("href", "/cursos/primeros-pasos/m1/l2");
    expect(within(screen.getByRole("region", { name: "Temario" })).getAllByRole("link")).toHaveLength(7);
  });

  it("un curso pronto muestra su temario con Próximamente y sin enlaces a lecciones", () => {
    pintar("linux");
    const temario = screen.getByRole("region", { name: "Temario" });
    expect(temario).toHaveTextContent("La Terminal: tu mejor herramienta");
    expect(screen.getAllByText("Próximamente").length).toBeGreaterThan(0);
    expect(within(temario).queryByRole("link")).toBeNull();
    expect(screen.queryByRole("progressbar")).toBeNull();
  });
});
