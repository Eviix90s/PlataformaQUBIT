import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Acertijo from "@/components/actividades/Acertijo";
import Comparador from "@/components/actividades/Comparador";
import Phishing from "@/components/actividades/Phishing";
import Reflexion from "@/components/actividades/Reflexion";
import Terminal from "@/components/actividades/Terminal";
import { ESTADO_VACIO } from "@/lib/progreso/tipos";
import { entorno } from "./entorno";

// Reflexión usa el progreso: se simula para espiar guardarReflexion y fijar lo guardado.
const p = vi.hoisted(() => ({ reflexiones: {} as Record<string, string>, guardarReflexion: vi.fn() }));
vi.mock("@/lib/progreso/contexto", () => ({
  useProgreso: () => ({ estado: { ...ESTADO_VACIO, reflexiones: p.reflexiones }, guardarReflexion: p.guardarReflexion }),
}));

const ID = "ia-generativa/m1/m1l1#act";
const PREVIO = "Ya resolviste esta actividad";

beforeEach(() => {
  entorno();
  p.reflexiones = {};
  p.guardarReflexion.mockReset();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("Acertijo", () => {
  const valor = {
    id: "ac",
    enigma: "Llega como pesca: un anzuelo en tu correo. ¿Qué es?",
    respuestas: ["Phishing", "suplantación de identidad"],
    pistas: ["Empieza con P.", "Suena como «fishing»."],
    retro: "El phishing te engaña para que entregues tus datos.",
  };
  const campo = () => screen.getByRole("textbox", { name: "Tu respuesta" });

  it("acepta «phishing» para «Phishing» y con 1 pista llama alResolver(true, 1)", async () => {
    const user = userEvent.setup();
    const alResolver = vi.fn();
    render(<Acertijo actividadId={ID} valor={valor} resuelta={false} alResolver={alResolver} />);
    const pista = screen.getByRole("button", { name: /Ver pista/ });
    expect(pista).toHaveTextContent("-3 XP");
    expect(screen.getByText(/Quedan 2 pistas/)).toBeInTheDocument();
    await user.click(pista);
    expect(screen.getByText("Empieza con P.")).toBeInTheDocument();
    expect(screen.queryByText("Suena como «fishing».")).toBeNull(); // de una en una
    expect(screen.getByText(/Queda 1 pista/)).toBeInTheDocument();

    await user.type(campo(), "  phishing {Enter}"); // Enter envía
    expect(alResolver).toHaveBeenCalledTimes(1);
    expect(alResolver).toHaveBeenCalledWith(true, 1);
    expect(screen.getByText("¡Correcto!")).toBeInTheDocument();
    expect(screen.getByText(valor.retro)).toBeInTheDocument();
  });

  it("compara sin acentos: «contrasena» coincide con «contraseña»", async () => {
    const user = userEvent.setup();
    const alResolver = vi.fn();
    const v = { ...valor, respuestas: ["Contraseña  segura"], pistas: [] };
    render(<Acertijo actividadId={ID} valor={v} resuelta={false} alResolver={alResolver} />);
    expect(screen.queryByRole("button", { name: /Ver pista/ })).toBeNull(); // sin pistas no hay botón
    await user.type(campo(), "CONTRASENA segura{Enter}");
    expect(alResolver).toHaveBeenCalledWith(true, 0);
  });

  it("ignora signos al inicio o al final: «phishing.» y «¿phishing?» son correctas", async () => {
    for (const escrito of ["phishing.", "¿phishing?", "«Phishing»"]) {
      const user = userEvent.setup();
      const alResolver = vi.fn();
      const { unmount } = render(<Acertijo actividadId={ID} valor={valor} resuelta={false} alResolver={alResolver} />);
      await user.type(campo(), `${escrito}{Enter}`);
      expect(alResolver).toHaveBeenCalledWith(true, 0);
      unmount();
    }
  });

  it("respuesta equivocada: alResolver(false, pistas), el foco va al resultado y al reintentar vuelve al campo", async () => {
    const user = userEvent.setup();
    const alResolver = vi.fn();
    render(<Acertijo actividadId={ID} valor={valor} resuelta={false} alResolver={alResolver} />);
    await user.type(campo(), "spam{Enter}");
    expect(alResolver).toHaveBeenCalledWith(false, 0);
    expect(screen.getByText("Todavía no")).toBeInTheDocument();
    expect(screen.queryByText(valor.retro)).toBeNull(); // la retro podría revelar la respuesta
    expect(document.activeElement).toHaveTextContent("Todavía no");
    await user.click(screen.getByRole("button", { name: "Intentar de nuevo" }));
    expect(campo()).toHaveFocus();
    expect(campo()).toBeEnabled();
  });

  it("con resuelta=true muestra la respuesta sin volver a preguntar", () => {
    const alResolver = vi.fn();
    render(<Acertijo actividadId={ID} valor={valor} resuelta alResolver={alResolver} />);
    expect(screen.getByText(PREVIO)).toBeInTheDocument();
    expect(screen.getByText(/Phishing/, { selector: "strong" })).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(alResolver).not.toHaveBeenCalled();
  });
});

describe("Comparador", () => {
  const valor = {
    id: "cm",
    pregunta: "¿Qué prompt da mejor resultado?",
    a: { prompt: "Haz un examen", respuesta: "Aquí tienes un examen genérico." },
    b: { prompt: "Haz un examen de 5 preguntas de fracciones para 6.º", respuesta: "1. ¿Cuánto es 1/2 + 1/4? …" },
    mejor: "b" as const,
    retro: "El prompt B da contexto: tema, nivel y cantidad.",
  };

  it("elegir la peor: alResolver(false), dice cuál es mejor y su retro; al reintentar, la mejor: alResolver(true)", async () => {
    const user = userEvent.setup();
    const alResolver = vi.fn();
    render(<Comparador actividadId={ID} valor={valor} resuelta={false} alResolver={alResolver} />);
    expect(screen.getByText(valor.a.respuesta)).toBeInTheDocument();
    expect(screen.getByText(valor.b.prompt)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Elegir la opción A" }));
    expect(alResolver).toHaveBeenLastCalledWith(false);
    expect(screen.getByText("La mejor es la opción B")).toBeInTheDocument();
    expect(screen.getByText(valor.retro)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Elegir la opción B" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Intentar de nuevo" }));
    await user.click(screen.getByRole("button", { name: "Elegir la opción B" }));
    expect(alResolver).toHaveBeenLastCalledWith(true);
    expect(alResolver).toHaveBeenCalledTimes(2);
    expect(screen.getByText("¡Correcto!")).toBeInTheDocument();
  });

  it("con resuelta=true marca la mejor sin volver a preguntar", () => {
    const alResolver = vi.fn();
    render(<Comparador actividadId={ID} valor={valor} resuelta alResolver={alResolver} />);
    expect(screen.getByText(PREVIO)).toBeInTheDocument();
    expect(screen.getByText(valor.retro)).toBeInTheDocument();
    screen.getAllByRole("button").forEach((b) => expect(b).toBeDisabled());
    expect(alResolver).not.toHaveBeenCalled();
  });
});

describe("Reflexion", () => {
  const valor = { id: "rf", pregunta: "¿Qué tarea de tu clase le pedirías primero a la IA?" };
  const area = () => screen.getByRole("textbox", { name: valor.pregunta });
  const escribir = (t: string) => fireEvent.change(area(), { target: { value: t } });

  it("guarda con guardarReflexion 600 ms después de dejar de escribir (timers falsos)", () => {
    vi.useFakeTimers();
    render(<Reflexion actividadId={ID} valor={valor} resuelta={false} alResolver={vi.fn()} />);
    escribir("Hola");
    escribir("Hola, yo");
    act(() => vi.advanceTimersByTime(599));
    expect(p.guardarReflexion).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(p.guardarReflexion).toHaveBeenCalledTimes(1);
    expect(p.guardarReflexion).toHaveBeenCalledWith(ID, "Hola, yo");
    expect(screen.getByText("Guardado").closest('[role="status"]')).toBeInTheDocument();
  });

  it("«Guardado» se anuncia una vez por visita: seguir escribiendo no vacía la región viva", () => {
    vi.useFakeTimers();
    render(<Reflexion actividadId={ID} valor={valor} resuelta={false} alResolver={vi.fn()} />);
    escribir("Primera idea");
    expect(screen.getByText("Guardando…")).toHaveAttribute("aria-hidden", "true"); // pendiente: solo visual
    act(() => vi.advanceTimersByTime(600));
    const region = screen.getByText("Guardado").closest('[role="status"]')!;
    expect(region).toHaveTextContent("Guardado");
    escribir("Primera idea y otra");
    expect(region).toHaveTextContent("Guardado"); // sin cambio de texto: el lector no lo repite
    expect(screen.getByText("Guardando…")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(600));
    expect(region).toHaveTextContent("Guardado");
    expect(screen.queryByText("Guardando…")).toBeNull();
  });

  it("se resuelve una sola vez al llegar a 20 caracteres (sin contar espacios de las orillas)", () => {
    vi.useFakeTimers();
    const alResolver = vi.fn();
    render(<Reflexion actividadId={ID} valor={valor} resuelta={false} alResolver={alResolver} />);
    escribir("   1234567890123456789   "); // 19
    expect(alResolver).not.toHaveBeenCalled();
    expect(screen.getByText(/Te falta 1 carácter/)).toBeInTheDocument();
    escribir("12345678901234567890"); // 20
    escribir("12345678901234567890 y más");
    escribir("corto"); // no se "desresuelve"
    expect(alResolver).toHaveBeenCalledTimes(1);
    expect(alResolver).toHaveBeenCalledWith(true);
  });

  it("al desmontar guarda lo pendiente sin esperar los 600 ms", () => {
    vi.useFakeTimers();
    const { unmount } = render(<Reflexion actividadId={ID} valor={valor} resuelta={false} alResolver={vi.fn()} />);
    escribir("Me voy a otra lección");
    unmount();
    expect(p.guardarReflexion).toHaveBeenCalledWith(ID, "Me voy a otra lección");
    act(() => vi.advanceTimersByTime(1000));
    expect(p.guardarReflexion).toHaveBeenCalledTimes(1);
  });

  it("restaura el texto guardado", () => {
    p.reflexiones = { [ID]: "Mi texto de ayer" };
    render(<Reflexion actividadId={ID} valor={valor} resuelta={false} alResolver={vi.fn()} />);
    expect(area()).toHaveValue("Mi texto de ayer");
  });

  it("con resuelta=true muestra lo guardado en solo lectura; «Editar» abre el campo sin desresolver", async () => {
    const user = userEvent.setup();
    const alResolver = vi.fn();
    p.reflexiones = { [ID]: "Le pediría planear mi clase de mañana." };
    render(<Reflexion actividadId={ID} valor={valor} resuelta alResolver={alResolver} />);
    expect(screen.getByText(PREVIO)).toBeInTheDocument();
    expect(screen.getByText("Le pediría planear mi clase de mañana.")).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Editar" }));
    expect(area()).toHaveFocus();
    expect(area()).toHaveValue("Le pediría planear mi clase de mañana.");
    await user.type(area(), " Y algo más.");
    expect(alResolver).not.toHaveBeenCalled();
  });
});

describe("Phishing", () => {
  const correos = [
    {
      remitente: "Soporte TecNM <soporte@tecnm-seguridad.xyz>",
      asunto: "Tu cuenta será suspendida",
      cuerpo: "Entra hoy a https://tecnm-seguridad.xyz/login o perderás tu correo.",
      esPhishing: true,
      senales: ["El dominio no es tecnm.mx", "Te presiona con urgencia"],
    },
    {
      remitente: "Coordinación Académica <coordinacion.ejemplo@tlalnepantla.tecnm.mx>",
      asunto: "Calendario de evaluaciones",
      cuerpo: "Adjunto el calendario. Cualquier duda, pasa a la coordinación.",
      esPhishing: false,
      senales: ["Dominio institucional", "No pide datos"],
    },
  ];
  const valor = { id: "ph", correos };
  const grupo = (asunto: string) => within(screen.getByRole("group", { name: new RegExp(asunto) }));

  it("con un error llama alResolver(false), marca cada correo y muestra sus señales", async () => {
    const user = userEvent.setup();
    const alResolver = vi.fn();
    render(<Phishing actividadId={ID} valor={valor} resuelta={false} alResolver={alResolver} />);
    expect(screen.getByRole("button", { name: "Comprobar" })).toBeDisabled();
    const phishing = grupo(correos[0].asunto).getByRole("button", { name: "Phishing" });
    await user.click(phishing);
    expect(phishing).toHaveAttribute("aria-pressed", "true");
    await user.click(grupo(correos[1].asunto).getByRole("button", { name: "Phishing" })); // error
    await user.click(screen.getByRole("button", { name: "Comprobar" }));
    expect(alResolver).toHaveBeenCalledTimes(1);
    expect(alResolver).toHaveBeenCalledWith(false);
    expect(screen.getByText("Todavía no")).toBeInTheDocument();
    expect(screen.getAllByText("Señales que debiste notar")).toHaveLength(2);
    expect(screen.getByText("El dominio no es tecnm.mx")).toBeInTheDocument();
    expect(screen.getByText(", correcto", { selector: ".sr-only" })).toBeInTheDocument(); // icono + texto por correo
    expect(screen.getByText(", incorrecto", { selector: ".sr-only" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Intentar de nuevo" }));
    expect(grupo(correos[0].asunto).getByRole("button", { name: "Phishing" })).toHaveAttribute("aria-pressed", "true"); // se queda el bueno
    await user.click(grupo(correos[1].asunto).getByRole("button", { name: "Legítimo" }));
    await user.click(screen.getByRole("button", { name: "Comprobar" }));
    expect(alResolver).toHaveBeenLastCalledWith(true);
  });

  it("el cuerpo se lee como texto: una URL no es enlace", async () => {
    const user = userEvent.setup();
    const { container } = render(<Phishing actividadId={ID} valor={valor} resuelta={false} alResolver={vi.fn()} />);
    const abrir = screen.getByRole("button", { name: new RegExp(correos[0].asunto) });
    expect(abrir).toHaveAttribute("aria-expanded", "false");
    await user.click(abrir);
    expect(abrir).toHaveAttribute("aria-expanded", "true");
    expect(screen.getAllByText(/https:\/\/tecnm-seguridad\.xyz\/login/).length).toBeGreaterThan(0);
    expect(container.querySelector("a")).toBeNull();
  });

  it("el nombre del botón del correo no incluye la vista previa del cuerpo", () => {
    render(<Phishing actividadId={ID} valor={valor} resuelta={false} alResolver={vi.fn()} />);
    const abrir = screen.getByRole("button", { name: new RegExp(correos[0].asunto) });
    expect(abrir).toHaveAccessibleName(/^Soporte TecNM.*Tu cuenta será suspendida$/); // remitente + asunto
    expect(abrir).not.toHaveAccessibleName(/perderás/);
  });

  it("la flecha del correo solo anima con movimiento permitido", () => {
    const flecha = () => [...screen.getByRole("button", { name: new RegExp(correos[0].asunto) }).querySelectorAll("svg")].at(-1);
    const { unmount } = render(<Phishing actividadId={ID} valor={valor} resuelta={false} alResolver={vi.fn()} />);
    expect(flecha()).toHaveClass("transition-transform");
    unmount();
    entorno({ reducido: true });
    render(<Phishing actividadId={ID} valor={valor} resuelta={false} alResolver={vi.fn()} />);
    expect(flecha()).not.toHaveClass("transition-transform");
  });

  it("con resuelta=true muestra la respuesta y las señales sin pedir de nuevo", () => {
    const alResolver = vi.fn();
    render(<Phishing actividadId={ID} valor={valor} resuelta alResolver={alResolver} />);
    expect(screen.getByText(PREVIO)).toBeInTheDocument();
    expect(screen.getAllByText("Señales que debiste notar")).toHaveLength(2);
    expect(screen.queryByRole("button", { name: "Comprobar" })).toBeNull();
    expect(alResolver).not.toHaveBeenCalled();
  });
});

describe("Terminal", () => {
  const valor = {
    id: "te",
    objetivo: "Mira qué archivos hay en tu carpeta y luego dónde estás.",
    pasos: [
      { comando: "ls -la", salida: "drwxr-xr-x docente Documentos", pista: "Usa ls con la opción -la." },
      { comando: "pwd", salida: "/home/docente", pista: "pwd significa «print working directory»." },
    ],
  };
  const campo = () => screen.getByRole("textbox", { name: "Escribe un comando" });
  const historial = () => screen.getByRole("log");

  it("avanza con «ls -la» aunque se escriba «ls  -la» y se resuelve una vez al terminar", async () => {
    const user = userEvent.setup();
    const alResolver = vi.fn();
    render(<Terminal actividadId={ID} valor={valor} resuelta={false} alResolver={alResolver} />);
    expect(screen.getAllByText("docente@qubit:~$").length).toBeGreaterThan(0);
    await user.type(campo(), "  ls  -la {Enter}");
    expect(within(historial()).getByText("drwxr-xr-x docente Documentos")).toBeInTheDocument();
    expect(screen.getByText(/Paso 2 de 2/)).toBeInTheDocument();
    expect(campo()).toHaveFocus();
    expect(campo()).toHaveValue("");
    expect(alResolver).not.toHaveBeenCalled();
    await user.type(campo(), "pwd{Enter}");
    expect(within(historial()).getByText("/home/docente")).toBeInTheDocument();
    expect(alResolver).toHaveBeenCalledTimes(1);
    expect(alResolver).toHaveBeenCalledWith(true);
    expect(screen.getByText("¡Correcto!")).toBeInTheDocument();
  });

  it("un comando equivocado muestra la pista y no avanza", async () => {
    const user = userEvent.setup();
    const alResolver = vi.fn();
    render(<Terminal actividadId={ID} valor={valor} resuelta={false} alResolver={alResolver} />);
    await user.type(campo(), "dir{Enter}");
    expect(within(historial()).getByText(/Usa ls con la opción -la\./)).toBeInTheDocument();
    expect(screen.getByText(/Paso 1 de 2/)).toBeInTheDocument();
    expect(alResolver).not.toHaveBeenCalled();
  });

  it("↑ recupera el comando anterior (con preventDefault) y el foco sigue en el campo", async () => {
    const user = userEvent.setup();
    const teclas: [string, boolean][] = [];
    const espia = (e: KeyboardEvent) => teclas.push([e.key, e.defaultPrevented]);
    window.addEventListener("keydown", espia);
    render(<Terminal actividadId={ID} valor={valor} resuelta={false} alResolver={vi.fn()} />);
    await user.type(campo(), "ls -l{Enter}");
    await user.keyboard("{ArrowUp}");
    window.removeEventListener("keydown", espia);
    expect(campo()).toHaveValue("ls -l");
    expect(campo()).toHaveFocus();
    expect(teclas.find(([k]) => k === "ArrowUp")?.[1]).toBe(true);
  });

  it("con resuelta=true muestra los comandos ya hechos sin campo", () => {
    const alResolver = vi.fn();
    render(<Terminal actividadId={ID} valor={valor} resuelta alResolver={alResolver} />);
    expect(screen.getByText(PREVIO)).toBeInTheDocument();
    expect(screen.getByText("/home/docente")).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(alResolver).not.toHaveBeenCalled();
  });
});
