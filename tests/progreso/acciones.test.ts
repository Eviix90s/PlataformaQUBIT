import { describe, expect, it } from "vitest";
import {
  completarLeccion, estadoRacha, guardarReflexion, insigniasGanadas, racha, registrarActividad, xpTotal,
} from "@/lib/progreso/acciones";
import { ESTADO_VACIO, type IndiceModulos } from "@/lib/progreso/tipos";

const indice: IndiceModulos = {
  "ia/m1": ["ia/m1/a", "ia/m1/b"],
  "ia/m2": ["ia/m2/a"],
  "linux/m1": ["linux/m1/a"],
};
const hoy = "2026-12-03";
const ok = (id: string, pistasUsadas = 0) => ({ actividadId: id, correcto: true, pistasUsadas, hoy });

describe("registrarActividad", () => {
  it("correcta da 10 XP y no muta la entrada", () => {
    const e = registrarActividad(ESTADO_VACIO, ok("ia/m1/a#1"));
    expect(e.actividades["ia/m1/a#1"]).toEqual({ correcto: true, xp: 10, fecha: hoy });
    expect(e.diasActivos).toEqual([hoy]);
    expect(ESTADO_VACIO.actividades).toEqual({});
  });
  it("repetir correcta no cambia el estado", () => {
    const e1 = registrarActividad(ESTADO_VACIO, ok("x#1"));
    const e2 = registrarActividad(e1, { ...ok("x#1"), hoy: "2026-12-04" });
    expect(e2).toEqual(e1);
  });
  it("pistas reducen XP", () => {
    expect(registrarActividad(ESTADO_VACIO, ok("x#1", 2)).actividades["x#1"].xp).toBe(4);
  });
  it("incorrecto guarda xp 0 y luego correcto da XP", () => {
    const e1 = registrarActividad(ESTADO_VACIO, { ...ok("x#1"), correcto: false });
    expect(e1.actividades["x#1"]).toMatchObject({ correcto: false, xp: 0 });
    const e2 = registrarActividad(e1, ok("x#1"));
    expect(e2.actividades["x#1"]).toMatchObject({ correcto: true, xp: 10 });
  });
  it("dias activos sin repetir y ordenados", () => {
    let e = registrarActividad(ESTADO_VACIO, { ...ok("a#1"), hoy: "2026-12-03" });
    e = registrarActividad(e, { ...ok("a#2"), hoy: "2026-12-01" });
    e = registrarActividad(e, { ...ok("a#3"), hoy: "2026-12-03" });
    expect(e.diasActivos).toEqual(["2026-12-01", "2026-12-03"]);
  });
});

describe("completarLeccion y reflexion", () => {
  it("es idempotente y conserva la fecha original", () => {
    const e1 = completarLeccion(ESTADO_VACIO, "ia/m1/a", "2026-12-01");
    const e2 = completarLeccion(e1, "ia/m1/a", "2026-12-05");
    expect(e2.lecciones["ia/m1/a"]).toBe("2026-12-01");
    expect(e2.diasActivos).toEqual(["2026-12-01"]);
  });
  it("guarda reflexion sin mutar", () => {
    const e = guardarReflexion(ESTADO_VACIO, "x#1", "hola");
    expect(e.reflexiones["x#1"]).toBe("hola");
    expect(ESTADO_VACIO.reflexiones).toEqual({});
  });
});

describe("xpTotal", () => {
  it("2 actividades + 1 leccion = 70; modulo completo suma 100", () => {
    let e = registrarActividad(ESTADO_VACIO, ok("ia/m1/a#1"));
    e = registrarActividad(e, ok("ia/m1/a#2"));
    e = completarLeccion(e, "ia/m1/a", hoy);
    expect(xpTotal(e, indice)).toBe(70);
    e = completarLeccion(e, "ia/m1/b", hoy);
    expect(xpTotal(e, indice)).toBe(20 + 100 + 100);
  });
  it("modulo sin lecciones no cuenta", () => {
    expect(xpTotal(ESTADO_VACIO, { "ia/vacio": [] })).toBe(0);
  });
});

describe("racha", () => {
  it("3 dias seguidos", () => {
    expect(racha(["2026-12-01", "2026-12-02", "2026-12-03"], hoy)).toBe(3);
  });
  it("un día sin estudiar gasta un protector y la racha sigue (el día protegido no suma)", () => {
    expect(racha(["2026-12-01", "2026-12-03"], hoy)).toBe(2);
    expect(estadoRacha(["2026-12-01", "2026-12-03"], hoy)).toMatchObject({ racha: 2, usados: 1, protegidos: ["2026-12-02"] });
  });
  it("3 protectores por mes: la cuarta falta del mes rompe la racha", () => {
    // Estudia el 1; falta 2, 3 y 4 (3 protectores); estudia el 5: la racha vive.
    expect(estadoRacha(["2026-12-01", "2026-12-05"], "2026-12-05")).toMatchObject({ racha: 2, usados: 3, protegidos: ["2026-12-02", "2026-12-03", "2026-12-04"] });
    // Falta también el martes 8 (ya sin protectores): al estudiar el 9 la racha empieza de nuevo.
    expect(estadoRacha(["2026-12-01", "2026-12-05", "2026-12-09"], "2026-12-09")).toMatchObject({ racha: 1, usados: 3 });
  });
  it("sábado y domingo son opcionales: no estudiar no rompe la racha ni gasta protector; estudiar sí suma", () => {
    // Viernes 4 y lunes 7 (sin sábado 5 ni domingo 6): racha de 2, sin protectores gastados.
    expect(estadoRacha(["2026-12-04", "2026-12-07"], "2026-12-07")).toMatchObject({ racha: 2, usados: 0, protegidos: [] });
    // Estudiar el sábado suma.
    expect(racha(["2026-12-04", "2026-12-05", "2026-12-07"], "2026-12-07")).toBe(3);
    // Hoy domingo sin estudiar, con el viernes hecho: la racha sigue.
    expect(racha(["2026-12-04"], "2026-12-06")).toBe(1);
  });
  it("cada mes trae sus 3 protectores y no se gastan cuando no hay racha que cuidar", () => {
    const r = estadoRacha(["2026-11-26", "2026-12-03"], "2026-12-03"); // faltas entre semana: 27 y 30 de nov, 1 y 2 de dic
    expect(r).toMatchObject({ racha: 2, usados: 2, protegidos: ["2026-11-27", "2026-11-30", "2026-12-01", "2026-12-02"] });
    // Tras romperse (4 faltas en diciembre), los días siguientes sin racha no gastan nada más.
    expect(estadoRacha(["2026-12-01"], "2026-12-20")).toMatchObject({ racha: 0, usados: 3, protegidos: ["2026-12-02", "2026-12-03", "2026-12-04"] });
  });
  it("sin hoy pero con ayer sigue contando", () => {
    expect(racha(["2026-12-01", "2026-12-02"], hoy)).toBe(2);
  });
  it("vacia o vieja = 0", () => {
    expect(racha([], hoy)).toBe(0);
    expect(racha(["2026-12-01"], "2026-12-09")).toBe(0); // 7 faltas: más que los 3 protectores
    expect(racha(["fecha-rota"], hoy)).toBe(0);
    // La mejor racha se conserva aunque la actual se haya perdido.
    expect(estadoRacha(["2026-11-02", "2026-11-03", "2026-11-04", "2026-12-03"], hoy)).toMatchObject({ racha: 1, mejor: 3 });
  });
  it("cruza fin de mes", () => {
    expect(racha(["2026-11-30", "2026-12-01"], "2026-12-01")).toBe(2);
  });
});

describe("insigniasGanadas", () => {
  it("vacio no gana nada", () => {
    expect(insigniasGanadas(ESTADO_VACIO, indice, hoy)).toEqual([]);
  });
  it("primera-leccion", () => {
    const e = completarLeccion(ESTADO_VACIO, "ia/m1/a", hoy);
    expect(insigniasGanadas(e, indice, hoy)).toEqual(["primera-leccion"]);
  });
  it("primer-modulo y curso completo", () => {
    let e = completarLeccion(ESTADO_VACIO, "linux/m1/a", hoy);
    expect(insigniasGanadas(e, indice, hoy)).toEqual(["curso-linux", "primer-modulo", "primera-leccion"]);
    e = completarLeccion(e, "ia/m1/a", hoy);
    e = completarLeccion(e, "ia/m1/b", hoy);
    expect(insigniasGanadas(e, indice, hoy)).not.toContain("curso-ia");
    e = completarLeccion(e, "ia/m2/a", hoy);
    expect(insigniasGanadas(e, indice, hoy)).toContain("curso-ia");
  });
  it("racha-3", () => {
    let e = ESTADO_VACIO;
    for (const d of ["2026-12-01", "2026-12-02", "2026-12-03"]) e = registrarActividad(e, { ...ok("x#" + d), hoy: d });
    expect(insigniasGanadas(e, indice, hoy)).toEqual(["racha-3"]);
  });
  it("una insignia de racha ya ganada se conserva al perder la racha; las demás se recalculan", () => {
    const e = { ...ESTADO_VACIO, insignias: ["curso-linux", "racha-3"] };
    expect(insigniasGanadas(e, indice, hoy)).toEqual(["racha-3"]);
  });
});

describe("insigniasGanadas: insignias nuevas", () => {
  const dias = (n: number) => Array.from({ length: n }, (_, i) => `2026-12-${String(3 - i + 20).padStart(2, "0")}`).map((_, i) => new Date(Date.parse(`${hoy}T00:00:00Z`) - i * 86_400_000).toISOString().slice(0, 10)).sort();
  it("cinco-lecciones a la quinta lección, no a la cuarta", () => {
    const lecciones = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`x/m/${i}`, hoy]));
    expect(insigniasGanadas({ ...ESTADO_VACIO, lecciones: lecciones(4) }, indice, hoy)).not.toContain("cinco-lecciones");
    expect(insigniasGanadas({ ...ESTADO_VACIO, lecciones: lecciones(5) }, indice, hoy)).toContain("cinco-lecciones");
  });
  it("diez-aciertos cuenta solo las actividades correctas", () => {
    const actividades = (bien: number, mal: number) =>
      Object.fromEntries(Array.from({ length: bien + mal }, (_, i) => [`a${i}`, { correcto: i < bien, xp: 10, fecha: hoy }]));
    expect(insigniasGanadas({ ...ESTADO_VACIO, actividades: actividades(9, 5) }, indice, hoy)).not.toContain("diez-aciertos");
    expect(insigniasGanadas({ ...ESTADO_VACIO, actividades: actividades(10, 0) }, indice, hoy)).toContain("diez-aciertos");
  });
  it("racha-7 con siete días seguidos; con seis solo racha-3", () => {
    expect(insigniasGanadas({ ...ESTADO_VACIO, diasActivos: dias(6) }, indice, hoy)).toEqual(["racha-3"]);
    expect(insigniasGanadas({ ...ESTADO_VACIO, diasActivos: dias(7) }, indice, hoy)).toEqual(["racha-3", "racha-7"]);
  });
});
