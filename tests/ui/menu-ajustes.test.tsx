import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import MenuAjustes from "@/components/ui/MenuAjustes";

const config = () => JSON.parse(localStorage["cgia-config"]);

describe("Menú del engrane", () => {
  it("abre con el tema actual marcado; Oscuro y Claro cambian el tema al instante y lo guardan", async () => {
    render(<MenuAjustes />);
    const engrane = screen.getByRole("button", { name: "Ajustes" });
    expect(screen.queryByRole("group", { name: "Tema" })).toBeNull();
    await userEvent.click(engrane);
    expect(engrane).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: "Claro" })).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(screen.getByRole("button", { name: "Oscuro" }));
    expect(document.documentElement.classList.contains("light")).toBe(false);
    expect(config().tema).toBe("oscuro");
    expect(screen.getByRole("button", { name: "Oscuro" })).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(screen.getByRole("button", { name: "Claro" }));
    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(config().tema).toBe("claro");
  });

  it("lleva a Ajustes y se cierra con Escape", async () => {
    render(<MenuAjustes />);
    await userEvent.click(screen.getByRole("button", { name: "Ajustes" }));
    expect(screen.getByRole("link", { name: "Ir a Ajustes" })).toHaveAttribute("href", "/ajustes");
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("link", { name: "Ir a Ajustes" })).toBeNull();
  });
});

describe("Menú del perfil", () => {
  it("abre con Modo invitado, lleva a ver y editar el perfil, y Salir va a la página de entrada", async () => {
    const { default: MenuPerfil } = await import("@/components/ui/MenuPerfil");
    render(<MenuPerfil />);
    const boton = screen.getByRole("button", { name: "Perfil" });
    expect(screen.queryByRole("link", { name: "Salir" })).toBeNull();
    await userEvent.click(boton);
    expect(boton).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Modo invitado")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver mi perfil" })).toHaveAttribute("href", "/perfil");
    expect(screen.getByRole("link", { name: "Editar perfil" })).toHaveAttribute("href", "/perfil/editar");
    expect(screen.getByRole("link", { name: "Salir" })).toHaveAttribute("href", "/");
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("link", { name: "Salir" })).toBeNull();
  });

  it("con perfil guardado muestra el nombre con su título y el usuario", async () => {
    localStorage.setItem("cgia-perfil", JSON.stringify({ nombre: "Ana López", titulo: "Dra.", alias: "ana_lopez" }));
    const { default: MenuPerfil } = await import("@/components/ui/MenuPerfil");
    render(<MenuPerfil />);
    await userEvent.click(screen.getByRole("button", { name: "Perfil" }));
    expect(screen.getByText("Dra. Ana López")).toBeInTheDocument();
    expect(screen.getByText("@ana_lopez")).toBeInTheDocument();
  });
});
