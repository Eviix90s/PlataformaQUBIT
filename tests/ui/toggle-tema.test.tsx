import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ToggleTema from "@/components/ui/ToggleTema";

describe("ToggleTema", () => {
  it("sin config, el botón ofrece cambiar a tema oscuro", () => {
    render(<ToggleTema />);
    expect(screen.getByRole("button", { name: /cambiar a tema oscuro/i })).toBeInTheDocument();
  });

  it("cambia a oscuro y lo guarda", async () => {
    render(<ToggleTema />);
    await userEvent.click(screen.getByRole("button", { name: /cambiar a tema oscuro/i }));
    expect(document.documentElement.classList.contains("light")).toBe(false);
    expect(JSON.parse(localStorage["cgia-config"]).tema).toBe("oscuro");
    expect(screen.getByRole("button", { name: /cambiar a tema claro/i })).toBeInTheDocument();
  });

  it("arranca en oscuro si la config guardada lo indica", () => {
    localStorage.setItem("cgia-config", JSON.stringify({ tema: "oscuro" }));
    document.documentElement.classList.remove("light");
    render(<ToggleTema />);
    expect(screen.getByRole("button", { name: /cambiar a tema claro/i })).toBeInTheDocument();
  });

  it("en el servidor se renderiza en claro (tema por defecto)", () => {
    expect(renderToString(<ToggleTema />)).toContain("Cambiar a tema oscuro");
  });
});
