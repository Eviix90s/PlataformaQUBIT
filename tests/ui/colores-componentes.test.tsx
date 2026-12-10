import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Resultado } from "@/components/actividades/comun";
import Insignias from "@/components/progreso/Insignias";
import BarraProgreso from "@/components/ui/BarraProgreso";
import Pildora from "@/components/ui/Pildora";
import { entorno } from "./entorno";

vi.mock("@/lib/progreso/contexto", () => ({ useProgreso: () => ({ estado: { insignias: ["primera-leccion"] } }) }));

beforeEach(() => entorno());

// Regla de color: el verde (logro) es solo progreso y logros; selección y etiquetas usan accent.
describe("colores: verde solo en progreso y logros", () => {
  it("el relleno de BarraProgreso usa bg-logro", () => {
    render(<BarraProgreso value={40} etiqueta="Avance" />);
    expect(screen.getByRole("progressbar").firstElementChild).toHaveClass("bg-logro");
  });

  it("Pildora es neutra y lleva un punto verde", () => {
    render(<Pildora>Disponible</Pildora>);
    const pildora = screen.getByText("Disponible").parentElement!; // el texto va en su propio span
    expect(pildora).not.toHaveClass("border-accent-brd");
    expect(pildora).toHaveClass("border-border", "bg-surface-2", "text-text-2");
    expect(pildora.querySelector('[aria-hidden="true"]')).toHaveClass("bg-logro");
  });

  it("Insignias: la ganada usa text-logro y la bloqueada no", () => {
    render(<Insignias cursos={[]} />);
    const mosaico = (nombre: string) => screen.getByText(nombre).closest("li")!.firstElementChild;
    expect(mosaico("Primera lección")).toHaveClass("text-logro");
    expect(mosaico("Primer módulo")).not.toHaveClass("text-logro");
  });

  it("Resultado: correcto en verde (logro), incorrecto en rojo", () => {
    const { rerender } = render(<Resultado estado="bien" retro="Ok" />);
    expect(screen.getByText("Ok").closest("div[tabindex]")).toHaveClass("bg-logro/10");
    rerender(<Resultado estado="mal" retro="No" />);
    expect(screen.getByText("No").closest("div[tabindex]")).toHaveClass("bg-red/10");
  });
});
