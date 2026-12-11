import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import PaginaLeccion, { generateStaticParams } from "@/app/(app)/cursos/[cursoId]/[moduloId]/[leccionId]/page";
import { REGISTRO, type PropsActividad } from "@/components/actividades/registro";
import NavegacionLeccion from "@/components/leccion/NavegacionLeccion";
import { pintarSimples } from "@/components/leccion/BloquesSimples";
import RenderBloques from "@/components/leccion/RenderBloques";
import { rutasDeLecciones } from "@/lib/contenido/cargar";
import { TIPOS_ACTIVIDAD, type Bloque } from "@/lib/contenido/tipos";
import { ESTADO_VACIO, type EstadoProgreso } from "@/lib/progreso/tipos";
import { entorno } from "./entorno";

// Progreso simulado: cada prueba fija estado/listo y espía las acciones.
const p = vi.hoisted(() => ({ valor: null as unknown }));
vi.mock("@/lib/progreso/contexto", () => ({ useProgreso: () => p.valor }));
const nav = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  useRouter: () => ({ push: nav.push }),
}));

type Simulado = { estado: EstadoProgreso; listo: boolean; registrarActividad: Mock; completarLeccion: Mock };
function progreso(estado: Partial<EstadoProgreso> = {}, listo = true): Simulado {
  p.valor = { estado: { ...ESTADO_VACIO, ...estado }, listo, registrarActividad: vi.fn(), completarLeccion: vi.fn() };
  return p.valor as Simulado;
}

const KEY = "ia-generativa/m1/m1l1";
const resueltas = (...ids: string[]) =>
  Object.fromEntries(ids.map((id) => [`${KEY}#${id}`, { correcto: true, xp: 10, fecha: "2026-11-30" }]));

const SIMPLES: Bloque[] = [
  { discriminant: "gancho", value: { id: "g1", pregunta: "¿Cuánto tiempo pierdes en avisos?" } },
  { discriminant: "texto", value: { id: "t1", markdown: "Texto con **negritas** y <b>html crudo</b>." } },
  { discriminant: "aula", value: { id: "a1", idea: "Pruébalo con tu grupo." } },
  { discriminant: "video", value: { id: "v1", titulo: "Qué es un prompt", url: "https://www.youtube-nocookie.com/embed/abc" } },
];
const ACTIVIDADES: Bloque[] = [
  { discriminant: "opcionMultiple", value: { id: "om", pregunta: "¿?", opciones: [{ texto: "a", correcta: true, retro: "r" }] } },
  { discriminant: "verdaderoFalso", value: { id: "vf", tarjetas: [{ afirmacion: "x", verdadera: true, retro: "r" }] } },
  { discriminant: "ordenar", value: { id: "or", instruccion: "i", pasos: ["a", "b"], retro: "r" } },
  { discriminant: "relacionar", value: { id: "re", instruccion: "i", pares: [{ izquierda: "a", derecha: "b" }], retro: "r" } },
  { discriminant: "completar", value: { id: "co", texto: "Hola [[mundo]]", opciones: ["mundo"], retro: "r" } },
  { discriminant: "acertijo", value: { id: "ac", enigma: "e", respuestas: ["r"], pistas: [], retro: "r" } },
  { discriminant: "phishing", value: { id: "ph", correos: [{ remitente: "a", asunto: "b", cuerpo: "c", esPhishing: true, senales: ["s"] }] } },
  { discriminant: "terminal", value: { id: "te", objetivo: "o", pasos: [{ comando: "ls", salida: "", pista: "p" }] } },
  { discriminant: "comparador", value: { id: "cm", pregunta: "¿?", a: { prompt: "a", respuesta: "a" }, b: { prompt: "b", respuesta: "b" }, mejor: "a", retro: "r" } },
  { discriminant: "reflexion", value: { id: "rf", pregunta: "¿?" } },
];
const ids = ACTIVIDADES.map((b) => b.value.id);
// Como la página: los bloques simples llegan ya pintados (servidor) y las actividades salen de REGISTRO.
const bloquesDe = (bloques: Bloque[]) => <RenderBloques leccionKey={KEY} bloques={bloques} simples={pintarSimples(bloques)} />;
const ETIQUETAS = ["Opción múltiple", "Verdadero o falso", "Ordenar", "Relacionar", "Completar", "Acertijo", "Detecta el phishing", "Terminal", "Comparador de prompts", "Reflexión"];

beforeEach(() => entorno()); // las actividades leen sinMovimiento()
// REGISTRO importa cada actividad bajo demanda: se precargan para que el transformador en frío (con los demás archivos
// de prueba en paralelo) no agote el tiempo; las pruebas miden qué se pinta y en qué orden, no esa velocidad.
beforeAll(
  () =>
    Promise.all([
      import("@/components/actividades/OpcionMultiple"),
      import("@/components/actividades/VerdaderoFalso"),
      import("@/components/actividades/Ordenar"),
      import("@/components/actividades/Relacionar"),
      import("@/components/actividades/Completar"),
      import("@/components/actividades/Acertijo"),
      import("@/components/actividades/Phishing"),
      import("@/components/actividades/Terminal"),
      import("@/components/actividades/Comparador"),
      import("@/components/actividades/Reflexion"),
    ]),
  30_000,
);

describe("RenderBloques", () => {
  it("REGISTRO tiene un componente por tipo de actividad; los simples se pintan aparte", () => {
    expect(Object.keys(REGISTRO).sort()).toEqual([...TIPOS_ACTIVIDAD].sort());
    expect(ACTIVIDADES.map((b) => b.discriminant)).toEqual(TIPOS_ACTIVIDAD);
    expect(Object.keys(pintarSimples([...SIMPLES, ...ACTIVIDADES]))).toEqual(SIMPLES.map((b) => b.value.id));
  });

  it("pinta cada bloque en orden: simples ya pintados y cada actividad con su componente real (bajo demanda)", async () => {
    progreso();
    const { container } = render(bloquesDe([...SIMPLES, ...ACTIVIDADES]));
    expect(screen.getByText("¿Cuánto tiempo pierdes en avisos?")).toBeInTheDocument();
    expect(screen.getByText("negritas").tagName).toBe("STRONG");
    expect(container.querySelector("b")).toBeNull(); // sin HTML crudo
    expect(screen.getByText("Pruébalo con tu grupo.")).toBeInTheDocument();
    expect(screen.getByTitle("Qué es un prompt").tagName).toBe("IFRAME");
    await waitFor(() => expect(screen.getAllByText(/^Actividad · /)).toHaveLength(ACTIVIDADES.length));
    // el tipo de cada marco, en el orden de los bloques: cada discriminante usa su propio componente
    expect(screen.getAllByText(/^Actividad · /).map((e) => e.textContent!.replace("Actividad · ", ""))).toEqual(ETIQUETAS);
    expect(container.textContent!.indexOf("Pruébalo con tu grupo.")).toBeLessThan(container.textContent!.indexOf("Actividad · Opción múltiple"));
  });

  it("Markdown: los encabezados bajan un nivel (el h1 es el título) y el HTML crudo se descarta", () => {
    progreso();
    const markdown = ["# Uno", "## Dos", "### Tres", "Texto <b>en negrita</b>."].join("\n\n");
    const { container } = render(bloquesDe([{ discriminant: "texto", value: { id: "t1", markdown } }]));
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
    expect(screen.getByRole("heading", { level: 2, name: "Uno" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "Dos" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 4, name: "Tres" })).toBeInTheDocument();
    expect(container).toHaveTextContent("Texto en negrita.");
    expect(container.textContent).not.toContain("<b>");
  });

  it("cada actividad recibe actividadId, resuelta y alResolver (registra en el progreso)", () => {
    const original = REGISTRO.opcionMultiple;
    REGISTRO.opcionMultiple = ({ actividadId, resuelta, alResolver }: PropsActividad<unknown>) => (
      <button onClick={() => alResolver(true, 1)}>{`${actividadId} ${resuelta}`}</button>
    );
    try {
      const pr = progreso({ actividades: resueltas("om") });
      render(bloquesDe(ACTIVIDADES.slice(0, 1)));
      fireEvent.click(screen.getByRole("button", { name: `${KEY}#om true` }));
      expect(pr.registrarActividad).toHaveBeenCalledWith(`${KEY}#om`, true, 1);
    } finally {
      REGISTRO.opcionMultiple = original;
    }
  });

  it("una actividad solo se vuelve a pintar si cambia lo suyo: no al cargar el progreso ni al resolver otra", () => {
    const originales = { om: REGISTRO.opcionMultiple, vf: REGISTRO.verdaderoFalso };
    const pintados = { om: 0, vf: 0 };
    REGISTRO.opcionMultiple = ({ resuelta }: PropsActividad<unknown>) => <p>{`om ${resuelta} ${++pintados.om}`}</p>;
    REGISTRO.verdaderoFalso = () => <p>{`vf ${++pintados.vf}`}</p>;
    try {
      const pr = progreso({}, false);
      const { rerender } = render(bloquesDe(ACTIVIDADES.slice(0, 2)));
      const otro = (estado: Partial<EstadoProgreso>) => {
        p.valor = { ...pr, estado: { ...ESTADO_VACIO, ...estado }, listo: true }; // mismas acciones, como el proveedor real
        rerender(bloquesDe(ACTIVIDADES.slice(0, 2)));
      };
      otro({ diasActivos: ["2026-11-30"] }); // llegó lo guardado: nada de estas actividades cambió
      expect(pintados).toEqual({ om: 1, vf: 1 });
      otro({ actividades: resueltas("om") });
      expect(pintados).toEqual({ om: 2, vf: 1 });
      expect(screen.getByText("om true 2")).toBeInTheDocument();
    } finally {
      REGISTRO.opcionMultiple = originales.om;
      REGISTRO.verdaderoFalso = originales.vf;
    }
  });

  it("con todas las actividades resueltas llama completarLeccion(leccionKey) una sola vez", () => {
    const pr = progreso({ actividades: resueltas(...ids) });
    const { rerender } = render(bloquesDe([...SIMPLES, ...ACTIVIDADES]));
    rerender(bloquesDe([...SIMPLES, ...ACTIVIDADES]));
    expect(pr.completarLeccion).toHaveBeenCalledTimes(1);
    expect(pr.completarLeccion).toHaveBeenCalledWith(KEY);
    expect(screen.getByRole("progressbar", { name: `Actividades resueltas: 10 de 10` })).toHaveAttribute(
      "aria-valuenow",
      "100",
    );
  });

  it("con alguna actividad pendiente no completa la lección", () => {
    const pr = progreso({ actividades: resueltas(...ids.slice(1)) });
    render(bloquesDe(ACTIVIDADES));
    expect(pr.completarLeccion).not.toHaveBeenCalled();
    expect(screen.getByRole("progressbar", { name: "Actividades resueltas: 9 de 10" })).toHaveAttribute(
      "aria-valuenow",
      "90",
    );
  });

  it("no llama completarLeccion antes de cargar el progreso", () => {
    const pr = progreso({ actividades: resueltas(...ids) }, false);
    render(bloquesDe(ACTIVIDADES));
    expect(pr.completarLeccion).not.toHaveBeenCalled();
  });

  it("al recargar una lección ya completada no la vuelve a completar", () => {
    const pr = progreso({ actividades: resueltas(...ids), lecciones: { [KEY]: "2026-11-29" } });
    render(bloquesDe(ACTIVIDADES));
    expect(pr.completarLeccion).not.toHaveBeenCalled();
    // dnd-kit agrega sus propias regiones vivas: se busca la de la lección.
    expect(screen.getByText(/Completaste esta lección/).closest('[role="status"]')).toBeInTheDocument();
  });

  it("lección sin actividades: 'Terminé esta lección' completa una vez y desaparece", () => {
    const pr = progreso();
    const { rerender } = render(bloquesDe(SIMPLES));
    expect(pr.completarLeccion).not.toHaveBeenCalled(); // no se completa sola
    fireEvent.click(screen.getByRole("button", { name: "Terminé esta lección" }));
    expect(pr.completarLeccion).toHaveBeenCalledTimes(1);
    expect(pr.completarLeccion).toHaveBeenCalledWith(KEY);
    pr.estado = { ...pr.estado, lecciones: { [KEY]: "2026-11-30" } };
    rerender(bloquesDe(SIMPLES));
    expect(screen.queryByRole("button", { name: "Terminé esta lección" })).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("Completaste esta lección");
    expect(pr.completarLeccion).toHaveBeenCalledTimes(1);
  });

  it("sin progreso cargado no muestra 'Terminé esta lección'", () => {
    progreso({}, false);
    render(bloquesDe(SIMPLES));
    expect(screen.queryByRole("button", { name: "Terminé esta lección" })).toBeNull();
  });

  it("video pinta un iframe diferido con title y un enlace de respaldo", () => {
    progreso();
    render(bloquesDe(SIMPLES.slice(3)));
    const iframe = screen.getByTitle("Qué es un prompt");
    expect(iframe.tagName).toBe("IFRAME");
    expect(iframe).toHaveAttribute("loading", "lazy");
    expect(iframe).toHaveAttribute("src", "https://www.youtube-nocookie.com/embed/abc");
    expect(screen.getByRole("link", { name: /Qué es un prompt/ })).toHaveAttribute(
      "href",
      "https://www.youtube-nocookie.com/embed/abc",
    );
  });
});

describe("NavegacionLeccion", () => {
  const props = { leccionKey: KEY, cursoHref: "/cursos/ia-generativa", anterior: "/cursos/a/m1/l0", siguiente: "/cursos/a/m1/l2" };

  it("← y → navegan a la lección anterior y siguiente", () => {
    progreso();
    nav.push.mockClear();
    render(<NavegacionLeccion {...props} />);
    fireEvent.keyDown(document.body, { key: "ArrowRight" });
    expect(nav.push).toHaveBeenLastCalledWith("/cursos/a/m1/l2");
    fireEvent.keyDown(document.body, { key: "ArrowLeft" });
    expect(nav.push).toHaveBeenLastCalledWith("/cursos/a/m1/l0");
  });

  it("← y → se ignoran dentro de un textarea, un input, contenteditable o con modificador", () => {
    progreso();
    nav.push.mockClear();
    render(
      <>
        <NavegacionLeccion {...props} />
        <textarea aria-label="notas" />
        <input aria-label="respuesta" />
        <div contentEditable aria-label="editable" />
      </>,
    );
    fireEvent.keyDown(screen.getByLabelText("notas"), { key: "ArrowRight" });
    fireEvent.keyDown(screen.getByLabelText("respuesta"), { key: "ArrowLeft" });
    fireEvent.keyDown(screen.getByLabelText("editable"), { key: "ArrowRight" });
    fireEvent.keyDown(document.body, { key: "ArrowRight", altKey: true });
    fireEvent.keyDown(document.body, { key: "ArrowLeft", ctrlKey: true });
    expect(nav.push).not.toHaveBeenCalled();
  });

  it("una flecha mantenida (repeat) no salta lecciones", () => {
    progreso();
    nav.push.mockClear();
    render(<NavegacionLeccion {...props} />);
    fireEvent.keyDown(document.body, { key: "ArrowRight", repeat: true });
    fireEvent.keyDown(document.body, { key: "ArrowLeft", repeat: true });
    expect(nav.push).not.toHaveBeenCalled();
  });

  it("con un diálogo modal abierto (p. ej. subida de nivel) ← / → no navegan", () => {
    progreso();
    nav.push.mockClear();
    render(
      <>
        <NavegacionLeccion {...props} />
        <div role="dialog" aria-modal="true" aria-label="¡Subiste al nivel 2!" />
      </>,
    );
    fireEvent.keyDown(document.body, { key: "ArrowRight" });
    fireEvent.keyDown(document.body, { key: "ArrowLeft" });
    expect(nav.push).not.toHaveBeenCalled();
  });

  it("al completar la lección el botón dice 'Siguiente lección'", () => {
    progreso({ lecciones: { [KEY]: "2026-11-30" } });
    render(<NavegacionLeccion {...props} />);
    expect(screen.getByRole("link", { name: /Siguiente lección/ })).toHaveAttribute("href", "/cursos/a/m1/l2");
  });

  it("sin lección anterior, ese lado regresa al curso", () => {
    progreso();
    render(<NavegacionLeccion {...props} anterior={undefined} />);
    expect(screen.getByRole("link", { name: /Volver al curso/ })).toHaveAttribute("href", "/cursos/ia-generativa");
    expect(screen.getByRole("link", { name: /Siguiente/ })).toHaveAttribute("href", "/cursos/a/m1/l2");
  });

  it("sin ninguna vecina, un solo 'Volver al curso' y ← / → van al curso", () => {
    progreso();
    nav.push.mockClear();
    render(<NavegacionLeccion leccionKey={KEY} cursoHref="/cursos/ia-generativa" />);
    const enlaces = within(screen.getByRole("navigation")).getAllByRole("link");
    expect(enlaces).toHaveLength(1);
    expect(enlaces[0]).toHaveTextContent("Volver al curso");
    expect(enlaces[0]).toHaveAttribute("href", "/cursos/ia-generativa");
    fireEvent.keyDown(document.body, { key: "ArrowLeft" });
    fireEvent.keyDown(document.body, { key: "ArrowRight" });
    expect(nav.push.mock.calls).toEqual([["/cursos/ia-generativa"], ["/cursos/ia-generativa"]]);
  });
});

describe("Página de lección", () => {
  const params = (leccionId: string, cursoId = "primeros-pasos", moduloId = "m1") =>
    Promise.resolve({ cursoId, moduloId, leccionId });

  it("generateStaticParams lista las lecciones con archivo", () => {
    expect(generateStaticParams()).toEqual(rutasDeLecciones());
    expect(generateStaticParams()).toContainEqual({ cursoId: "primeros-pasos", moduloId: "m1", leccionId: "l1" });
  });

  it("muestra ruta, título, minutos e índice plegable del módulo", async () => {
    progreso();
    render(await PaginaLeccion({ params: params("l1") }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Bienvenida a QUBIT");
    expect(screen.getByRole("link", { name: "Primeros pasos en QUBIT" })).toHaveAttribute("href", "/cursos/primeros-pasos");
    expect(within(document.querySelector<HTMLElement>("[data-cabecera-leccion]")!).getByText("3 min")).toBeInTheDocument();
    const boton = screen.getByRole("button", { name: /Lecciones del módulo/ });
    expect(boton).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(boton);
    expect(boton).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: /Bienvenida a QUBIT/ })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: /\(1 de 2\)/ })).toHaveAttribute("href", "/cursos/primeros-pasos/m1/l4");
  });

  it("el recorrido de muestra pinta 5 actividades en l4 y 5 en l5, y l4 lleva a l5", async () => {
    for (const [id, parte] of [["l4", "1 de 2"], ["l5", "2 de 2"]]) {
      progreso();
      const { unmount } = render(await PaginaLeccion({ params: params(id) }));
      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(`Cómo es una lección (${parte})`);
      await waitFor(() => expect(screen.getAllByText(/^Actividad · /)).toHaveLength(5));
      expect(screen.getByRole("progressbar", { name: "Actividades resueltas: 0 de 5" })).toBeInTheDocument();
      if (id === "l4") expect(screen.getByRole("link", { name: /Siguiente/ })).toHaveAttribute("href", "/cursos/primeros-pasos/m1/l5");
      unmount();
    }
  });

  it("un id de lección o de curso desconocido da 404", async () => {
    await expect(PaginaLeccion({ params: params("m1l9", "ia-generativa", "m1") })).rejects.toThrow(/404/);
    await expect(PaginaLeccion({ params: params("l1", "no-existe") })).rejects.toThrow(/404/);
  });
});

describe("Banner fijo de la lección", () => {
  it("el banner grande lleva la imagen del curso y el avance adentro, y se queda pegado al bajar dejando ver su franja", async () => {
    const pagina = (leccionId: string, cursoId: string, moduloId: string) => PaginaLeccion({ params: Promise.resolve({ cursoId, moduloId, leccionId }) });
    const { unmount } = render(await pagina("m1l1", "ia-generativa", "m1"));
    const barra = screen.getByRole("progressbar", { name: /Actividades resueltas/ });
    const cabecera = document.querySelector<HTMLElement>("[data-cabecera-leccion]")!;
    expect(cabecera).toContainElement(barra); // el avance va dentro del banner
    expect(screen.getAllByRole("progressbar", { name: /Actividades resueltas/ })).toHaveLength(1); // y no se repite abajo
    expect(cabecera).toHaveClass("sticky", "lg:top-[calc(4.0625rem+var(--franja)-var(--alto))]", "lg:[--alto:27rem]");
    expect(within(cabecera).getByRole("heading", { level: 1 })).toHaveTextContent("¿Qué es la IA Generativa?");
    // El módulo 1 tiene su propia portada, encuadrada con su foco.
    expect(cabecera.querySelector("[data-fondo-leccion]")).toHaveStyle({ backgroundImage: 'url("/cursos/ia-generativa-m1.webp")', backgroundPosition: "center 9%" });
    expect(cabecera.querySelector("[data-fondo-leccion]")).toHaveClass("fondo-paralaje"); // se acomoda al centro al bajar
    unmount();
    entorno({ reducido: true });
    const quieta = render(await pagina("m1l1", "ia-generativa", "m1"));
    expect(document.querySelector("[data-fondo-leccion]")).not.toHaveClass("fondo-paralaje"); // con movimiento reducido no se mueve
    quieta.unmount();
    // Cada módulo lleva su propia portada.
    const otro = render(await pagina("m2l1", "ia-generativa", "m2"));
    expect(document.querySelector("[data-fondo-leccion]")).toHaveStyle({ backgroundImage: 'url("/cursos/ia-generativa-m2.webp")', backgroundPosition: "center 50%" });
    otro.unmount();
    render(await pagina("l1", "primeros-pasos", "m1"));
    expect(document.querySelector("[data-fondo-leccion]")).toHaveStyle({ backgroundImage: 'url("/cursos/primeros-pasos-m1.webp")' });
  });
});
