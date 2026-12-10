import { describe, expect, it, vi } from "vitest";
import { CONFIG_DEFECTO, SCRIPT_CONFIG, guardarConfig, leerConfig } from "@/lib/config";

describe("config", () => {
  it("sin datos devuelve los valores por defecto", () => {
    expect(leerConfig()).toEqual(CONFIG_DEFECTO);
  });

  it("el tema por defecto es claro", () => {
    expect(CONFIG_DEFECTO.tema).toBe("claro");
  });

  it("JSON corrupto devuelve los valores por defecto", () => {
    localStorage.setItem("cgia-config", "{no es json");
    expect(leerConfig()).toEqual(CONFIG_DEFECTO);
  });

  it("mezcla un objeto parcial guardado con los defectos", () => {
    localStorage.setItem("cgia-config", JSON.stringify({ tema: "claro" }));
    expect(leerConfig()).toEqual({ ...CONFIG_DEFECTO, tema: "claro" });
  });

  it("guardarConfig mezcla con lo guardado y persiste", () => {
    guardarConfig({ texto: "grande" });
    const r = guardarConfig({ tema: "claro" });
    expect(r).toEqual({ ...CONFIG_DEFECTO, texto: "grande", tema: "claro" });
    expect(JSON.parse(localStorage["cgia-config"])).toEqual(r);
  });

  it("guardarConfig no lanza si el almacenamiento falla", () => {
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("cuota");
    });
    expect(guardarConfig({ animaciones: false })).toEqual({ ...CONFIG_DEFECTO, animaciones: false });
    spy.mockRestore();
  });

  it("la vista por defecto es cuadricula y se lee la guardada", () => {
    expect(leerConfig().vista).toBe("cuadricula");
    localStorage.setItem("cgia-config", JSON.stringify({ vista: "lista" }));
    expect(leerConfig().vista).toBe("lista");
    expect(guardarConfig({ vista: "cuadricula" }).vista).toBe("cuadricula");
  });

  it("una vista inválida vuelve a cuadricula", () => {
    localStorage.setItem("cgia-config", JSON.stringify({ vista: "mosaico" }));
    expect(leerConfig().vista).toBe("cuadricula");
  });

  it("valores inválidos vuelven al defecto campo por campo", () => {
    localStorage.setItem("cgia-config", JSON.stringify({ tema: "azul", texto: "enorme", animaciones: "no" }));
    expect(leerConfig()).toEqual(CONFIG_DEFECTO);
    localStorage.setItem("cgia-config", JSON.stringify({ tema: "claro", texto: 3, animaciones: false }));
    expect(leerConfig()).toEqual({ ...CONFIG_DEFECTO, animaciones: false });
  });

  it("un arreglo, null o claves desconocidas no se cuelan", () => {
    localStorage.setItem("cgia-config", "[1,2]");
    expect(leerConfig()).toEqual(CONFIG_DEFECTO);
    localStorage.setItem("cgia-config", "null");
    expect(leerConfig()).toEqual(CONFIG_DEFECTO);
    localStorage.setItem("cgia-config", JSON.stringify({ texto: "grande", extra: 1 }));
    expect(leerConfig()).toEqual({ ...CONFIG_DEFECTO, texto: "grande" });
  });
});

describe("SCRIPT_CONFIG (antes de pintar)", () => {
  const correr = () => new Function(SCRIPT_CONFIG)();
  const html = document.documentElement;

  it("aplica el tamaño de texto guardado y conserva el tema claro", () => {
    localStorage.setItem("cgia-config", JSON.stringify({ tema: "claro", texto: "muy-grande" }));
    correr();
    expect(html.classList.contains("light")).toBe(true);
    expect(html.dataset.texto).toBe("muy-grande");
  });

  it("quita light si el tema guardado es oscuro", () => {
    localStorage.setItem("cgia-config", JSON.stringify({ tema: "oscuro" }));
    expect(html.classList.contains("light")).toBe(true);
    correr();
    expect(html.classList.contains("light")).toBe(false);
  });

  it("ignora un tamaño inválido y no lanza con JSON roto o sin datos", () => {
    localStorage.setItem("cgia-config", JSON.stringify({ texto: "enorme" }));
    correr();
    expect(html.dataset.texto).toBeUndefined();
    localStorage.setItem("cgia-config", "{roto");
    expect(correr).not.toThrow();
    localStorage.clear();
    expect(correr).not.toThrow();
    expect(html.classList.contains("light")).toBe(true);
  });
});
