"use client";

// Robot de respaldo de Entrar, en línea y no como <img>: así [data-quieto] y el movimiento reducido
// detienen el parpadeo y la antena (globals.css). Colores = tokens oscuros de QUBIT.
// En celular (< 768 px) los ojos miran hacia el último toque, clic o puntero; sin movimiento vuelven al centro.
import { useEffect, useRef } from "react";
import { useQuieto } from "./presentacion";

const ALCANCE = 10; // unidades del dibujo (viewBox 400): unos 4–5 px en pantalla

export default function Robot2D() {
  const quieto = useQuieto();
  const mirada = useRef<SVGGElement>(null);

  useEffect(() => {
    const g = mirada.current;
    if (quieto || !g || innerWidth >= 768) return; // desde 768 px nada cambia: los ojos no siguen al puntero
    let cuadro = 0;
    let x = 0;
    let y = 0;
    const mover = () => {
      cuadro = 0;
      const b = g.getBoundingClientRect();
      const dx = x - (b.left + b.width / 2);
      const dy = y - (b.top + b.height / 2);
      const k = ALCANCE / Math.max(Math.hypot(dx, dy), 60); // cerca de los ojos se mueven menos
      g.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    };
    const mirar = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      cuadro ||= requestAnimationFrame(mover); // a lo más un cálculo por cuadro
    };
    addEventListener("pointerdown", mirar, { passive: true });
    addEventListener("pointermove", mirar, { passive: true });
    return () => {
      removeEventListener("pointerdown", mirar);
      removeEventListener("pointermove", mirar);
      cancelAnimationFrame(cuadro);
      g.style.transform = "";
    };
  }, [quieto]);

  return (
    <svg viewBox="0 0 400 400" aria-hidden="true" className="size-full">
      <line x1="200" y1="78" x2="200" y2="118" stroke="#23262d" strokeWidth="6" strokeLinecap="round" />
      <circle className="robot-antena" cx="200" cy="70" r="12" fill="#a78bfa" />
      <rect x="78" y="168" width="26" height="70" rx="13" fill="#181b21" stroke="#23262d" strokeWidth="3" />
      <rect x="296" y="168" width="26" height="70" rx="13" fill="#181b21" stroke="#23262d" strokeWidth="3" />
      <rect x="100" y="116" width="200" height="176" rx="56" fill="#181b21" stroke="#23262d" strokeWidth="4" />
      <rect x="124" y="148" width="152" height="104" rx="38" fill="#0b0c0e" stroke="#1a1d23" strokeWidth="3" />
      <g ref={mirada} className="robot-mirada">
        <g className="robot-ojos">
          <ellipse cx="168" cy="194" rx="15" ry="19" fill="#34d399" />
          <ellipse cx="232" cy="194" rx="15" ry="19" fill="#34d399" />
          <circle cx="173" cy="187" r="5" fill="#f2f4f8" fillOpacity=".85" />
          <circle cx="237" cy="187" r="5" fill="#f2f4f8" fillOpacity=".85" />
        </g>
      </g>
      <path d="M180 228 Q200 242 220 228" fill="none" stroke="#34d399" strokeWidth="5" strokeLinecap="round" />
      <rect x="160" y="292" width="80" height="22" rx="8" fill="#111318" stroke="#23262d" strokeWidth="3" />
      <path d="M110 362 Q110 318 160 314 H240 Q290 318 290 362" fill="#111318" stroke="#23262d" strokeWidth="4" />
      <circle cx="200" cy="342" r="8" fill="#a78bfa" fillOpacity=".8" />
    </svg>
  );
}
