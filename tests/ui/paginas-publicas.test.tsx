import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import Entrar from "@/app/(publico)/page";
import { entorno } from "./entorno";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));

afterEach(() => {
  vi.unstubAllGlobals();
  document.querySelectorAll("script[src*='splinetool']").forEach((s) => s.remove());
});

const animaciones = () => JSON.parse(localStorage["cgia-config"]).animaciones;

// WCAG 2.2.2: rotador, íconos flotantes y escena 3D no terminan solos; Entrar trae su pausa (junto al pie).
describe("Pausar animaciones en Entrar", () => {
  it("el botón pausa todo sin quitar el robot 3D y guarda la preferencia; al volver a pulsarlo, reanuda", async () => {
    entorno(); // escritorio con movimiento: hay escena 3D
    const { container } = render(<Entrar />);
    expect(container.querySelector("spline-viewer")).not.toBeNull();
    const boton = screen.getByRole("button", { name: "Pausar animaciones" });
    expect(boton).toHaveAttribute("aria-pressed", "false");

    await userEvent.click(boton);
    expect(boton).toHaveAttribute("aria-pressed", "true");
    expect(animaciones()).toBe(false);
    expect(container.querySelector("[data-quieto]")).not.toBeNull(); // frena el rotador y los íconos
    expect(container.querySelector("spline-viewer")).not.toBeNull(); // el robot se queda, congelado

    await userEvent.click(boton);
    expect(boton).toHaveAttribute("aria-pressed", "false");
    expect(animaciones()).toBe(true);
    expect(container.querySelector("[data-quieto]")).toBeNull();
    expect(container.querySelector("spline-viewer")).not.toBeNull();
  });

  it("se opera con teclado y arranca pausado si la preferencia ya estaba guardada", async () => {
    entorno();
    localStorage.setItem("cgia-config", JSON.stringify({ animaciones: false }));
    const { container } = render(<Entrar />);
    const boton = screen.getByRole("button", { name: "Pausar animaciones" });
    expect(boton).toHaveAttribute("aria-pressed", "true");
    expect(container.querySelector("[data-quieto]")).not.toBeNull();
    boton.focus();
    await userEvent.keyboard("{Enter}");
    expect(boton).toHaveAttribute("aria-pressed", "false");
    expect(animaciones()).toBe(true);
  });

  it("si otra pestaña apaga las animaciones, esta también se detiene", () => {
    entorno();
    const { container } = render(<Entrar />);
    act(() => {
      localStorage.setItem("cgia-config", JSON.stringify({ animaciones: false }));
      window.dispatchEvent(new StorageEvent("storage", { key: "cgia-config" }));
    });
    expect(container.querySelector("[data-quieto]")).not.toBeNull();
    expect(screen.getByRole("button", { name: "Pausar animaciones" })).toHaveAttribute("aria-pressed", "true");
  });
});

describe("Entrar", () => {
  it("las herramientas del temario giran en órbita como lista con nombre (sin tarjetas de beneficios)", () => {
    entorno();
    render(<Entrar />);
    const lista = screen.getByRole("list", { name: "Herramientas que verás en los cursos" });
    const logos = within(lista).getAllByRole("img");
    expect(logos).toHaveLength(13);
    expect(logos[0]).toHaveAccessibleName("ChatGPT (IA Generativa)");
    expect(logos.at(-1)).toHaveAccessibleName("Hacker (Ciberseguridad)");
    expect(screen.queryByRole("list", { name: "Beneficios de la plataforma" })).toBeNull();
  });

  it("'Continuar como invitado' lleva a /tablero", () => {
    entorno({ ancho: 375 });
    render(<Entrar />);
    expect(screen.getByRole("link", { name: "Continuar como invitado" })).toHaveAttribute("href", "/tablero");
  });

  it("sin cuentas disponibles (sin variables de Supabase) solo ofrece invitado, sin botones muertos", () => {
    entorno({ ancho: 375 });
    render(<Entrar />);
    expect(screen.queryByRole("button", { name: /continuar con google/i })).toBeNull();
    expect(screen.queryByText("Próximamente")).toBeNull();
  });
});
