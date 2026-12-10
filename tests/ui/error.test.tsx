import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import ErrorDePagina from "@/app/error";

it("la página de error está en español, reintenta y enlaza a Mi aprendizaje", async () => {
  const retry = vi.fn();
  render(<ErrorDePagina error={new Error("x")} retry={retry} />);
  expect(screen.getByRole("heading", { level: 1, name: "Algo salió mal" })).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));
  expect(retry).toHaveBeenCalledOnce();
  expect(screen.getByRole("link", { name: "Volver a Mi aprendizaje" })).toHaveAttribute("href", "/tablero");
});
