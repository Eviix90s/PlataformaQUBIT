import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Activity } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import Completar from "@/components/actividades/Completar";
import OpcionMultiple from "@/components/actividades/OpcionMultiple";
import Ordenar from "@/components/actividades/Ordenar";
import Relacionar from "@/components/actividades/Relacionar";
import VerdaderoFalso from "@/components/actividades/VerdaderoFalso";
import { Resultado } from "@/components/actividades/comun";
import { barajar } from "@/lib/barajar";
import { entorno } from "./entorno";

const ID = "ia-generativa/m1/m1l1#act";
const PREVIO = "Ya resolviste esta actividad";

// La primera carga de dnd-kit (arrastre.tsx) puede pasar de 1 s con la suite completa y vencer el findBy* que la espera:
// se hace aquí, fuera de esa espera. Las actividades lo siguen pidiendo bajo demanda; solo lo encuentran ya cargado.
beforeAll(() => import("@/components/actividades/arrastre"));

beforeEach(() => {
  entorno();
  // jsdom no mide nada: cada <li> de una lista mide 40 px y va 50 px debajo del anterior (lo necesita dnd-kit).
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    const li = this.closest("li");
    const top = li ? [...li.parentElement!.children].indexOf(li) * 50 : 0;
    return { x: 0, y: top, top, left: 0, width: 300, height: 40, bottom: top + 40, right: 300, toJSON: () => ({}) };
  });
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** Solo teclado: Tab hasta que el foco esté en el control cuyo texto visible contiene `texto`. */
async function irA(user: ReturnType<typeof userEvent.setup>, texto: string) {
  for (let i = 0; i < 30; i++) {
    await user.tab();
    const el = document.activeElement as HTMLElement;
    if (el !== document.body && (el.textContent ?? "").includes(texto)) return el;
  }
  throw new Error(`El foco nunca llegó a «${texto}»`);
}

/** IntersectionObserver simulado: la función que devuelve avisa que lo observado entró en pantalla. */
function observador() {
  const avisos: (() => void)[] = [];
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(aviso: (entradas: { isIntersecting: boolean }[]) => void) {
        avisos.push(() => aviso([{ isIntersecting: true }]));
      }
      observe() {}
      disconnect() {}
    },
  );
  return () => act(() => avisos.forEach((avisar) => avisar()));
}

describe("Resultado", () => {
  it("toma el foco una sola vez: al volver a mostrarse (Activity, regreso desde la caché) no lo roba", () => {
    const vista = (modo: "visible" | "hidden") => (
      <>
        <button type="button">Otra cosa</button>
        <Activity mode={modo}>
          <Resultado estado="bien" retro="Bien hecho." enfocar />
        </Activity>
      </>
    );
    const { rerender } = render(vista("visible"));
    expect(document.activeElement).toHaveTextContent("¡Correcto!");
    screen.getByRole("button", { name: "Otra cosa" }).focus();
    rerender(vista("hidden"));
    rerender(vista("visible"));
    expect(screen.getByRole("button", { name: "Otra cosa" })).toHaveFocus();
  });
});

describe("OpcionMultiple", () => {
  const valor = {
    id: "om",
    pregunta: "¿Qué hace la IA generativa?",
    opciones: [
      { texto: "Busca páginas web", correcta: false, retro: "Un buscador encuentra; no crea contenido nuevo." },
      { texto: "Crea contenido nuevo", correcta: true, retro: "Exacto: produce texto, imágenes o audio." },
    ],
  };

  it("incorrecta: alResolver(false), muestra su retro y deja reintentar; correcta: alResolver(true)", async () => {
    const user = userEvent.setup();
    const alResolver = vi.fn();
    render(<OpcionMultiple actividadId={ID} valor={valor} resuelta={false} alResolver={alResolver} />);
    await user.click(screen.getByRole("button", { name: /Busca páginas web/ }));
    expect(alResolver).toHaveBeenLastCalledWith(false);
    expect(screen.getByText(valor.opciones[0].retro)).toBeInTheDocument();
    expect(screen.getByText("Todavía no")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Crea contenido nuevo/ })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Intentar de nuevo" }));
    await user.click(screen.getByRole("button", { name: /Crea contenido nuevo/ }));
    expect(alResolver).toHaveBeenLastCalledWith(true);
    expect(alResolver).toHaveBeenCalledTimes(2);
    expect(screen.getByText(valor.opciones[1].retro)).toBeInTheDocument();
    expect(screen.getByText("¡Correcto!")).toBeInTheDocument();
  });

  it("con resuelta=true muestra la respuesta correcta sin volver a preguntar", () => {
    const alResolver = vi.fn();
    render(<OpcionMultiple actividadId={ID} valor={valor} resuelta alResolver={alResolver} />);
    expect(screen.getByText(PREVIO)).toBeInTheDocument();
    expect(screen.getByText(valor.opciones[1].retro)).toBeInTheDocument();
    screen.getAllByRole("button").forEach((b) => expect(b).toBeDisabled());
    expect(alResolver).not.toHaveBeenCalled();
  });

  it("el toque y la entrada del resultado (CSS) solo se aplican con movimiento permitido", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<OpcionMultiple actividadId={ID} valor={valor} resuelta={false} alResolver={vi.fn()} />);
    expect(screen.getByRole("button", { name: /Busca páginas web/ }).className).toMatch(/active:scale-/);
    await user.click(screen.getByRole("button", { name: /Busca páginas web/ }));
    expect(document.activeElement).toHaveClass("aparecer");
    unmount();

    for (const quieto of [{ reducido: true }, { animaciones: false }]) {
      entorno({ reducido: quieto.reducido });
      if (quieto.animaciones === false) localStorage.setItem("cgia-config", JSON.stringify({ animaciones: false }));
      const { unmount: quitar } = render(<OpcionMultiple actividadId={ID} valor={valor} resuelta={false} alResolver={vi.fn()} />);
      expect(screen.getByRole("button", { name: /Busca páginas web/ }).className).not.toMatch(/scale/);
      await user.click(screen.getByRole("button", { name: /Busca páginas web/ }));
      expect(document.activeElement).toHaveTextContent("Todavía no");
      expect(document.activeElement).not.toHaveClass("aparecer");
      quitar();
      localStorage.clear();
    }
  });
});

describe("VerdaderoFalso", () => {
  const tarjetas = [true, false, true, false, true].map((verdadera, i) => ({
    afirmacion: `Afirmación ${i + 1}`,
    verdadera,
    retro: `Explicación ${i + 1}`,
  }));
  const valor = { id: "vf", tarjetas };

  /** Responde cada tarjeta; `fallar` = índices que se contestan mal. */
  async function responder(user: ReturnType<typeof userEvent.setup>, fallar: number[]) {
    for (const [i, t] of tarjetas.entries()) {
      expect(screen.getByText(t.afirmacion)).toBeInTheDocument();
      const dice = fallar.includes(i) ? !t.verdadera : t.verdadera;
      await user.click(screen.getByRole("button", { name: dice ? "Verdadero" : "Falso" }));
      expect(screen.getByText(t.retro)).toBeInTheDocument();
      if (i < tarjetas.length - 1) await user.click(screen.getByRole("button", { name: /Siguiente/ }));
    }
  }

  it("4 de 5 (80 %) aprueba: alResolver(true) una vez al final", async () => {
    const user = userEvent.setup();
    const alResolver = vi.fn();
    render(<VerdaderoFalso actividadId={ID} valor={valor} resuelta={false} alResolver={alResolver} />);
    await responder(user, [1]);
    expect(alResolver).toHaveBeenCalledTimes(1);
    expect(alResolver).toHaveBeenCalledWith(true);
    expect(screen.getByText(/Acertaste 4 de 5/)).toBeInTheDocument();
  });

  it("al terminar, el puntaje final se anuncia en una región viva que ya existía", async () => {
    const user = userEvent.setup();
    render(<VerdaderoFalso actividadId={ID} valor={valor} resuelta={false} alResolver={vi.fn()} />);
    const region = screen.getByRole("status");
    expect(region).toBeEmptyDOMElement();
    await responder(user, []);
    expect(region).toHaveTextContent("Acertaste 5 de 5");
    expect(document.activeElement).toHaveTextContent(tarjetas[4].retro); // el foco sigue en la última explicación
  });

  it("3 de 5 no aprueba: alResolver(false) y se puede reintentar desde la primera", async () => {
    const user = userEvent.setup();
    const alResolver = vi.fn();
    render(<VerdaderoFalso actividadId={ID} valor={valor} resuelta={false} alResolver={alResolver} />);
    await responder(user, [0, 3]);
    expect(alResolver).toHaveBeenCalledTimes(1);
    expect(alResolver).toHaveBeenCalledWith(false);
    expect(screen.getByText(/Acertaste 3 de 5/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Intentar de nuevo" }));
    expect(screen.getByText("Afirmación 1")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Verdadero" })).toBeEnabled();
  });

  it("con resuelta=true muestra el estado resuelto sin pedir respuestas", () => {
    const alResolver = vi.fn();
    render(<VerdaderoFalso actividadId={ID} valor={valor} resuelta alResolver={alResolver} />);
    expect(screen.getByText(PREVIO)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Verdadero" })).toBeNull();
    expect(alResolver).not.toHaveBeenCalled();
  });
});

describe("Ordenar", () => {
  const pasos = ["Abre el chat", "Escribe tu pregunta", "Lee la respuesta", "Verifica los datos"];
  const valor = { id: "or", instruccion: "Ordena los pasos.", pasos, retro: "Primero preguntas y al final verificas." };
  const orden = () => within(screen.getByRole("list")).getAllByRole("listitem").map((li) => li.textContent);

  it("empieza barajado (mismo orden que barajar) y nunca resuelto", () => {
    render(<Ordenar actividadId={ID} valor={valor} resuelta={false} alResolver={vi.fn()} />);
    const esperado = barajar(pasos.length, ID).map((i) => pasos[i]);
    orden().forEach((texto, i) => expect(texto).toContain(esperado[i]));
    expect(esperado).not.toEqual(pasos);
  });

  it("se completa solo con teclado (Tab, Espacio, flechas, Espacio) y las flechas no cambian de lección", async () => {
    const user = userEvent.setup();
    const alResolver = vi.fn();
    const teclas: [string, boolean][] = [];
    const espia = (e: KeyboardEvent) => teclas.push([e.key, e.defaultPrevented]);
    window.addEventListener("keydown", espia);
    render(<Ordenar actividadId={ID} valor={valor} resuelta={false} alResolver={alResolver} />);
    await screen.findByText(/Para mover un paso, presiona Espacio/); // el arrastre llega aparte (aquí, de inmediato)

    for (let k = 0; k < pasos.length; k++) {
      const actual = orden().findIndex((t) => t?.includes(pasos[k]));
      if (actual === k) continue;
      await irA(user, pasos[k]);
      await user.keyboard(" ");
      for (let n = actual; n > k; n--) await user.keyboard("{ArrowUp}");
      await user.keyboard(" ");
    }
    window.removeEventListener("keydown", espia);
    orden().forEach((texto, i) => expect(texto).toContain(pasos[i]));
    expect(screen.getByText(/Soltaste el paso/)).toBeInTheDocument(); // anuncio en español
    expect(teclas.filter(([k]) => k.startsWith("Arrow")).every(([, prevenida]) => prevenida)).toBe(true);

    await irA(user, "Comprobar");
    await user.keyboard("{Enter}");
    expect(alResolver).toHaveBeenCalledWith(true);
    expect(screen.getByText(valor.retro)).toBeInTheDocument();
  });

  it("se reordena sin arrastrar, solo con clics en Subir/Bajar (WCAG 2.5.7), y el foco sigue al paso", async () => {
    const user = userEvent.setup();
    const alResolver = vi.fn();
    render(<Ordenar actividadId={ID} valor={valor} resuelta={false} alResolver={alResolver} />);
    expect(screen.getAllByRole("button", { name: /^Subir/ })[0]).toBeDisabled();
    expect(screen.getAllByRole("button", { name: /^Bajar/ }).at(-1)).toBeDisabled();

    for (let k = 0; k < pasos.length; k++) {
      for (let c = orden().findIndex((t) => t?.includes(pasos[k])); c > k; c--) {
        await user.click(screen.getByRole("button", { name: `Subir el paso ${c + 1}: ${pasos[k]}` }));
        expect(document.activeElement?.closest("li")).toHaveTextContent(pasos[k]);
      }
    }
    orden().forEach((texto, i) => expect(texto).toContain(pasos[i]));
    expect(screen.getByText(/ahora está en la posición \d de 4/)).toBeInTheDocument(); // aviso para lector

    await user.click(screen.getByRole("button", { name: "Comprobar" }));
    expect(alResolver).toHaveBeenCalledWith(true);
  });

  it("el arrastre llega cuando la actividad se acerca a la pantalla, sin volver a montar los pasos; antes bastan Subir/Bajar", async () => {
    const user = userEvent.setup();
    const verla = observador();
    render(<Ordenar actividadId={ID} valor={valor} resuelta={false} alResolver={vi.fn()} />);
    const asas = () => within(screen.getByRole("list")).getAllByRole("listitem").map((li) => li.querySelector("button")!);
    expect(asas()[0]).not.toHaveAttribute("aria-roledescription");
    const primero = asas()[0];
    await user.click(screen.getAllByRole("button", { name: /^Bajar/ })[0]);
    expect(asas()[1]).toBe(primero);
    expect(screen.queryByText(/Para mover un paso/)).toBeNull(); // dnd-kit todavía no se pidió

    const antes = asas();
    antes[2].focus();
    verla();
    await screen.findByText(/Para mover un paso, presiona Espacio/);
    expect(asas()).toEqual(antes); // los mismos nodos: nada se volvió a montar
    expect(antes[2]).toHaveFocus();
    expect(antes[2]).toHaveAttribute("aria-roledescription", "paso que se puede mover");
  });

  it("orden incorrecto: alResolver(false), muestra retro e 'Intentar de nuevo' vuelve a dejar mover", async () => {
    const user = userEvent.setup();
    const alResolver = vi.fn();
    render(<Ordenar actividadId={ID} valor={valor} resuelta={false} alResolver={alResolver} />);
    await user.click(screen.getByRole("button", { name: "Comprobar" }));
    expect(alResolver).toHaveBeenCalledWith(false);
    expect(screen.getByText(valor.retro)).toBeInTheDocument();
    expect(screen.getByText("Todavía no")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Intentar de nuevo" }));
    expect(screen.getByRole("button", { name: "Comprobar" })).toBeEnabled();
  });

  it("con resuelta=true muestra los pasos en orden, sin Comprobar", () => {
    render(<Ordenar actividadId={ID} valor={valor} resuelta alResolver={vi.fn()} />);
    expect(screen.getByText(PREVIO)).toBeInTheDocument();
    orden().forEach((texto, i) => expect(texto).toContain(pasos[i]));
    expect(screen.queryByRole("button", { name: "Comprobar" })).toBeNull();
  });
});

describe("Relacionar", () => {
  const pares = [
    { izquierda: "Prompt", derecha: "Instrucción que le das a la IA" },
    { izquierda: "Alucinación", derecha: "Dato inventado que suena real" },
    { izquierda: "Modelo", derecha: "Programa entrenado con muchos textos" },
  ];
  const valor = { id: "re", instruccion: "Une cada término con su significado.", pares, retro: "Cada término tiene un solo significado." };

  it("se completa solo con teclado (Tab, Enter/Espacio) y acierta", async () => {
    const user = userEvent.setup();
    const alResolver = vi.fn();
    render(<Relacionar actividadId={ID} valor={valor} resuelta={false} alResolver={alResolver} />);
    for (const par of pares) {
      const izq = await irA(user, par.izquierda);
      await user.keyboard("{Enter}");
      expect(izq).toHaveAttribute("aria-pressed", "true");
      await irA(user, par.derecha);
      await user.keyboard(" ");
    }
    await irA(user, "Comprobar");
    await user.keyboard("{Enter}");
    expect(alResolver).toHaveBeenCalledWith(true);
    expect(screen.getByText(valor.retro)).toBeInTheDocument();
  });

  it("sin el arrastre (aún lejos de la pantalla) se une con los botones; al llegar no vuelve a montar nada", async () => {
    const user = userEvent.setup();
    const verla = observador();
    render(<Relacionar actividadId={ID} valor={valor} resuelta={false} alResolver={vi.fn()} />);
    const prompt = screen.getByRole("button", { name: /^Prompt/ });
    await user.click(prompt);
    await user.click(screen.getByRole("button", { name: new RegExp(`^${pares[0].derecha}`) }));
    expect(prompt).toHaveAccessibleName(/unido con/);
    expect(screen.queryByText(/También puedes arrastrarlo/)).toBeNull(); // dnd-kit todavía no se pidió

    prompt.focus();
    verla();
    await screen.findByText(/También puedes arrastrarlo/);
    expect(screen.getByRole("button", { name: /^Prompt/ })).toBe(prompt);
    expect(prompt).toHaveFocus();
  });

  it("pares incorrectos: alResolver(false), retro, y al reintentar se quedan los pares buenos", async () => {
    const user = userEvent.setup();
    const alResolver = vi.fn();
    render(<Relacionar actividadId={ID} valor={valor} resuelta={false} alResolver={alResolver} />);
    const unir = async (i: string, d: string) => {
      await user.click(screen.getByRole("button", { name: new RegExp(`^${i}`) }));
      await user.click(screen.getByRole("button", { name: new RegExp(`^${d}`) }));
    };
    await unir("Prompt", pares[0].derecha);
    await unir("Alucinación", pares[2].derecha);
    await unir("Modelo", pares[1].derecha);
    await user.click(screen.getByRole("button", { name: "Comprobar" }));
    expect(alResolver).toHaveBeenCalledWith(false);
    expect(screen.getByText(valor.retro)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Intentar de nuevo" }));
    expect(screen.getByRole("button", { name: /^Prompt/ })).toHaveAccessibleName(/unido con/);
    expect(screen.getByRole("button", { name: /^Alucinación/ })).not.toHaveAccessibleName(/unido con/);
    expect(screen.getByRole("button", { name: "Comprobar" })).toBeDisabled(); // faltan pares
  });

  it("con resuelta=true muestra los pares correctos sin pedir de nuevo", () => {
    render(<Relacionar actividadId={ID} valor={valor} resuelta alResolver={vi.fn()} />);
    expect(screen.getByText(PREVIO)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Comprobar" })).toBeNull();
    for (const par of pares) expect(screen.getByRole("button", { name: new RegExp(`^${par.izquierda}`) })).toBeDisabled();
  });
});

describe("Completar", () => {
  const valor = {
    id: "co",
    texto: "La IA [[genera]] texto a partir de un [[prompt]].",
    opciones: ["prompt", "genera", "borra"],
    retro: "La IA genera contenido a partir de tu instrucción.",
  };
  const banco = () => within(screen.getByRole("group", { name: /Palabras/ }));

  it("las instrucciones del banco no están ocultas: describen al grupo", () => {
    render(<Completar actividadId={ID} valor={valor} resuelta={false} alResolver={vi.fn()} />);
    expect(screen.getByRole("group", { name: "Palabras para completar" })).toHaveAccessibleDescription(/Toca una palabra/);
  });

  it("cada palabra llena el siguiente hueco; tocar un hueco lleno regresa la palabra", async () => {
    const user = userEvent.setup();
    const alResolver = vi.fn();
    render(<Completar actividadId={ID} valor={valor} resuelta={false} alResolver={alResolver} />);
    expect(screen.getByRole("button", { name: "Comprobar" })).toBeDisabled();
    await user.click(banco().getByRole("button", { name: "genera" }));
    await user.click(banco().getByRole("button", { name: "borra" }));
    expect(banco().getByRole("button", { name: "borra" })).toHaveAttribute("aria-pressed", "true"); // ya colocada
    await user.click(screen.getByRole("button", { name: /Espacio 2: borra/ }));
    expect(banco().getByRole("button", { name: "borra" })).toHaveAttribute("aria-pressed", "false"); // regresó al banco
    expect(banco().getByRole("button", { name: "borra" })).toHaveFocus();
    await user.click(banco().getByRole("button", { name: "prompt" }));
    await user.click(screen.getByRole("button", { name: "Comprobar" }));
    expect(alResolver).toHaveBeenCalledWith(true);
    expect(screen.getByText(valor.retro)).toBeInTheDocument();
  });

  it("palabras equivocadas: alResolver(false), retro, y al reintentar regresan solo las equivocadas", async () => {
    const user = userEvent.setup();
    const alResolver = vi.fn();
    render(<Completar actividadId={ID} valor={valor} resuelta={false} alResolver={alResolver} />);
    await user.click(banco().getByRole("button", { name: "genera" }));
    await user.click(banco().getByRole("button", { name: "borra" }));
    await user.click(screen.getByRole("button", { name: "Comprobar" }));
    expect(alResolver).toHaveBeenCalledWith(false);
    expect(screen.getByText(valor.retro)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Intentar de nuevo" }));
    expect(screen.getByRole("button", { name: /Espacio 1: genera/ })).toBeInTheDocument();
    expect(banco().getByRole("button", { name: "borra" })).toHaveAttribute("aria-pressed", "false");
  });

  it("con resuelta=true muestra el texto completo sin pedir de nuevo", () => {
    render(<Completar actividadId={ID} valor={valor} resuelta alResolver={vi.fn()} />);
    expect(screen.getByText(PREVIO)).toBeInTheDocument();
    expect(screen.getByText("genera")).toBeInTheDocument();
    expect(screen.getByText("prompt")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Comprobar" })).toBeNull();
  });
});
