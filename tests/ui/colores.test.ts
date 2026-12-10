import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("app/globals.css", "utf8");
const bloque = (inicio: RegExp) => css.match(new RegExp(inicio.source + String.raw`\s*\{([^}]*)\}`))?.[1] ?? "";

describe("tokens de color", () => {
  it("tema oscuro: interacción monocroma y logro verde", () => {
    const b = bloque(/:root,\s*\.tema-oscuro/);
    for (const d of ["--accent: #f2f4f8;", "--accent-dim: rgba(242, 244, 248, 0.06);", "--accent-brd: rgba(242, 244, 248, 0.3);", "--on-accent: #0b0c0e;", "--logro: #10b981;", "--on-logro: #0b0c0e;"]) {
      expect(b).toContain(d);
    }
  });

  it("tema claro: interacción monocroma y logro verde", () => {
    const b = bloque(/:root\.light,\s*\.tema-claro/);
    for (const d of ["--accent: #101318;", "--accent-dim: rgba(16, 19, 24, 0.05);", "--accent-brd: rgba(16, 19, 24, 0.3);", "--on-accent: #ffffff;", "--logro: #047857;", "--on-logro: #ffffff;"]) {
      expect(b).toContain(d);
    }
  });

  it("botón principal: blanco en oscuro, verde en claro", () => {
    for (const d of ["--primario: #f2f4f8;", "--on-primario: #0b0c0e;"]) expect(bloque(/:root,\s*\.tema-oscuro/)).toContain(d);
    for (const d of ["--primario: #047857;", "--on-primario: #ffffff;"]) expect(bloque(/:root\.light,\s*\.tema-claro/)).toContain(d);
  });

  it("@theme inline expone logro y primario como utilidades Tailwind", () => {
    const b = bloque(/@theme inline/);
    expect(b).toContain("--color-logro: var(--logro);");
    expect(b).toContain("--color-on-logro: var(--on-logro);");
    expect(b).toContain("--color-primario: var(--primario);");
    expect(b).toContain("--color-on-primario: var(--on-primario);");
  });
});
