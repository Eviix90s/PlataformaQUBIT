/**
 * Encuadre de una imagen dentro de un marco de salida (ancho × alto, en píxeles de salida).
 * zoom 1 = la imagen cubre el marco justo; x, y = desplazamiento del centro. Se limita para que nunca quede hueco.
 */
export function encuadre(iw: number, ih: number, ancho: number, alto: number, zoom: number, x: number, y: number) {
  const escala = Math.max(ancho / iw, alto / ih) * Math.max(1, zoom);
  const [dw, dh] = [iw * escala, ih * escala];
  const limitar = (v: number, sobra: number) => Math.min(sobra / 2, Math.max(-sobra / 2, v));
  const [cx, cy] = [limitar(x, dw - ancho), limitar(y, dh - alto)];
  return { dw, dh, x: cx, y: cy, dx: (ancho - dw) / 2 + cx, dy: (alto - dh) / 2 + cy };
}
