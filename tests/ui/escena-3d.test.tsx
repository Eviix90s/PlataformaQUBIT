import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Escena3D, { TOPE_VISOR, VISOR_SPLINE } from "@/components/escena-3d";
import Robot2D from "@/components/robot-2d";
import { Presentacion, Splash } from "@/components/presentacion";
import { guardarConfig } from "@/lib/config";
import { entorno } from "./entorno";

const props = {
  escena: "https://prod.spline.design/KDXak0DlKqjUwmwM/scene.splinecode",
  respaldo: "/img/respaldo.svg",
  alt: "Escena de prueba",
};
const scriptsVisor = () => document.querySelectorAll(`script[src="${VISOR_SPLINE}"]`);

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  scriptsVisor().forEach((s) => s.remove());
  delete (navigator as { connection?: unknown }).connection;
  delete (navigator as { deviceMemory?: unknown }).deviceMemory;
});

/** Celular: memoria y ahorro de datos (Safari y Firefox no exponen deviceMemory). */
function telefono({ ahorro = false, memoria }: { ahorro?: boolean; memoria?: number } = {}) {
  entorno({ ancho: 375 });
  Object.defineProperty(navigator, "connection", { value: { saveData: ahorro }, configurable: true });
  if (memoria !== undefined) Object.defineProperty(navigator, "deviceMemory", { value: memoria, configurable: true });
}

/** Como el visor real: crea su shadow DOM (lienzo + insignia), guarda la app del runtime en _spline y avisa load-complete. */
function cargarVisor() {
  const visor = document.querySelector("spline-viewer") as HTMLElement & { _spline?: unknown };
  const app = { stop: vi.fn(), play: vi.fn() };
  visor._spline = app;
  const sombra = visor.attachShadow({ mode: "open" });
  sombra.innerHTML = '<canvas></canvas><a id="logo" href="https://spline.design/"></a>';
  act(() => void visor.dispatchEvent(new Event("load-complete")));
  return { sombra, app };
}

describe("Escena3D", () => {
  it("con movimiento reducido el robot 3D igual carga y, al cargar, se queda congelado", () => {
    entorno({ reducido: true });
    render(<Escena3D {...props} />);
    expect(scriptsVisor()).toHaveLength(1);
    const { app } = cargarVisor();
    expect(app.stop).toHaveBeenCalledTimes(1);
    expect(app.play).not.toHaveBeenCalled();
    expect(document.querySelector("spline-viewer")).not.toBeNull();
  });

  it("con ancho 375 y sin movil muestra la imagen", () => {
    entorno({ ancho: 375 });
    render(<Escena3D {...props} />);
    expect(screen.getByRole("img", { name: props.alt })).toHaveAttribute("src", props.respaldo);
    expect(scriptsVisor()).toHaveLength(0);
  });

  it("con flotar la imagen de respaldo lleva la clase de flotación; sin flotar, no", () => {
    entorno({ ancho: 375 });
    const { rerender } = render(<Escena3D {...props} flotar />);
    expect(screen.getByRole("img", { name: props.alt })).toHaveClass("flotar");
    rerender(<Escena3D {...props} />);
    expect(screen.getByRole("img", { name: props.alt })).not.toHaveClass("flotar");
  });

  it("pausar congela el robot y reanudar lo mueve, sin quitar el visor", () => {
    entorno();
    guardarConfig({ animaciones: false });
    render(<Escena3D {...props} />);
    expect(scriptsVisor()).toHaveLength(1); // con las animaciones apagadas también se descarga
    const { app } = cargarVisor();
    expect(app.stop).toHaveBeenCalledTimes(1);
    act(() => void guardarConfig({ animaciones: true }));
    expect(app.play).toHaveBeenCalledTimes(1);
    act(() => void guardarConfig({ animaciones: false }));
    expect(app.stop).toHaveBeenCalledTimes(2);
    expect(document.querySelector("spline-viewer")).not.toBeNull();
    expect(screen.queryByRole("img", { name: props.alt })).toBeNull(); // el lienzo lleva el alt dentro del shadow DOM
  });

  it("en escritorio con movimiento carga el visor una sola vez", () => {
    entorno();
    render(<Escena3D {...props} />);
    render(<Escena3D {...props} />);
    expect(scriptsVisor()).toHaveLength(1);
    expect(scriptsVisor()[0]).toHaveAttribute("type", "module");
    expect(scriptsVisor()[0].getAttribute("src")).toContain("@splinetool/viewer@2.0.225/");
    expect(document.querySelector("spline-viewer")).toHaveAttribute("url", props.escena);
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("si el script del visor falla, cambia a la imagen", () => {
    entorno();
    render(<Escena3D {...props} />);
    act(() => void scriptsVisor()[0].dispatchEvent(new Event("error")));
    expect(screen.getByRole("img", { name: props.alt })).toBeInTheDocument();
    expect(document.querySelector("spline-viewer")).toBeNull();
  });

  it(`sin load-complete en ${TOPE_VISOR} ms cambia a la imagen`, () => {
    vi.useFakeTimers();
    entorno();
    render(<Escena3D {...props} />);
    act(() => void vi.advanceTimersByTime(TOPE_VISOR - 1));
    expect(document.querySelector("spline-viewer")).not.toBeNull();
    act(() => void vi.advanceTimersByTime(1));
    expect(screen.getByRole("img", { name: props.alt })).toBeInTheDocument();
    expect(document.querySelector("spline-viewer")).toBeNull();
  });

  it("con load-complete a tiempo conserva el visor y deja la insignia clicable", () => {
    vi.useFakeTimers();
    entorno();
    render(<Escena3D {...props} />);
    const { sombra, app } = cargarVisor();
    act(() => void vi.advanceTimersByTime(TOPE_VISOR));
    expect(document.querySelector("spline-viewer")).not.toBeNull();
    expect(sombra.querySelector("style")?.textContent).toContain("#logo{pointer-events:auto}");
    expect(app.play).toHaveBeenCalled(); // con movimiento, la escena corre
  });

  it("árbol accesible válido: inerte mientras carga; al cargar, lienzo con alt e insignia con nombre (sin aria-hidden con enlace)", () => {
    entorno();
    render(<Escena3D {...props} />);
    const visor = document.querySelector("spline-viewer") as HTMLElement;
    expect(visor).not.toHaveAttribute("aria-hidden");
    expect(visor).toHaveAttribute("inert"); // la insignia aún no es enfocable ni visible
    const { sombra } = cargarVisor();
    expect(visor).not.toHaveAttribute("inert");
    expect(visor).not.toHaveAttribute("aria-hidden");
    expect(sombra.querySelector("canvas")).toHaveAttribute("role", "img");
    expect(sombra.querySelector("canvas")).toHaveAttribute("aria-label", props.alt);
    expect(sombra.querySelector("#logo")).toHaveAttribute("aria-label", "Built with Spline");
  });

  it("si el visor falla, el splash se levanta sin esperar el tope de 4 s", () => {
    vi.useFakeTimers();
    entorno();
    const { container } = render(
      <Presentacion>
        <Splash />
        <Escena3D {...props} />
      </Presentacion>,
    );
    act(() => void scriptsVisor()[0].dispatchEvent(new Event("error")));
    act(() => void vi.advanceTimersByTime(1000)); // tope de fuentes 700 ms + 120 ms tras la escena
    expect(container.querySelector(".splash")).toHaveClass("splash-fuera");
  });

  it("el splash espera al robot: se levanta al cargar la escena", () => {
    vi.useFakeTimers();
    entorno();
    const { container } = render(
      <Presentacion>
        <Splash />
        <Escena3D {...props} />
      </Presentacion>,
    );
    act(() => void vi.advanceTimersByTime(1000));
    expect(container.querySelector(".splash")).not.toHaveClass("splash-fuera"); // fuentes listas, robot no
    cargarVisor();
    act(() => void vi.advanceTimersByTime(200));
    expect(container.querySelector(".splash")).toHaveClass("splash-fuera");
  });

  it("respaldo en línea (elemento): se envuelve con role img y el alt", () => {
    entorno({ ancho: 375 });
    render(<Escena3D {...props} respaldo={<svg data-testid="robot" />} flotar />);
    const figura = screen.getByRole("img", { name: props.alt });
    expect(figura).toContainElement(screen.getByTestId("robot"));
    expect(figura).toHaveClass("flotar");
    expect(figura.className).not.toMatch(/\s{2}|^\s|\s$/);
  });

  it("el splash muestra el ícono de QUBIT con tres puntos de carga, sin video", () => {
    entorno();
    const { container } = render(<Splash />);
    expect(container.querySelector("img.splash-logo")).not.toBeNull();
    expect(container.querySelectorAll(".splash-puntos span")).toHaveLength(3);
    expect(container.querySelector("video")).toBeNull();
  });
});

describe("Escena3D movil (celular: 3D automático)", () => {
  it("celular capaz: el visor carga solo, sin tocar nada", () => {
    telefono(); // sin deviceMemory, como Safari
    render(<Escena3D {...props} movil />);
    expect(scriptsVisor()).toHaveLength(1);
    expect(document.querySelector("spline-viewer")).toHaveAttribute("url", props.escena);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it.each([
    ["ahorro de datos", { ahorro: true, memoria: 8 }],
    ["menos de 4 GB", { memoria: 2 }],
  ])("con %s no carga el visor; se queda la imagen", (_, opciones) => {
    telefono(opciones);
    render(<Escena3D {...props} movil />);
    expect(scriptsVisor()).toHaveLength(0);
    expect(screen.getByRole("img", { name: props.alt })).toBeInTheDocument();
  });

  it("sin movil, en celular: solo imagen", () => {
    telefono({ memoria: 8 });
    render(<Escena3D {...props} />);
    expect(scriptsVisor()).toHaveLength(0);
  });

  it("con el 3D cargado en celular, toques y arrastres se reenvían al lienzo: el robot mira hacia el dedo", () => {
    telefono();
    render(<Escena3D {...props} movil />);
    const canvas = cargarVisor().sombra.querySelector("canvas")!;
    const vistos: string[] = [];
    canvas.addEventListener("mousemove", (e) => vistos.push(`mousemove ${e.clientX},${e.clientY}`));
    canvas.addEventListener("pointermove", (e) => vistos.push(`${(e as PointerEvent).pointerType} ${e.clientX},${e.clientY}`));
    fireEvent.pointerDown(document.body, { clientX: 40, clientY: 50, pointerType: "touch" });
    fireEvent.pointerMove(document.body, { clientX: 60, clientY: 70, pointerType: "touch" });
    expect(vistos).toEqual(["mousemove 40,50", "mouse 40,50", "mousemove 60,70", "mouse 60,70"]);
  });
});

describe("Robot2D", () => {
  it("los ojos miran hacia el último toque o puntero; con animaciones apagadas vuelven al centro y no se mueven", () => {
    const cuadros: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => cuadros.push(f));
    vi.stubGlobal("cancelAnimationFrame", () => {});
    const pintar = () => act(() => cuadros.splice(0).forEach((f) => f(0)));
    entorno({ ancho: 375 });
    const { container } = render(<Robot2D />);
    const mirada = container.querySelector<SVGGElement>(".robot-mirada")!;
    expect(mirada.style.transform).toBe("");

    fireEvent.pointerDown(window, { clientX: 300, clientY: 0 });
    pintar();
    expect(mirada.style.transform).toBe("translate(10px, 0px)"); // hasta 10 unidades del dibujo

    act(() => void guardarConfig({ animaciones: false }));
    expect(mirada.style.transform).toBe("");
    fireEvent.pointerMove(window, { clientX: 0, clientY: 300 });
    pintar();
    expect(mirada.style.transform).toBe("");
  });

  it("desde 768 px los ojos no siguen al puntero (el robot 2D es el respaldo de escritorio)", () => {
    vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => void f(0));
    entorno({ ancho: 1024 });
    const { container } = render(<Robot2D />);
    fireEvent.pointerMove(window, { clientX: 300, clientY: 0 });
    expect(container.querySelector<SVGGElement>(".robot-mirada")!.style.transform).toBe("");
  });
});
