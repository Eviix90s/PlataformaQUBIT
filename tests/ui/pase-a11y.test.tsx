import { readFileSync } from "node:fs";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import NoEncontrada, { metadata } from "@/app/not-found";

describe("404 en español", () => {
  it("explica el error y ofrece volver a Mi aprendizaje o al inicio", () => {
    render(<NoEncontrada />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("No encontramos esta página");
    expect(screen.getByRole("link", { name: /Mi aprendizaje/ })).toHaveAttribute("href", "/tablero");
    expect(screen.getByRole("link", { name: /inicio/i })).toHaveAttribute("href", "/");
    expect(metadata.title).toMatch(/no encontrada/i);
  });
});

describe("globals.css", () => {
  it("declara color-scheme oscuro por defecto y claro con la clase light (controles y barras nativas)", () => {
    const css = readFileSync("app/globals.css", "utf8");
    expect(css).toMatch(/:root,\s*\.tema-oscuro\s*\{[^}]*color-scheme:\s*dark;/);
    expect(css).toMatch(/:root\.light,\s*\.tema-claro\s*\{[^}]*color-scheme:\s*light;/);
  });

  it("con animaciones apagadas o movimiento reducido el robot 2D de Entrar no parpadea ni pulsa la antena", () => {
    const css = readFileSync("app/globals.css", "utf8");
    expect(css).toMatch(/\[data-quieto\] \.robot-ojos,\s*\[data-quieto\] \.robot-antena,[^{]*\{\s*animation:\s*none;/);
    expect(css).toMatch(/prefers-reduced-motion: reduce\)\s*\{[^@]*\.robot-ojos, \.robot-antena\s*\{\s*animation:\s*none !important;/);
  });

  it("con animaciones apagadas la órbita de Entrar se detiene donde está (no salta al inicio)", () => {
    const css = readFileSync("app/globals.css", "utf8");
    expect(css).toMatch(/\[data-quieto\] \.orbita-icono\s*\{\s*animation-play-state:\s*paused;/);
  });
});
