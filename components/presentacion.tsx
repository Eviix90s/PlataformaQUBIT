"use client";

// Orquestación de carga de Entrar (como Templates-demo): el splash tapa la página
// mientras la tipografía y la escena 3D están listas; luego todo entra junto.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import Image from "next/image";
import icono from "@/app/icon.png";
import { sinMovimiento, suscribirConfig } from "@/lib/config";

type Entrada = { listo: boolean; quieto: boolean; escenaLista: () => void };

// Sin <Presentacion> (p. ej. Escena3D suelta) todo cuenta como listo.
const Contexto = createContext<Entrada>({ listo: true, quieto: false, escenaLista: () => {} });
export const useEntrada = () => useContext(Contexto);

/** true en cliente si no hay movimiento; false en servidor e hidratación. Cambia al pausar o reanudar las animaciones. */
export const useQuieto = () => useSyncExternalStore(suscribirConfig, sinMovimiento, () => false);

const TOPE_FUENTES = 700;
const TOPE_ESCENA = 4000; // el ícono espera al robot, pero nunca más de 4 s: si tarda, el robot aparece con un fundido

export function Presentacion({ className = "", children }: { className?: string; children: ReactNode }) {
  const quieto = useQuieto();
  const [fuentes, setFuentes] = useState(false);
  const [escena, setEscena] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setFuentes(true), TOPE_FUENTES);
    const t2 = setTimeout(() => setEscena(true), TOPE_ESCENA);
    document.fonts?.ready.then(() => setFuentes(true));
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  // 120 ms tras la escena: el texto entra sobre un hilo ya libre de la compilación WebGL.
  const escenaLista = useCallback(() => void setTimeout(() => setEscena(true), 120), []);
  const listo = fuentes && escena;
  const valor = useMemo(() => ({ listo, quieto, escenaLista }), [listo, quieto, escenaLista]);

  return (
    <Contexto.Provider value={valor}>
      <div data-listo={listo || undefined} data-quieto={quieto || undefined} className={className}>
        {children}
      </div>
    </Contexto.Provider>
  );
}

/** Ícono de QUBIT con 3 puntos de carga mientras llegan la tipografía y el robot 3D. */
export function Splash({ className = "" }: { className?: string }) {
  const { listo } = useEntrada();
  return (
    <div aria-hidden="true" className={`splash ${listo ? "splash-fuera" : ""} ${className}`}>
      <Image src={icono} alt="" width={72} height={72} priority className="splash-logo" />
      <div className="splash-puntos">
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}

const NBSP = String.fromCharCode(160); // los espacios no colapsan entre letras inline-block

/** Texto que entra letra por letra cuando la presentación está lista. */
export function Letras({ texto, inicio = 150, paso = 65 }: { texto: string; inicio?: number; paso?: number }) {
  return [...texto].map((c, i) => (
    <span key={i} className="letra" style={{ transitionDelay: `${inicio + i * paso}ms` }}>
      {c === " " ? NBSP : c}
    </span>
  ));
}

/** Frase rotatoria: cada letra entra desde abajo y sale hacia arriba. Quieto: solo la primera. */
export function Rotador({ frases, espera = 750 }: { frases: string[]; espera?: number }) {
  const { listo, quieto } = useEntrada();
  const [n, setN] = useState(0);
  const [fase, setFase] = useState<"pre" | "in" | "out">("pre");

  useEffect(() => {
    if (!listo || quieto) return;
    const inicio = n === 0 ? espera : 0; // la primera espera a que aterrice el título
    const ids = [
      setTimeout(() => setFase("in"), inicio + 40), // tras pintar la posición inicial
      setTimeout(() => setFase("out"), inicio + 2700),
      setTimeout(() => {
        setFase("pre");
        setN((x) => x + 1);
      }, inicio + 3200),
    ];
    return () => ids.forEach(clearTimeout);
  }, [listo, quieto, n, espera]);

  const letras = [...frases[n % frases.length]];
  const clase = !listo ? "pre" : quieto ? "" : fase;
  // tramo del degradado logro → violeta que le toca a cada letra
  const tono = (t: number) => `color-mix(in srgb, var(--violet) ${Math.round(t * 100)}%, var(--logro))`;
  return (
    <span key={n} className="rotador-caja">
      {letras.map((c, i) => (
        <span
          key={i}
          className={`rotador-letra ${clase}`}
          style={{
            transitionDelay: `${i * (fase === "out" ? 22 : 28)}ms`,
            backgroundImage: `linear-gradient(90deg, ${tono(i / letras.length)}, ${tono((i + 1) / letras.length)})`,
          }}
        >
          {c === " " ? NBSP : c}
        </span>
      ))}
    </span>
  );
}
