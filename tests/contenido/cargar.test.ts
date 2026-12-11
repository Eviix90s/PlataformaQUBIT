import { describe, it, expect, afterEach } from "vitest";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  obtenerCursos,
  obtenerCurso,
  obtenerLeccion,
  rutasDeLecciones,
  indiceModulos,
  validarContenido,
} from "@/lib/contenido/cargar";
import { TIPOS_ACTIVIDAD, esActividad } from "@/lib/contenido/tipos";

const CURSO = `
id: ia-generativa
titulo: IA
lema: lema
descripcion: desc
estado: activo
objetivos: [uno]
modulos:
  - id: m0
    num: M0
    titulo: Intro
    descripcion: d
    lecciones:
      - { id: m0l1, titulo: Bienvenida, minutos: 3 }
      - { id: m0l2, titulo: Otra, minutos: 4 }
`;
const dirs: string[] = [];
function fixture(leccion?: string, nombre = "m0l1.yaml"): string {
  const raiz = mkdtempSync(join(tmpdir(), "qubit-"));
  dirs.push(raiz);
  mkdirSync(join(raiz, "ia-generativa", "m0"), { recursive: true });
  writeFileSync(join(raiz, "ia-generativa", "curso.yaml"), CURSO);
  if (leccion !== undefined) writeFileSync(join(raiz, "ia-generativa", "m0", nombre), leccion);
  return raiz;
}
afterEach(() => dirs.splice(0).forEach((d) => rmSync(d, { recursive: true, force: true })));

const palabras = (n: number) => Array(n).fill("palabra").join(" ");
const texto = (md: string, id = "t1") => `bloques:\n  - discriminant: texto\n    value: { id: ${id}, markdown: "${md}" }\n`;

describe("contenido real", () => {
  it("todo content/**/*.yaml pasa el esquema", () => {
    expect(() => validarContenido()).not.toThrow();
  });
  it("obtenerCursos devuelve 5 cursos en orden del catálogo, con Primeros pasos al frente", () => {
    expect(obtenerCursos().map((c) => c.id)).toEqual(["primeros-pasos", "ia-generativa", "ciberseguridad", "linux", "automatizacion"]);
  });
  it("IA Generativa tiene M1..M6 (sin la introducción) y Primeros pasos abre con su bienvenida", () => {
    const [pasos, ia] = obtenerCursos();
    expect(ia.modulos.map((m) => m.num)).toEqual(["M1", "M2", "M3", "M4", "M5", "M6"]);
    expect(pasos.modulos.flatMap((m) => m.lecciones.map((x) => x.id))).toEqual(["l1", "l2", "l3", "l4", "l5", "l6", "l7"]);
    const l = obtenerLeccion("primeros-pasos", "m1", "l1");
    expect(l.titulo).toBe("Bienvenida a QUBIT");
    expect(l.minutos).toBe(3);
    expect(l.bloques.map((b) => b.discriminant)).toEqual(["gancho", "texto", "texto", "aula"]);
  });
  it("rutasDeLecciones solo incluye lecciones con archivo", () => {
    expect(rutasDeLecciones()).toEqual([
      { cursoId: "primeros-pasos", moduloId: "m1", leccionId: "l1" },
      { cursoId: "primeros-pasos", moduloId: "m1", leccionId: "l2" },
      { cursoId: "primeros-pasos", moduloId: "m1", leccionId: "l3" },
      { cursoId: "primeros-pasos", moduloId: "m1", leccionId: "l4" },
      { cursoId: "primeros-pasos", moduloId: "m1", leccionId: "l5" },
      { cursoId: "primeros-pasos", moduloId: "m1", leccionId: "l6" },
      { cursoId: "primeros-pasos", moduloId: "m1", leccionId: "l7" },
      { cursoId: "ia-generativa", moduloId: "m1", leccionId: "m1l1" },
      { cursoId: "ia-generativa", moduloId: "m1", leccionId: "m1l2" },
      { cursoId: "ia-generativa", moduloId: "m1", leccionId: "m1l3" },
      { cursoId: "ia-generativa", moduloId: "m1", leccionId: "m1l4" },
      { cursoId: "ia-generativa", moduloId: "m2", leccionId: "m2l1" },
      { cursoId: "ia-generativa", moduloId: "m2", leccionId: "m2l2" },
      { cursoId: "ia-generativa", moduloId: "m2", leccionId: "m2l3" },
      { cursoId: "ia-generativa", moduloId: "m2", leccionId: "m2l4" },
      { cursoId: "ia-generativa", moduloId: "m3", leccionId: "m3l1" },
      { cursoId: "ia-generativa", moduloId: "m3", leccionId: "m3l2" },
      { cursoId: "ia-generativa", moduloId: "m3", leccionId: "m3l3" },
      { cursoId: "ia-generativa", moduloId: "m3", leccionId: "m3l4" },
      { cursoId: "ia-generativa", moduloId: "m4", leccionId: "m4l1" },
      { cursoId: "ia-generativa", moduloId: "m4", leccionId: "m4l2" },
      { cursoId: "ia-generativa", moduloId: "m4", leccionId: "m4l3" },
      { cursoId: "ia-generativa", moduloId: "m4", leccionId: "m4l4" },
      { cursoId: "ia-generativa", moduloId: "m5", leccionId: "m5l1" },
      { cursoId: "ia-generativa", moduloId: "m5", leccionId: "m5l2" },
      { cursoId: "ia-generativa", moduloId: "m5", leccionId: "m5l3" },
      { cursoId: "ia-generativa", moduloId: "m5", leccionId: "m5l4" },
      { cursoId: "ia-generativa", moduloId: "m6", leccionId: "m6l1" },
      { cursoId: "ia-generativa", moduloId: "m6", leccionId: "m6l2" },
      { cursoId: "ia-generativa", moduloId: "m6", leccionId: "m6l3" },
    ]);
  });
  it("el recorrido de Primeros pasos (l4 + l5) usa cada tipo de actividad una vez, 5 y 5, con las pesadas separadas", () => {
    const [l2, l3] = ["l4", "l5"].map((id) => obtenerLeccion("primeros-pasos", "m1", id));
    expect([l2.titulo, l3.titulo]).toEqual(["Cómo es una lección (1 de 2)", "Cómo es una lección (2 de 2)"]);
    const [a2, a3] = [l2, l3].map((l) => l.bloques.map((b) => b.discriminant).filter(esActividad));
    expect([a2.length, a3.length]).toEqual([5, 5]);
    expect([...a2, ...a3].sort()).toEqual([...TIPOS_ACTIVIDAD].sort());
    // dnd-kit (ordenar, relacionar) y las simulaciones más grandes (phishing, terminal) no comparten lección
    expect(a2.includes("ordenar") !== a2.includes("relacionar")).toBe(true);
    expect(a2.includes("phishing") !== a2.includes("terminal")).toBe(true);
    for (const l of [l2, l3]) {
      expect(l.minutos).toBeLessThanOrEqual(10); // microaprendizaje
      expect(l.bloques[0].discriminant).toBe("gancho");
      expect(l.bloques.at(-1)!.discriminant).toBe("aula");
      expect(JSON.stringify(l.bloques)).not.toMatch(/constancia|certificad|diploma/i); // sin promesas de documentos oficiales
    }
  });
  it("cada lección sigue el formato", () => {
    const rutas = rutasDeLecciones();
    expect(rutas.length).toBeGreaterThan(0);
    for (const { cursoId, moduloId, leccionId } of rutas) {
      const { bloques } = obtenerLeccion(cursoId, moduloId, leccionId);
      const tipos = bloques.map((b) => b.discriminant as string);
      const actividades = tipos.filter((t) => !["texto", "gancho", "aula", "video", "imagen"].includes(t));
      expect([leccionId, tipos[0]]).toEqual([leccionId, "gancho"]);
      expect([leccionId, tipos.at(-1)]).toEqual([leccionId, "aula"]);
      const pasos = cursoId === "primeros-pasos";
      // la bienvenida de Primeros pasos no lleva actividades
      if (!(pasos && leccionId === "l1")) expect(actividades.length, `${cursoId}/${moduloId}/${leccionId}`).toBeGreaterThanOrEqual(2);
      // el recorrido de Primeros pasos usa phishing y terminal a propósito
      if (!pasos) expect(actividades, leccionId).not.toContain("phishing");
      if (!pasos) expect(actividades, leccionId).not.toContain("terminal");
      // las capturas son archivos de public/primeros-pasos/ y llevan descripción
      for (const b of bloques) if (b.discriminant === "imagen") expect(b.value.src, leccionId).toMatch(/^\/primeros-pasos\/[\w-]+\.webp$/);
      expect(JSON.stringify(bloques), leccionId).not.toMatch(/constancia|certificad|diploma/i);
    }
  });
  it("indiceModulos lista las lecciones de cada módulo", () => {
    expect(indiceModulos()["ia-generativa/m1"]).toEqual([
      "ia-generativa/m1/m1l1", "ia-generativa/m1/m1l2", "ia-generativa/m1/m1l3", "ia-generativa/m1/m1l4",
    ]);
  });
});

describe("validación con mensaje que nombra el archivo", () => {
  it("acepta texto de 150 palabras y rechaza 151 nombrando el archivo", () => {
    expect(obtenerLeccion("ia-generativa", "m0", "m0l1", fixture(texto(palabras(150)))).bloques).toHaveLength(1);
    const raiz = fixture(texto(palabras(151)));
    expect(() => obtenerLeccion("ia-generativa", "m0", "m0l1", raiz)).toThrow(/m0l1\.yaml/);
    expect(() => obtenerLeccion("ia-generativa", "m0", "m0l1", raiz)).toThrow(/150/);
  });
  it("ids de bloque repetidos fallan", () => {
    const y = texto("a") + `  - discriminant: reflexion\n    value: { id: t1, pregunta: "¿?" }\n`;
    expect(() => obtenerLeccion("ia-generativa", "m0", "m0l1", fixture(y))).toThrow(/m0l1\.yaml[\s\S]*repetido[\s\S]*t1/);
  });
  it("opcionMultiple sin opción correcta falla", () => {
    const y = `bloques:
  - discriminant: opcionMultiple
    value:
      id: q1
      pregunta: "¿?"
      opciones:
        - { texto: a, correcta: false, retro: x }
        - { texto: b, correcta: false, retro: y }
`;
    expect(() => obtenerLeccion("ia-generativa", "m0", "m0l1", fixture(y))).toThrow(/m0l1\.yaml/);
  });
  it("video con URL que no es https falla nombrando el archivo", () => {
    const y = `bloques:
  - discriminant: video
    value: { id: v1, titulo: t, url: "javascript:alert(1)" }
`;
    expect(() => obtenerLeccion("ia-generativa", "m0", "m0l1", fixture(y))).toThrow(/m0l1\.yaml[\s\S]*url/);
  });
  it("falta un campo requerido: el mensaje nombra el archivo", () => {
    const y = `bloques:\n  - discriminant: gancho\n    value: { id: g1 }\n`;
    expect(() => obtenerLeccion("ia-generativa", "m0", "m0l1", fixture(y))).toThrow(/m0l1\.yaml/);
  });
  it("lección sin entrada en curso.yaml (huérfana) falla nombrando el archivo", () => {
    const raiz = fixture(texto("a"), "m0l9.yaml");
    expect(() => validarContenido(raiz)).toThrow(/m0l9\.yaml/);
    expect(() => obtenerLeccion("ia-generativa", "m0", "m0l9", raiz)).toThrow(/m0l9\.yaml/);
  });
  describe("completar: cada [[respuesta]] debe estar en opciones (si no, nunca se podría resolver)", () => {
    const completar = (texto: string, opciones: string) =>
      `bloques:
  - discriminant: completar
    value: { id: c1, texto: "${texto}", opciones: ${opciones}, retro: r }
`;
    it("respuesta ausente o con otras mayúsculas falla en validarContenido nombrando archivo, campo y respuesta", () => {
      expect(() => validarContenido(fixture(completar("Un [[prompt]] claro", "[texto, imagen]")))).toThrow(
        /m0l1\.yaml[\s\S]*completar "c1": la respuesta "prompt" no está en opciones/,
      );
      expect(() => validarContenido(fixture(completar("Un [[prompt]] claro", "[Prompt]")))).toThrow(/la respuesta "prompt" no está en opciones/);
    });
    it("menos opciones que huecos con la misma respuesta falla", () => {
      expect(() => validarContenido(fixture(completar("[[IA]] y [[IA]]", "[IA]")))).toThrow(/la respuesta "IA" no está en opciones/);
    });
    it("se compara sin espacios sobrantes, igual que al calificar", () => {
      const y = completar("La IA [[ genera ]] texto", "[' genera', borra]");
      expect(obtenerLeccion("ia-generativa", "m0", "m0l1", fixture(y)).bloques).toHaveLength(1);
    });
  });
  it("relacionar con textos repetidos en un lado falla nombrando el bloque (se califica por posición)", () => {
    const relacionar = (pares: string) =>
      `bloques:
  - discriminant: relacionar
    value: { id: r1, instruccion: i, retro: r, pares: ${pares} }
`;
    expect(() => validarContenido(fixture(relacionar("[{izquierda: A, derecha: x}, {izquierda: ' A', derecha: y}]")))).toThrow(
      /m0l1\.yaml[\s\S]*relacionar "r1": izquierda repetida "A"/,
    );
    expect(() => validarContenido(fixture(relacionar("[{izquierda: A, derecha: x}, {izquierda: B, derecha: x}]")))).toThrow(
      /relacionar "r1": derecha repetida "x"/,
    );
    expect(() => obtenerLeccion("ia-generativa", "m0", "m0l1", fixture(relacionar("[{izquierda: A, derecha: x}, {izquierda: B, derecha: y}]")))).not.toThrow();
  });
  it("phishing: un correo de phishing sin senales falla nombrando archivo, bloque y asunto", () => {
    const phishing = (esPhishing: boolean, senales: string) =>
      `bloques:
  - discriminant: phishing
    value:
      id: p1
      correos:
        - { remitente: a, asunto: Urgente, cuerpo: c, esPhishing: ${esPhishing}, senales: ${senales} }
`;
    expect(() => validarContenido(fixture(phishing(true, "[]")))).toThrow(
      /m0l1\.yaml[\s\S]*phishing "p1": el correo "Urgente" es phishing y no tiene senales/,
    );
    expect(() => obtenerLeccion("ia-generativa", "m0", "m0l1", fixture(phishing(true, "[dominio raro]")))).not.toThrow();
    expect(() => obtenerLeccion("ia-generativa", "m0", "m0l1", fixture(phishing(false, "[]")))).not.toThrow();
  });
  it("terminal sin pasos o con un comando vacío falla nombrando el archivo", () => {
    const terminal = (pasos: string) =>
      `bloques:
  - discriminant: terminal
    value: { id: t1, objetivo: o, pasos: ${pasos} }
`;
    expect(() => validarContenido(fixture(terminal("[]")))).toThrow(/m0l1\.yaml[\s\S]*pasos/);
    expect(() => validarContenido(fixture(terminal("[{comando: '   ', salida: '', pista: p}]")))).toThrow(
      /m0l1\.yaml[\s\S]*terminal "t1": el paso 1 no tiene comando/,
    );
    expect(() => obtenerLeccion("ia-generativa", "m0", "m0l1", fixture(terminal("[{comando: ls, salida: '', pista: p}]")))).not.toThrow();
  });
  it("rutasDeLecciones del fixture omite la lección sin archivo", () => {
    expect(rutasDeLecciones(fixture(texto("a")))).toEqual([{ cursoId: "ia-generativa", moduloId: "m0", leccionId: "m0l1" }]);
  });
});

describe("curso.yaml y YAML roto", () => {
  const conCurso = (cur: string) => {
    const raiz = fixture();
    writeFileSync(join(raiz, "ia-generativa", "curso.yaml"), cur);
    return raiz;
  };
  it("YAML con sintaxis rota nombra el archivo", () => {
    const raiz = fixture("bloques: [\n  - {");
    expect(() => obtenerLeccion("ia-generativa", "m0", "m0l1", raiz)).toThrow(/Contenido inválido en .*m0l1\.yaml/);
  });
  it("ids de lección repetidos en un módulo fallan nombrando el archivo", () => {
    const raiz = conCurso(CURSO.replace("m0l2", "m0l1"));
    expect(() => obtenerCurso("ia-generativa", raiz)).toThrow(/curso\.yaml[\s\S]*lección repetido/);
  });
  it("ids de módulo repetidos fallan nombrando el archivo", () => {
    const dup = CURSO + `  - id: m0
    num: M0
    titulo: Otro
    descripcion: d
    lecciones: []
`;
    expect(() => obtenerCurso("ia-generativa", conCurso(dup))).toThrow(/curso\.yaml[\s\S]*módulo repetido/);
  });
  it("curso.yaml cuyo id difiere de su carpeta falla nombrando el archivo", () => {
    const raiz = conCurso(CURSO.replace("id: ia-generativa", "id: linux"));
    expect(() => obtenerCurso("ia-generativa", raiz)).toThrow(/curso\.yaml[\s\S]*no coincide/);
  });
});
