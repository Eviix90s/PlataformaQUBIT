import { beforeEach, describe, expect, it, vi } from "vitest";
import { completarLeccion, racha, registrarActividad, xpTotal } from "@/lib/progreso/acciones";
import { crearAlmacenLocal } from "@/lib/progreso/local";
import { ESTADO_VACIO } from "@/lib/progreso/tipos";

beforeEach(() => localStorage.clear());

describe("crearAlmacenLocal", () => {
  it("sin clave devuelve vacio", () => {
    expect(crearAlmacenLocal().leer()).toEqual(ESTADO_VACIO);
  });
  it("JSON corrupto devuelve vacio", () => {
    localStorage.setItem("cgia-progreso", "{roto");
    expect(crearAlmacenLocal().leer()).toEqual(ESTADO_VACIO);
  });
  it("version incorrecta devuelve vacio", () => {
    localStorage.setItem("cgia-progreso", JSON.stringify({ ...ESTADO_VACIO, version: 2 }));
    expect(crearAlmacenLocal().leer()).toEqual(ESTADO_VACIO);
  });
  it("guarda y lee (recargar conserva)", () => {
    const e = { ...ESTADO_VACIO, lecciones: { "a/b/c": "2026-12-01" } };
    crearAlmacenLocal().guardar(e);
    expect(crearAlmacenLocal().leer()).toEqual(e);
  });
  it("leer devuelve copia, no el mismo objeto", () => {
    const a = crearAlmacenLocal().leer();
    expect(a).not.toBe(ESTADO_VACIO);
    expect(a.actividades).not.toBe(ESTADO_VACIO.actividades);
  });
  it("setItem que lanza no rompe guardar", () => {
    const storage = { getItem: () => null, setItem: () => { throw new Error("cuota"); } } as unknown as Storage;
    expect(() => crearAlmacenLocal(storage).guardar(ESTADO_VACIO)).not.toThrow();
  });
  it("getItem que lanza devuelve vacio", () => {
    const storage = { getItem: vi.fn(() => { throw new Error("bloqueado"); }) } as unknown as Storage;
    expect(crearAlmacenLocal(storage).leer()).toEqual(ESTADO_VACIO);
  });

  it.each([
    ["solo version", { version: 1 }],
    ["diasActivos string", { ...ESTADO_VACIO, diasActivos: "x" }],
    ["diasActivos con no-strings", { ...ESTADO_VACIO, diasActivos: [1] }],
    ["insignias null", { ...ESTADO_VACIO, insignias: null }],
    ["actividades arreglo", { ...ESTADO_VACIO, actividades: [] }],
    ["actividades null", { ...ESTADO_VACIO, actividades: null }],
    ["actividad malformada", { ...ESTADO_VACIO, actividades: { a: null } }],
    ["lecciones con no-string", { ...ESTADO_VACIO, lecciones: { a: 3 } }],
    ["raiz arreglo", []],
  ])("forma invalida (%s) devuelve vacio y las acciones no lanzan", (_n, valor) => {
    localStorage.setItem("cgia-progreso", JSON.stringify(valor));
    const e = crearAlmacenLocal().leer();
    expect(e).toEqual(ESTADO_VACIO);
    expect(() => {
      registrarActividad(e, { actividadId: "a#1", correcto: true, pistasUsadas: 0, hoy: "2026-12-01" });
      completarLeccion(e, "a/b/c", "2026-12-01");
      racha(e.diasActivos, "2026-12-01");
      xpTotal(e, { "a/b": ["a/b/c"] });
    }).not.toThrow();
  });
});

describe("ida y vuelta", () => {
  it("un estado bien formado guardado se lee igual", () => {
    const e = {
      version: 1 as const,
      actividades: { "a#1": { correcto: true, xp: 10, fecha: "2026-12-01" } },
      lecciones: { "a/b/c": "2026-12-01" },
      reflexiones: { "a#r": "texto" },
      diasActivos: ["2026-12-01"],
      insignias: ["primera"],
    };
    const almacen = crearAlmacenLocal();
    almacen.guardar(e);
    expect(almacen.leer()).toEqual(e);
  });
});
