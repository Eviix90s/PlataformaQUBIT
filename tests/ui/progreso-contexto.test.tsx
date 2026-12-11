import { act, render, renderHook, screen } from "@testing-library/react";
import { Suspense, lazy, type ComponentType, type ReactNode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ProveedorProgreso, useProgreso } from "@/lib/progreso/contexto";
import BarraProgreso from "@/components/ui/BarraProgreso";
import Encabezado from "@/components/ui/Encabezado";
import { progresoGuardado } from "./entorno";

const indice = { "c/m1": ["c/m1/l1", "c/m1/l2", "c/m1/l3"] };
const envoltorio = ({ children }: { children: ReactNode }) => (
  <ProveedorProgreso indice={indice}>{children}</ProveedorProgreso>
);

describe("ProveedorProgreso", () => {
  it("registrarActividad suma 10 XP y persiste en cgia-progreso", () => {
    const { result } = renderHook(() => useProgreso(), { wrapper: envoltorio });
    act(() => result.current.registrarActividad("x#a", true));
    expect(result.current.xp).toBe(10);
    expect(JSON.parse(localStorage["cgia-progreso"]).actividades["x#a"].xp).toBe(10);
    expect(result.current.estado.actividades["x#a"].fecha).toBe(new Date().toLocaleDateString("en-CA")); // fecha local YYYY-MM-DD
  });

  it("las acciones conservan su identidad al cambiar el estado (quien solo las usa no se repinta)", () => {
    const { result } = renderHook(() => useProgreso(), { wrapper: envoltorio });
    const { registrarActividad, completarLeccion, guardarReflexion, reiniciar, cerrarSubidaNivel } = result.current;
    act(() => result.current.registrarActividad("x#a", true));
    expect(result.current.xp).toBe(10);
    expect(result.current).toMatchObject({ registrarActividad, completarLeccion, guardarReflexion, reiniciar, cerrarSubidaNivel });
  });

  it("una página que aún espera su código se hidrata sobre el HTML del servidor: leer lo guardado no la vuelve a pintar", async () => {
    const Avance = () => <p>{useProgreso().listo ? "con lo guardado" : "sin leer"}</p>;
    let llegar!: (m: { default: typeof Avance }) => void;
    const Perezoso = lazy(() => new Promise<{ default: typeof Avance }>((r) => (llegar = r))); // como una actividad bajo demanda
    // <Suspense> hace de la frontera con la que Next envuelve la página.
    const arbol = (Hijo: ComponentType) => (
      <ProveedorProgreso indice={indice}>
        <Suspense>
          <Hijo />
        </Suspense>
      </ProveedorProgreso>
    );
    const contenedor = document.body.appendChild(document.createElement("div"));
    try {
      contenedor.innerHTML = renderToString(arbol(Avance));
      const parrafo = contenedor.querySelector("p");
      expect(parrafo).toHaveTextContent("sin leer");
      const errores: unknown[] = [];
      const raiz = await act(async () => hydrateRoot(contenedor, arbol(Perezoso), { onRecoverableError: (e) => errores.push(e) }));
      expect(contenedor.querySelector("p")).toBe(parrafo); // el proveedor ya montó; la página sigue con el HTML del servidor
      await act(async () => llegar({ default: Avance }));
      expect(errores).toEqual([]); // sin «received an update before it finished hydrating» ni «Hydration failed…»
      expect(contenedor.querySelector("p")).toBe(parrafo); // el mismo nodo: se hidrató, no se volvió a crear
      expect(parrafo).toHaveTextContent("con lo guardado");
      act(() => raiz.unmount());
    } finally {
      contenedor.remove();
    }
  });

  it("al cruzar 150 XP, subidaNivel es 2 y cerrarSubidaNivel lo limpia", () => {
    const { result } = renderHook(() => useProgreso(), { wrapper: envoltorio });
    act(() => result.current.completarLeccion("c/m1/l1"));
    act(() => result.current.completarLeccion("c/m1/l2"));
    expect(result.current.subidaNivel).toBeNull();
    act(() => result.current.completarLeccion("c/m1/l3")); // 150 + 100 bono de modulo
    expect(result.current.subidaNivel).toBe(2);
    act(() => result.current.cerrarSubidaNivel());
    expect(result.current.subidaNivel).toBeNull();
  });

  it("cargar progreso guardado no dispara subidaNivel", () => {
    localStorage.setItem(
      "cgia-progreso",
      JSON.stringify({
        version: 1,
        actividades: {},
        lecciones: { "c/m1/l1": "2026-12-01", "c/m1/l2": "2026-12-01", "c/m1/l3": "2026-12-01" },
        reflexiones: {},
        diasActivos: [],
        insignias: [],
      }),
    );
    const { result } = renderHook(() => useProgreso(), { wrapper: envoltorio });
    expect(result.current.xp).toBeGreaterThanOrEqual(150);
    expect(result.current.nivel.nivel).toBeGreaterThanOrEqual(2);
    expect(result.current.subidaNivel).toBeNull();
  });

  it("guardarReflexion y reiniciar", () => {
    const { result } = renderHook(() => useProgreso(), { wrapper: envoltorio });
    act(() => result.current.guardarReflexion("x#r", "hola"));
    expect(result.current.estado.reflexiones["x#r"]).toBe("hola");
    act(() => result.current.reiniciar());
    expect(result.current.xp).toBe(0);
    expect(JSON.parse(localStorage["cgia-progreso"]).reflexiones).toEqual({});
  });

  it("reiniciar también cierra la subida de nivel pendiente", () => {
    const { result } = renderHook(() => useProgreso(), { wrapper: envoltorio });
    for (const l of indice["c/m1"]) act(() => result.current.completarLeccion(l));
    expect(result.current.subidaNivel).toBe(2);
    act(() => result.current.reiniciar());
    expect(result.current.subidaNivel).toBeNull();
  });

  it("listo es false en el render del servidor y true tras cargar lo guardado", () => {
    function Sonda() {
      return <span>{String(useProgreso().listo)}</span>;
    }
    expect(renderToString(<ProveedorProgreso indice={indice}><Sonda /></ProveedorProgreso>)).toContain("false");
    const { result } = renderHook(() => useProgreso(), { wrapper: envoltorio });
    expect(result.current.listo).toBe(true);
  });

  it("otra pestaña guarda avance: esta lo muestra y, al escribir, no lo pisa con su copia vieja", () => {
    const { result } = renderHook(() => useProgreso(), { wrapper: envoltorio });
    expect(result.current.xp).toBe(0); // esta pestaña ya leyó cgia-progreso (vacío)
    act(() => {
      progresoGuardado({ "c/m1/l1": "2026-12-01" }); // la otra pestaña termina una lección
      window.dispatchEvent(new StorageEvent("storage", { key: "cgia-progreso" }));
    });
    expect(result.current.estado.lecciones["c/m1/l1"]).toBe("2026-12-01");
    expect(result.current.xp).toBe(50);
    act(() => result.current.registrarActividad("x#a", true));
    const guardado = JSON.parse(localStorage["cgia-progreso"]);
    expect(guardado.lecciones["c/m1/l1"]).toBe("2026-12-01");
    expect(guardado.actividades["x#a"].xp).toBe(10);
    expect(result.current.xp).toBe(60);
  });

  it("una pestaña que pasó por una página sin progreso (Entrar, 404) no pisa lo que otra guardó mientras tanto", () => {
    let conProgreso = true;
    const { result, rerender } = renderHook(() => useProgreso(), {
      wrapper: ({ children }) => <ProveedorProgreso indice={indice}>{conProgreso && children}</ProveedorProgreso>,
    });
    expect(result.current.xp).toBe(0);
    conProgreso = false; // va a Entrar: nadie escucha el progreso, así que tampoco el evento storage
    rerender();
    act(() => {
      progresoGuardado({ "c/m1/l1": "2026-12-01" }); // la otra pestaña termina una lección
      window.dispatchEvent(new StorageEvent("storage", { key: "cgia-progreso" }));
    });
    conProgreso = true; // regresa a una pantalla con progreso
    rerender();
    expect(result.current.xp).toBe(50);
    act(() => result.current.registrarActividad("x#a", true));
    const guardado = JSON.parse(localStorage["cgia-progreso"]);
    expect(guardado.lecciones["c/m1/l1"]).toBe("2026-12-01");
    expect(guardado.actividades["x#a"].xp).toBe(10);
  });

  it("un cambio de otra clave en otra pestaña no toca el progreso ni la subida de nivel pendiente", () => {
    const { result } = renderHook(() => useProgreso(), { wrapper: envoltorio });
    for (const l of indice["c/m1"]) act(() => result.current.completarLeccion(l));
    const antes = result.current;
    act(() => void window.dispatchEvent(new StorageEvent("storage", { key: "cgia-config" })));
    expect(result.current).toBe(antes);
    act(() => void window.dispatchEvent(new StorageEvent("storage", { key: "cgia-progreso" })));
    expect(result.current.subidaNivel).toBe(2); // releer no cierra el aviso de nivel
  });

  it("useProgreso fuera del proveedor lanza", () => {
    expect(() => renderHook(() => useProgreso())).toThrow();
  });
});

describe("BarraProgreso", () => {
  it("expone aria-valuenow", () => {
    render(<BarraProgreso value={40} etiqueta="Avance" />);
    const barra = screen.getByRole("progressbar", { name: "Avance" });
    expect(barra).toHaveAttribute("aria-valuenow", "40");
    expect(barra).toHaveAttribute("aria-valuemin", "0");
    expect(barra).toHaveAttribute("aria-valuemax", "100");
  });

  it("NaN cuenta como 0 y los extremos se recortan", () => {
    render(<BarraProgreso value={NaN} etiqueta="Vacía" />);
    expect(screen.getByRole("progressbar", { name: "Vacía" })).toHaveAttribute("aria-valuenow", "0");
    render(<BarraProgreso value={140} etiqueta="Llena" />);
    expect(screen.getByRole("progressbar", { name: "Llena" })).toHaveAttribute("aria-valuenow", "100");
  });

  it("exige nombre accesible", () => {
    // @ts-expect-error -- sin etiqueta no compila: una barra sin nombre no se entiende con lector de pantalla
    render(<BarraProgreso value={10} />);
    expect(screen.getByRole("progressbar")).toBeInTheDocument();
  });
});

describe("Encabezado", () => {
  it("muestra logo, nivel/XP, campana, ajustes y perfil", () => {
    render(<Encabezado />, { wrapper: envoltorio });
    expect(screen.getByRole("link", { name: "QUBIT — ir a Mi aprendizaje" })).toHaveAttribute("href", "/tablero");
    expect(screen.getByRole("banner")).toHaveTextContent("Nivel 1 · 0 XP");
    expect(screen.getByText("QUBIT").closest("[aria-hidden=true]")).not.toBeNull();
    expect(screen.getByText("QUBIT")).toHaveClass("hidden", "min-[400px]:block");
    // Con texto grande el logo no se aplasta y el nombre no se comprime bajo la píldora.
    expect(screen.getByRole("banner").querySelector("img")).toHaveClass("shrink-0");
    expect(screen.getByText("QUBIT").parentElement).not.toHaveClass("min-w-0");
    expect(screen.getByText("TecNM · Plataforma Educativa")).toHaveClass("hidden", "sm:block", "uppercase");
    expect(screen.getByRole("button", { name: "Notificaciones" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /cambiar a tema/i })).toBeNull();
    expect(screen.getByRole("button", { name: "Ajustes" })).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByRole("button", { name: "Perfil" })).toHaveAttribute("aria-expanded", "false");
  });
});
