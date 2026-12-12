import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Perfil from "@/app/(app)/perfil/page";
import EditarPerfil from "@/components/perfil/EditarPerfil";
import Encabezado from "@/components/ui/Encabezado";
import { indiceModulos } from "@/lib/contenido/cargar";
import { enlaceValido, limpiarAlias, sanear } from "@/lib/perfil";
import { ProveedorProgreso } from "@/lib/progreso/contexto";
import { entorno } from "./entorno";

// Son las pruebas con más tecleo de la suite: con la máquina cargada pasan de los 15 s del límite general.
vi.setConfig({ testTimeout: 30_000 });

const envoltorio = ({ children }: { children: ReactNode }) => <ProveedorProgreso indice={indiceModulos()}>{children}</ProveedorProgreso>;
const guardado = () => JSON.parse(localStorage["cgia-perfil"]);

// La flama de la racha consulta el movimiento reducido del sistema (matchMedia).
beforeEach(() => entorno());

describe("lib/perfil", () => {
  it("un enlace solo vale si es https y del dominio de esa red", () => {
    expect(enlaceValido("github.com", "https://github.com/usuario")).toBe(true);
    expect(enlaceValido("linkedin.com", "https://www.linkedin.com/in/usuario")).toBe(true);
    expect(enlaceValido("github.com", "http://github.com/usuario")).toBe(false);
    expect(enlaceValido("github.com", "https://github.com.malo.com/usuario")).toBe(false);
    expect(enlaceValido("github.com", "https://malogithub.com/x")).toBe(false);
    expect(enlaceValido("github.com", "javascript:alert(1)")).toBe(false);
  });

  it("sanear descarta lo inválido: alias con símbolos, portada desconocida, foto que no es imagen y enlaces de otro sitio", () => {
    const p = sanear({ nombre: "  Ana  ", alias: "Ana.López!", portada: "https://x.com/a.png", foto: "https://x.com/f.png", github: "https://evil.com", instagram: "https://www.instagram.com/ana", acerca: 7 });
    expect(p).toMatchObject({ nombre: "Ana", alias: "analpez", portada: "grafito", foto: "", github: "", instagram: "https://www.instagram.com/ana", acerca: "" });
    expect(limpiarAlias("Usuario_01 x")).toBe("usuario_01x");
  });
});

describe("Editar perfil", () => {
  it("guarda nombre, alias limpio, titular, portada y enlace; el perfil y el tablero los muestran", async () => {
    const { unmount } = render(<EditarPerfil />);
    await userEvent.type(screen.getByLabelText("Nombre para mostrar"), "Ana Docente");
    await userEvent.type(screen.getByLabelText("Nombre de usuario"), "Ana.Docente");
    expect(screen.getByLabelText("Nombre de usuario")).toHaveValue("anadocente");
    await userEvent.type(screen.getByLabelText(/Titular/), "Profesora de sistemas");
    await userEvent.click(screen.getByRole("radio", { name: "Bosque" }));
    await userEvent.type(screen.getByLabelText("GitHub"), "https://github.com/ana");
    await userEvent.click(screen.getByRole("button", { name: "Guardar perfil" }));
    expect(screen.getByRole("status")).toHaveTextContent("Perfil guardado.");
    expect(guardado()).toMatchObject({ nombre: "Ana Docente", alias: "anadocente", titular: "Profesora de sistemas", portada: "bosque", github: "https://github.com/ana" });
    unmount();
    render(<Perfil />, { wrapper: envoltorio });
    expect(screen.getByRole("heading", { level: 1, name: "Ana Docente" })).toBeInTheDocument();
    expect(screen.getByText("@anadocente")).toBeInTheDocument();
    expect(screen.getByText("Profesora de sistemas")).toBeInTheDocument();
    const enlace = within(screen.getByRole("list", { name: "Enlaces" })).getByRole("link", { name: /GitHub/ });
    expect(enlace).toHaveAttribute("href", "https://github.com/ana");
    expect(enlace.getAttribute("rel")).toContain("noopener");
    expect(screen.getByRole("link", { name: /Editar perfil/ })).toHaveAttribute("href", "/perfil/editar");
    expect(screen.getByRole("heading", { level: 2, name: "Experiencia" }).closest("section")).toHaveAttribute("id", "experiencia");
  });

  it("un enlace de otro sitio no se guarda y dice cuál revisar", async () => {
    render(<EditarPerfil />);
    await userEvent.type(screen.getByLabelText("LinkedIn"), "https://evil.com/in/ana");
    expect(screen.getByLabelText("LinkedIn")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Debe empezar con https:// y ser de linkedin.com.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Guardar perfil" }));
    expect(screen.getByRole("status")).toHaveTextContent("Revisa el enlace de LinkedIn.");
    expect(localStorage["cgia-perfil"]).toBeUndefined();
  });

  it("sin perfil guardado dice Invitado y no lista enlaces", () => {
    render(<Perfil />, { wrapper: envoltorio });
    expect(screen.getByRole("heading", { level: 1, name: "Invitado" })).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Enlaces" })).toBeNull();
  });
});

describe("Encabezado — píldora de experiencia", () => {
  it("la píldora de nivel y XP es un enlace a la experiencia del perfil", () => {
    render(<Encabezado />, { wrapper: envoltorio });
    const pildora = screen.getByRole("link", { name: /Nivel 1 · 0 XP.*Ver mi experiencia/ });
    expect(pildora).toHaveAttribute("href", "/perfil#experiencia");
  });
});

describe("Perfil — actividad e insignias", () => {
  it("cada insignia abre su detalle con cómo ganarla y su avance; las de perfil se ganan al llenarlo", async () => {
    localStorage.setItem("cgia-perfil", JSON.stringify({ acerca: "Soy docente.", ubicacion: "Tlalnepantla", intereses: ["linux", "otro"] }));
    render(<Perfil />, { wrapper: envoltorio });
    expect(screen.getByText("Tlalnepantla")).toBeInTheDocument();
    expect(within(screen.getByRole("list", { name: "Intereses" })).getAllByRole("listitem").map((li) => li.textContent)).toEqual(["Linux"]);
    const lista = screen.getByRole("list", { name: "Insignias" });
    expect(within(lista).getByRole("button", { name: /Hola, mundo\s*Ganada/ })).toBeInTheDocument();
    expect(within(lista).getByRole("button", { name: /Foto lista\s*Bloqueada, 0%/ })).toBeInTheDocument();
    expect(screen.getByText(/de 11 ganadas/)).toHaveTextContent("1 de 11 ganadas");
    await userEvent.click(within(lista).getByRole("button", { name: /Cinco lecciones/ }));
    expect(screen.getByText("Completa cinco lecciones.")).toBeInTheDocument();
    expect(screen.getByText("0 de 5 lecciones")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Avance de Cinco lecciones" })).toHaveAttribute("aria-valuenow", "0");
    await userEvent.click(within(lista).getByRole("button", { name: /Curso completo: IA Generativa/ }));
    expect(screen.getByText("0 de 23 lecciones")).toBeInTheDocument();
  });

  it("las pestañas de Publicaciones, Comentarios y Reacciones dicen Próximamente", async () => {
    render(<Perfil />, { wrapper: envoltorio });
    expect(screen.getByRole("tab", { name: "Insignias" })).toHaveAttribute("aria-selected", "true");
    await userEvent.click(screen.getByRole("tab", { name: "Publicaciones" }));
    expect(screen.getByRole("tabpanel", { name: "Publicaciones" })).toHaveTextContent(/Próximamente.*Aún no hay publicaciones/);
    expect(screen.queryByRole("list", { name: "Insignias" })).toBeNull();
  });
});

describe("encuadre de imágenes", () => {
  it("con zoom 1 la imagen cubre el marco justo y no se puede mover por el lado que no sobra", async () => {
    const { encuadre } = await import("@/lib/encuadre");
    // Imagen 2000×1000 en un marco 320×320: el alto manda (escala 0.32), sobran 320 px de ancho.
    const e = encuadre(2000, 1000, 320, 320, 1, 9999, 50);
    expect(e).toMatchObject({ dw: 640, dh: 320, x: 160, y: 0, dx: 0, dy: 0 });
    expect(encuadre(2000, 1000, 320, 320, 1, -9999, 0).dx).toBe(-320);
  });
  it("con zoom 2 se puede mover en los dos sentidos, sin dejar hueco", async () => {
    const { encuadre } = await import("@/lib/encuadre");
    const e = encuadre(1000, 1000, 320, 320, 2, -500, 500);
    expect(e).toMatchObject({ dw: 640, dh: 640, x: -160, y: 160, dx: -320, dy: 0 });
    expect(encuadre(1000, 1000, 320, 320, 0.2, 0, 0).dw).toBe(320); // nunca más chica que el marco
  });
});

describe("Perfil — edición rápida", () => {
  it("Acerca de mí se edita en su lugar: Guardar lo guarda, Cancelar no, Borrar lo deja vacío", async () => {
    render(<Perfil />, { wrapper: envoltorio });
    await userEvent.click(screen.getByRole("button", { name: "Editar Acerca de mí" }));
    const caja = screen.getByRole("textbox", { name: "Acerca de mí" });
    expect(caja).toHaveFocus();
    await userEvent.type(caja, "Doy clases de redes.");
    await userEvent.click(screen.getByRole("button", { name: "Guardar" }));
    expect(guardado().acerca).toBe("Doy clases de redes.");
    expect(screen.getByText("Doy clases de redes.")).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "Acerca de mí" })).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "Editar Acerca de mí" }));
    await userEvent.type(screen.getByRole("textbox", { name: "Acerca de mí" }), " Y más.");
    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(guardado().acerca).toBe("Doy clases de redes.");

    await userEvent.click(screen.getByRole("button", { name: "Editar Acerca de mí" }));
    await userEvent.click(screen.getByRole("button", { name: "Borrar" }));
    expect(guardado().acerca).toBe("");
    expect(screen.getByText(/Aún no escribes nada sobre ti/)).toBeInTheDocument();
  });

  it("el lápiz de la foto abre el editor con Subir imagen; un archivo que no es imagen avisa; Cancelar lo cierra", async () => {
    render(<Perfil />, { wrapper: envoltorio });
    await userEvent.click(screen.getByRole("button", { name: "Cambiar foto de perfil" }));
    const dialogo = screen.getByRole("dialog", { name: "Foto de perfil" });
    const archivo = within(dialogo).getByLabelText(/Subir imagen/);
    expect(archivo).toHaveAttribute("accept", "image/*");
    expect(within(dialogo).queryByRole("button", { name: "Quitar" })).toBeNull(); // no hay foto que quitar
    await userEvent.upload(archivo, new File(["x"], "nota.txt", { type: "text/plain" }), { applyAccept: false });
    expect(within(dialogo).getByRole("alert")).toHaveTextContent("Elige una imagen");
    await userEvent.click(within(dialogo).getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("el lápiz de la portada deja elegir una predeterminada al instante", async () => {
    render(<Perfil />, { wrapper: envoltorio });
    await userEvent.click(screen.getByRole("button", { name: "Cambiar portada" }));
    const dialogo = screen.getByRole("dialog", { name: "Portada" });
    await userEvent.click(within(dialogo).getByRole("button", { name: "Océano" }));
    expect(guardado().portada).toBe("oceano");
    expect(within(dialogo).getByRole("button", { name: "Océano" })).toHaveAttribute("aria-pressed", "true");
  });
});

describe("Editar perfil — título y más enlaces", () => {
  it("el título va antes del nombre; Estudiante va como etiqueta; X y sitio web se muestran como enlaces", async () => {
    const { unmount } = render(<EditarPerfil />);
    await userEvent.selectOptions(screen.getByLabelText(/Título/), "Dra.");
    await userEvent.type(screen.getByLabelText("Nombre para mostrar"), "Ana López");
    await userEvent.type(screen.getByLabelText("X"), "https://x.com/ana");
    await userEvent.type(screen.getByLabelText("Sitio web"), "https://ana.example.org");
    await userEvent.type(screen.getByLabelText("YouTube"), "https://evil.com/c");
    expect(screen.getByText("Debe empezar con https:// y ser de youtube.com.")).toBeInTheDocument();
    await userEvent.clear(screen.getByLabelText("YouTube"));
    await userEvent.click(screen.getByRole("button", { name: "Guardar perfil" }));
    expect(guardado()).toMatchObject({ titulo: "Dra.", x: "https://x.com/ana", web: "https://ana.example.org", youtube: "" });
    unmount();
    const perfil = render(<Perfil />, { wrapper: envoltorio });
    expect(screen.getByRole("heading", { level: 1, name: "Dra. Ana López" })).toBeInTheDocument();
    const enlaces = within(screen.getByRole("list", { name: "Enlaces" })).getAllByRole("link");
    expect(enlaces.map((a) => a.getAttribute("href"))).toEqual(["https://x.com/ana", "https://ana.example.org"]);
    perfil.unmount();
    localStorage.setItem("cgia-perfil", JSON.stringify({ nombre: "Luis", titulo: "Estudiante", web: "http://sin-https.com" }));
    render(<Perfil />, { wrapper: envoltorio });
    expect(screen.getByRole("heading", { level: 1, name: "Luis" })).toBeInTheDocument();
    expect(screen.getByText("Estudiante")).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Enlaces" })).toBeNull(); // http no pasa
    expect(sanear({ titulo: "Rey" }).titulo).toBe("");
  });
});

describe("Perfil — racha con protectores", () => {
  const hace = (n: number) => {
    const d = new Date(Date.now() - n * 86_400_000);
    return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((x) => String(x).padStart(2, "0")).join("-");
  };
  const conDias = (dias: string[]) => localStorage.setItem("cgia-progreso", JSON.stringify({ version: 1, actividades: {}, lecciones: {}, reflexiones: {}, diasActivos: dias, insignias: [] }));
  const campo = () => screen.getByRole("img", { name: /Campo de estudio del último año/ });

  it("sin estudio: 0 días, 3 protectores, flama apagada, barra normal y campo del año vacío con hoy marcado", () => {
    render(<Perfil />, { wrapper: envoltorio });
    expect(screen.getByText("días de racha").parentElement).toHaveTextContent("0 días de racha");
    expect(screen.getByText(/de 3 protectores este mes/)).toHaveTextContent("3 de 3 protectores este mes");
    expect(document.querySelector(".flama")).toBeNull();
    expect(document.querySelector(".barra-fuego")).toBeNull();
    expect(campo()).toHaveAccessibleName("Campo de estudio del último año: 0 días activos");
    const celdas = campo().querySelectorAll(".campo-racha__celda");
    expect(celdas.length).toBeGreaterThan(52 * 7); // 52 semanas completas y la semana en curso hasta hoy
    expect(celdas.length).toBeLessThanOrEqual(53 * 7);
    expect(campo().querySelectorAll('[data-l="0"]')).toHaveLength(celdas.length);
    expect(campo().querySelectorAll("[data-hoy]")).toHaveLength(1);
    expect(celdas[celdas.length - 1]).toHaveAttribute("data-hoy");
    expect(screen.queryByRole("button", { name: "Pausar animaciones" })).toBeNull();
  });

  it("con 2 días: flama en movimiento, barra aún sin arder, 2 cuadros verdes y la mejor racha; con movimiento reducido nada se mueve", () => {
    conDias([hace(1), hace(0)]);
    const { unmount } = render(<Perfil />, { wrapper: envoltorio });
    expect(screen.getByText("días de racha").parentElement).toHaveTextContent("2 días de racha");
    expect(screen.getByText(/Mejor racha: 2 días/)).toBeInTheDocument();
    expect(document.querySelector(".flama")).not.toBeNull();
    expect(document.querySelector(".barra-fuego")).toBeNull();
    expect(campo()).toHaveAccessibleName("Campo de estudio del último año: 2 días activos");
    expect(campo().querySelectorAll('[data-l="1"]')).toHaveLength(2);
    expect(campo().querySelector("[data-hoy]")).toHaveAttribute("title", expect.stringMatching(/: 1 avance$/));
    unmount();
    entorno({ reducido: true });
    render(<Perfil />, { wrapper: envoltorio });
    expect(document.querySelector(".flama")).toBeNull();
  });

  it("desde 3 días la barra de nivel arde con fuerza 3; con las animaciones apagadas en Ajustes no arde", () => {
    conDias([hace(2), hace(1), hace(0)]);
    render(<Perfil />, { wrapper: envoltorio });
    const barra = screen.getByRole("progressbar", { name: /Avance hacia el nivel/ });
    expect(barra).toHaveClass("barra-fuego");
    expect(barra.style.getPropertyValue("--fuego")).toBe("3");
    expect(screen.getByText("¡Tu barra está en llamas por tu racha!")).toBeInTheDocument();
    cleanup();
    localStorage.setItem("cgia-config", JSON.stringify({ animaciones: false }));
    render(<Perfil />, { wrapper: envoltorio });
    expect(screen.getByRole("progressbar", { name: /Avance hacia el nivel/ })).not.toHaveClass("barra-fuego");
    expect(document.querySelector(".flama")).toBeNull();
  });
});

describe("Perfil — meta semanal", () => {
  const hoyLocal = () => {
    const d = new Date();
    return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((x) => String(x).padStart(2, "0")).join("-");
  };
  const meta = () => screen.getByRole("meter", { name: "Meta semanal" });

  it("por defecto son 3 días; sin estudio va en 0% y faltan 3; la semana lista lunes a domingo con el fin de semana opcional", () => {
    render(<Perfil />, { wrapper: envoltorio });
    expect(meta()).toHaveAttribute("aria-valuenow", "0");
    expect(screen.getByText("0 de 3 días esta semana")).toBeInTheDocument();
    expect(screen.getByText("3 días")).toBeInTheDocument();
    const dias = within(screen.getByRole("list", { name: "Esta semana" })).getAllByRole("listitem").map((li) => li.textContent);
    expect(dias).toHaveLength(7);
    expect(dias[5]).toMatch(/sábado: descanso opcional$/);
    expect(dias[6]).toMatch(/domingo: descanso opcional$/);
  });

  it("un día estudiado con meta de 3 da 33%; la meta se cambia ahí mismo y se guarda; con meta de 1 queda cumplida", async () => {
    localStorage.setItem("cgia-progreso", JSON.stringify({ version: 1, actividades: {}, lecciones: {}, reflexiones: {}, diasActivos: [hoyLocal()], insignias: [] }));
    render(<Perfil />, { wrapper: envoltorio });
    expect(meta()).toHaveAttribute("aria-valuenow", "33");
    await userEvent.click(screen.getByRole("button", { name: "Cambiar la meta semanal" }));
    await userEvent.click(screen.getByRole("button", { name: "Un día menos" }));
    await userEvent.click(screen.getByRole("button", { name: "Un día menos" }));
    expect(screen.getByRole("button", { name: "Un día menos" })).toBeDisabled(); // mínimo 1
    expect(JSON.parse(localStorage["cgia-config"]).metaSemanal).toBe(1);
    await userEvent.click(screen.getByRole("button", { name: "Listo" }));
    expect(meta()).toHaveAttribute("aria-valuenow", "100");
    expect(screen.getByText("Meta cumplida")).toBeInTheDocument();
    expect(screen.getByText("1 de 1 día esta semana")).toBeInTheDocument();
  });

  it("una meta guardada fuera de 1 a 7 vuelve a 3", () => {
    localStorage.setItem("cgia-config", JSON.stringify({ metaSemanal: 99 }));
    render(<Perfil />, { wrapper: envoltorio });
    expect(screen.getByText("0 de 3 días esta semana")).toBeInTheDocument();
  });
});

describe("Tiempo en la plataforma", () => {
  const hoyLocal = () => {
    const d = new Date();
    return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((x) => String(x).padStart(2, "0")).join("-");
  };

  it("el cronómetro suma un minuto por minuto con la pestaña visible, y ninguno con la pestaña oculta", async () => {
    const { default: Cronometro } = await import("@/components/ui/Cronometro");
    vi.useFakeTimers();
    const { unmount } = render(<Cronometro />);
    act(() => void vi.advanceTimersByTime(3 * 60_000));
    expect(JSON.parse(localStorage["cgia-tiempo"])).toEqual({ [hoyLocal()]: 3 });
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    act(() => void vi.advanceTimersByTime(5 * 60_000));
    expect(JSON.parse(localStorage["cgia-tiempo"])[hoyLocal()]).toBe(3);
    unmount();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("la racha dice el tiempo de hoy y de la semana; la meta compara el tiempo de hoy con los minutos elegidos", async () => {
    localStorage.setItem("cgia-tiempo", JSON.stringify({ [hoyLocal()]: 45, "fecha-rota": 9, "2020-01-01": -4 }));
    render(<Perfil />, { wrapper: envoltorio });
    expect(screen.getByText("Hoy llevas 45 min en la plataforma")).toBeInTheDocument();
    expect(screen.getByText("Esta semana · 45 min")).toBeInTheDocument();
    expect(screen.getByText("45 min de 30 min")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Meta de tiempo de hoy" })).toHaveAttribute("aria-valuenow", "100");
    await userEvent.click(screen.getByRole("button", { name: "Cambiar la meta semanal" }));
    for (let i = 0; i < 4; i++) await userEvent.click(screen.getByRole("button", { name: "15 minutos más" }));
    expect(JSON.parse(localStorage["cgia-config"]).metaMinutos).toBe(90);
    await userEvent.click(screen.getByRole("button", { name: "Listo" }));
    expect(screen.getByText("45 min de 1 h 30 min")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Meta de tiempo de hoy" })).toHaveAttribute("aria-valuenow", "50");
  });
});
