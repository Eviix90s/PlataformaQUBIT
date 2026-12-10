"use client";

// Escena Spline diferida: el visor solo se descarga en cliente, tras montar, con ventana de al menos
// 768 px o, con movil, en un celular capaz (decisión de diseño, 2026-12-09: el robot 3D va en web y en celular).
// Si no, o si el visor falla, imagen fija. Con las animaciones pausadas o movimiento reducido la escena
// se queda, detenida en su último cuadro (WCAG 2.2.2).
// La insignia de Spline no se oculta y sigue siendo un enlace activo.
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type DetailedHTMLProps,
  type HTMLAttributes,
  type ReactElement,
} from "react";
import { suscribirConfig } from "@/lib/config";
import { useEntrada, useQuieto } from "./presentacion";

// Versión fija (R10): el evento load-complete, el shadow DOM, la insignia y _spline son los de 2.0.225.
export const VISOR_SPLINE = "https://unpkg.com/@splinetool/viewer@2.0.225/build/spline-viewer.js";
export const TOPE_VISOR = 8000; // sin load-complete en este tiempo (p. ej. unpkg bloqueado) → imagen

declare module "react" {
  // eslint-disable-next-line @typescript-eslint/no-namespace -- así se declaran elementos personalizados en JSX
  namespace JSX {
    interface IntrinsicElements {
      "spline-viewer": DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & { url: string };
    }
  }
}

/** El visor guarda la app del runtime en _spline: stop() congela el último cuadro y play() lo reanuda. */
type Visor = HTMLElement & { _spline?: { stop(): void; play(): void } };

function insertarVisor() {
  const script = document.createElement("script");
  script.type = "module";
  script.src = VISOR_SPLINE;
  document.head.append(script);
  return script;
}

// Celular capaz: sin ahorro de datos y con 4 GB o más (Safari y Firefox no informan la memoria).
function capaz() {
  const n = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  return !n.connection?.saveData && (n.deviceMemory ?? 4) >= 4;
}

const preferencia = (movil?: boolean) => (window.innerWidth >= 768 || (movil && capaz()) ? "3d" : "img");

type Props = {
  escena: string;
  /** Ruta de la imagen, o un elemento en línea (p. ej. un SVG cuyas animaciones detiene [data-quieto]). */
  respaldo: string | ReactElement;
  alt: string;
  className?: string;
  /** La imagen de respaldo flota despacio (clase .flotar de globals.css: solo celular y con movimiento). */
  flotar?: boolean;
  /** En un celular capaz (< 768 px) también carga el visor; sin movil, en celular solo hay imagen. */
  movil?: boolean;
};

export default function Escena3D({ escena, respaldo, alt, className = "", flotar, movil }: Props) {
  const preferido = useSyncExternalStore(suscribirConfig, () => preferencia(movil), () => null); // null: servidor/hidratación
  const [fallo, setFallo] = useState(false);
  const modo = fallo ? "img" : preferido;
  const { escenaLista } = useEntrada();
  const quieto = useQuieto();
  const visor = useRef<Visor>(null);
  const [cargada, setCargada] = useState(false);

  useEffect(() => {
    if (modo === "img") escenaLista();
    if (modo !== "3d") return;
    const script = document.querySelector<HTMLScriptElement>(`script[src="${VISOR_SPLINE}"]`) ?? insertarVisor();
    const alError = () => {
      script.remove(); // un script que falló no se vuelve a ejecutar: el próximo montaje inserta uno nuevo
      setFallo(true);
    };
    script.addEventListener("error", alError);
    const tope = setTimeout(() => setFallo(true), TOPE_VISOR); // en tiempo vencido el script sigue en <head> y se reutiliza
    const v = visor.current!;
    const alCargar = () => {
      clearTimeout(tope);
      // La insignia queda clicable aunque el contenedor ignore el puntero.
      const estilo = document.createElement("style");
      estilo.textContent = "#logo{pointer-events:auto}";
      v.shadowRoot?.append(estilo);
      // Árbol accesible válido sin ocultar la insignia: el lienzo lleva el mismo alt que la imagen de respaldo
      // y el enlace de Spline (solo un SVG) recibe el nombre de su texto visible.
      v.shadowRoot?.querySelector("canvas")?.setAttribute("role", "img");
      v.shadowRoot?.querySelector("canvas")?.setAttribute("aria-label", alt);
      v.shadowRoot?.querySelector("#logo")?.setAttribute("aria-label", "Built with Spline");
      setCargada(true);
      escenaLista();
    };
    // El visor solo "ve" el mouse sobre su lienzo: se reenvía el de toda la página (en celular, toques y arrastres).
    const reenviar = (e: MouseEvent) => {
      const canvas = v.shadowRoot?.querySelector("canvas");
      if (!canvas || e.composedPath().includes(v)) return;
      const datos = { clientX: e.clientX, clientY: e.clientY, bubbles: true, cancelable: true, view: e.view };
      canvas.dispatchEvent(new MouseEvent("mousemove", datos));
      canvas.dispatchEvent(new PointerEvent("pointermove", { ...datos, pointerType: "mouse" }));
    };
    v.addEventListener("load-complete", alCargar, { once: true }); // nombre del evento en @splinetool/viewer 2.x
    if (window.innerWidth >= 768) document.addEventListener("mousemove", reenviar);
    else {
      // pasivos: el robot sigue al dedo sin frenar el desplazamiento de la página
      document.addEventListener("pointerdown", reenviar, { passive: true });
      document.addEventListener("pointermove", reenviar, { passive: true });
    }
    return () => {
      clearTimeout(tope);
      script.removeEventListener("error", alError);
      v.removeEventListener("load-complete", alCargar);
      document.removeEventListener("mousemove", reenviar);
      document.removeEventListener("pointerdown", reenviar);
      document.removeEventListener("pointermove", reenviar);
      setCargada(false);
    };
  }, [modo, escenaLista, alt]);

  // Pausa (botón o Perfil → Animaciones) y movimiento reducido: el robot se queda, congelado.
  useEffect(() => {
    if (!cargada) return;
    const app = visor.current?._spline;
    if (quieto) app?.stop();
    else app?.play();
  }, [cargada, quieto]);

  const clases = ["size-full", flotar && "flotar"].filter(Boolean).join(" ");
  return (
    <div className={className}>
      {modo === "img" &&
        (typeof respaldo === "string" ? (
          // eslint-disable-next-line @next/next/no-img-element -- SVG ligero de respaldo; next/image no aporta aquí
          <img src={respaldo} alt={alt} className={`object-contain ${clases}`} />
        ) : (
          <div role="img" aria-label={alt} className={clases}>
            {respaldo}
          </div>
        ))}
      {modo === "3d" && (
        <spline-viewer
          ref={visor}
          url={escena}
          inert={!cargada} // mientras carga es invisible: su insignia no debe recibir foco
          className={`block size-full transition-opacity duration-700 ${cargada ? "opacity-100" : "opacity-0"}`}
        />
      )}
    </div>
  );
}
