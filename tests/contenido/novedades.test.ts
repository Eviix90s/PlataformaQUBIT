import { describe, it, expect, afterEach } from "vitest";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { obtenerDestacados, obtenerEventosCurados, obtenerCursosGratis } from "@/lib/novedades/contenido";

const dirs: string[] = [];
function yaml(texto: string): string {
  const d = mkdtempSync(join(tmpdir(), "novedades-"));
  dirs.push(d);
  const f = join(d, "x.yaml");
  writeFileSync(f, texto);
  return f;
}
afterEach(() => { while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true }); });

describe("YAML reales de novedades", () => {
  it("son válidos", () => {
    // Solo que parseen: agregar contenido normal no debe romper el prebuild. Los eventos pueden estar vacíos.
    expect(obtenerDestacados().length).toBeGreaterThan(0);
    expect(obtenerEventosCurados()).toBeInstanceOf(Array);
    expect(obtenerCursosGratis().length).toBeGreaterThan(0);
  });
});

describe("validación", () => {
  it("destacado con tipo inválido nombra el campo", () => {
    const f = yaml(`- { id: a, tipo: noticia, titulo: T, resumen: R, fecha: 2026-12-10 }`);
    expect(() => obtenerDestacados(f)).toThrow(/tipo/);
  });
  it("destacado con resumen > 160 falla", () => {
    const f = yaml(`- { id: a, tipo: aviso, titulo: T, resumen: "${"x".repeat(161)}", fecha: "2026-12-10" }`);
    expect(() => obtenerDestacados(f)).toThrow(/resumen/);
  });
  it("destacado con enlace javascript: o // falla; ruta interna y https pasan", () => {
    const con = (enlace: string) => yaml(`- { id: a, tipo: aviso, titulo: T, resumen: R, fecha: "2026-12-10", enlace: "${enlace}" }`);
    expect(() => obtenerDestacados(con("javascript:alert(1)"))).toThrow(/enlace/);
    expect(() => obtenerDestacados(con("//otro.com"))).toThrow(/enlace/);
    expect(() => obtenerDestacados(con("/\\t/otro.com"))).toThrow(/enlace/); // el navegador quita el tab: //otro.com
    expect(() => obtenerDestacados(con("https://"))).toThrow(/enlace/);
    expect(obtenerDestacados(con("/tablero"))[0].enlace).toBe("/tablero");
    expect(obtenerDestacados(con("https://a.com"))[0].enlace).toBe("https://a.com");
  });
  it("fechas imposibles fallan con el campo y el archivo en el mensaje", () => {
    for (const f of ["2026-13-01", "2026-02-30"]) {
      const d = yaml(`- { id: a, tipo: aviso, titulo: T, resumen: R, fecha: "${f}" }`);
      expect(() => obtenerDestacados(d)).toThrow(/fecha/);
      expect(() => obtenerDestacados(d)).toThrow(/x\.yaml/);
      const e = yaml(`- { titulo: T, enlace: "https://a.com", inicio: "${f}", fechas: "x", lugar: L, organizador: O }`);
      expect(() => obtenerEventosCurados(e)).toThrow(/inicio/);
      expect(() => obtenerEventosCurados(e)).toThrow(/x\.yaml/);
    }
  });
  it("curso con enlace http falla", () => {
    const f = yaml(`- { titulo: T, plataforma: P, idioma: es, enlace: "http://a.com", categoria: ia }`);
    expect(() => obtenerCursosGratis(f)).toThrow(/enlace/);
  });
  it("eventos [] da []", () => {
    expect(obtenerEventosCurados(yaml("[]"))).toEqual([]);
  });
  it("evento curado se convierte en Evento con origen curado", () => {
    const f = yaml(`- { titulo: T, enlace: "https://a.com", inicio: "2026-05-01", fechas: "1 may", lugar: CDMX, organizador: GDG }`);
    expect(obtenerEventosCurados(f)[0]).toMatchObject({ origen: "curado", inicio: "2026-05-01", lugar: "CDMX" });
  });
});

describe("imagen en destacados y eventos", () => {
  const dest = (img: string) => yaml(`- { id: a, tipo: aviso, titulo: T, resumen: R, fecha: "2026-01-01", imagen: "${img}" }`);
  it("destacado acepta ruta local y https, rechaza el resto", () => {
    expect(obtenerDestacados(dest("/novedades/a.webp"))[0].imagen).toBe("/novedades/a.webp");
    expect(obtenerDestacados(dest("https://i.com/a.jpg"))[0].imagen).toBe("https://i.com/a.jpg");
    expect(() => obtenerDestacados(dest("javascript:x"))).toThrow();
  });
  it("evento curado acepta imagen https", () => {
    const f = yaml(`- { titulo: T, enlace: "https://a.com", inicio: "2026-05-01", fechas: "1 may", lugar: CDMX, organizador: GDG, imagen: "https://i.com/a.jpg" }`);
    expect(obtenerEventosCurados(f)[0].imagen).toBe("https://i.com/a.jpg");
  });
});
