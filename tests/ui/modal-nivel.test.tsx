import { act, render, screen, waitFor } from "@testing-library/react";
import { useEffect, useRef } from "react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import ModalNivel from "@/components/celebracion/ModalNivel";
import { entorno } from "./entorno";

const confeti = vi.hoisted(() => vi.fn());
vi.mock("canvas-confetti", () => ({ default: confeti }));
const p = vi.hoisted(() => ({ valor: null as unknown }));
vi.mock("@/lib/progreso/contexto", () => ({ useProgreso: () => p.valor }));

function progreso(subidaNivel: number | null, xp = 420): Mock {
  const cerrarSubidaNivel = vi.fn();
  p.valor = { subidaNivel, xp, cerrarSubidaNivel };
  return cerrarSubidaNivel;
}

const vista = () => (
  <>
    <button type="button">Comprobar</button>
    <ModalNivel />
    <a href="/perfil">Perfil</a>
  </>
);
const seguir = () => screen.getByRole("button", { name: /Seguir aprendiendo/ });

beforeEach(() => {
  entorno();
  confeti.mockClear();
});
afterEach(() => vi.unstubAllGlobals());

describe("ModalNivel", () => {
  it("sin subida de nivel no hay diálogo", () => {
    progreso(null);
    render(vista());
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("con subidaNivel aparece un diálogo modal con su título, foco atrapado y Escape lo cierra", async () => {
    const user = userEvent.setup();
    const cerrar = progreso(3);
    render(vista());
    const dialogo = screen.getByRole("dialog", { name: "¡Subiste al nivel 3!" });
    expect(dialogo).toHaveAttribute("aria-modal", "true");
    expect(dialogo).toHaveAccessibleDescription("420 XP acumulados");
    expect(seguir()).toHaveFocus();
    await user.tab();
    expect(seguir()).toHaveFocus();
    await user.tab({ shift: true });
    expect(seguir()).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(cerrar).toHaveBeenCalledTimes(1);
  });

  it("«Seguir aprendiendo» cierra y el foco regresa a donde estaba", async () => {
    const user = userEvent.setup();
    progreso(null);
    const { rerender } = render(vista());
    screen.getByRole("button", { name: "Comprobar" }).focus();
    const cerrar = progreso(2);
    rerender(vista());
    expect(seguir()).toHaveFocus();
    await user.click(seguir());
    expect(cerrar).toHaveBeenCalledTimes(1);
    progreso(null);
    rerender(vista());
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Comprobar" })).toHaveFocus();
  });

  it("si sube de nivel mientras escribe (p. ej. la reflexión), el aviso espera a que deje el campo", async () => {
    const user = userEvent.setup();
    progreso(null);
    const conCampo = () => (
      <>
        <textarea aria-label="Reflexión" />
        {vista()}
      </>
    );
    const { rerender } = render(conCampo());
    const campo = screen.getByRole("textbox", { name: "Reflexión" });
    await user.click(campo);
    progreso(2);
    rerender(conCampo());
    expect(screen.queryByRole("dialog")).toBeNull(); // no le roba el foco ni las teclas
    await user.keyboard(" y algo más");
    expect(campo).toHaveValue(" y algo más");
    await user.tab(); // sale del campo hacia «Comprobar»
    expect(await screen.findByRole("dialog", { name: "¡Subiste al nivel 2!" })).toBeInTheDocument();
    // Se abre desde un temporizador, fuera de act: findByRole ve el diálogo en el commit, pero el foco lo mueve
    // un efecto pasivo que, si React cede el hilo tras el commit, llega una tarea después.
    await waitFor(() => expect(seguir()).toHaveFocus());
    progreso(null);
    rerender(conCampo());
    expect(screen.getByRole("button", { name: "Comprobar" })).toHaveFocus(); // regresa a donde iba
  });

  // Como Acertijo y Terminal: al resolver, el campo se desactiva o desaparece y el resultado toma el foco en el mismo commit.
  function Actividad({ resuelta, quitar }: { resuelta: boolean; quitar: boolean }) {
    const resultado = useRef<HTMLDivElement>(null);
    useEffect(() => {
      if (resuelta) resultado.current?.focus();
    }, [resuelta]);
    return (
      <>
        {!(resuelta && quitar) && <input aria-label="Tu respuesta" disabled={resuelta} />}
        {resuelta && (
          <div ref={resultado} tabIndex={-1}>
            ¡Correcto!
          </div>
        )}
      </>
    );
  }

  it.each([
    ["se desactiva", false],
    ["desaparece", true],
  ])("si el campo %s y el foco pasa al resultado en el mismo commit, el aviso se abre (no se pierde)", async (_, quitar) => {
    const user = userEvent.setup();
    progreso(null);
    const { rerender } = render(
      <>
        <Actividad resuelta={false} quitar={quitar} />
        <ModalNivel />
      </>,
    );
    await user.click(screen.getByRole("textbox", { name: "Tu respuesta" }));
    const cerrar = progreso(2);
    rerender(
      <>
        <Actividad resuelta quitar={quitar} />
        <ModalNivel />
      </>,
    );
    expect(await screen.findByRole("dialog", { name: "¡Subiste al nivel 2!" })).toBeInTheDocument();
    // Se abre desde un temporizador, fuera de act: findByRole ve el diálogo en el commit, pero el foco lo mueve
    // un efecto pasivo que, si React cede el hilo tras el commit, llega una tarea después.
    await waitFor(() => expect(seguir()).toHaveFocus());
    await user.click(seguir());
    expect(cerrar).toHaveBeenCalledTimes(1);
    progreso(null);
    rerender(
      <>
        <Actividad resuelta quitar={quitar} />
        <ModalNivel />
      </>,
    );
    expect(screen.getByText("¡Correcto!")).toHaveFocus(); // regresa al resultado
  });

  it("una casilla o un botón no son campos de texto: el aviso se abre enseguida", () => {
    progreso(null);
    const conCasilla = () => (
      <>
        <input type="checkbox" aria-label="Animaciones" />
        {vista()}
      </>
    );
    const { rerender } = render(conCasilla());
    screen.getByRole("checkbox", { name: "Animaciones" }).focus();
    progreso(2);
    rerender(conCasilla());
    expect(screen.getByRole("dialog", { name: "¡Subiste al nivel 2!" })).toBeInTheDocument();
    expect(seguir()).toHaveFocus();
  });

  it("con movimiento permitido lanza confeti", async () => {
    progreso(2);
    render(vista());
    await waitFor(() => expect(confeti).toHaveBeenCalled());
  });

  it("con movimiento reducido no llama a confetti", async () => {
    entorno({ reducido: true });
    progreso(2);
    render(vista());
    await act(async () => {}); // da tiempo a una importación diferida
    expect(confeti).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toHaveTextContent("420 XP acumulados");
  });

  it("con animaciones apagadas en cgia-config no llama a confetti", async () => {
    localStorage.setItem("cgia-config", JSON.stringify({ animaciones: false }));
    progreso(2);
    render(vista());
    await act(async () => {});
    expect(confeti).not.toHaveBeenCalled();
  });
});
