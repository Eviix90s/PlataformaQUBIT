/**
 * Permutación de 0..n-1 fija por `semilla` (misma en servidor y cliente: sin desajuste al hidratar).
 * Con 2 o más elementos nunca devuelve el orden original.
 */
export function barajar(n: number, semilla: string): number[] {
  // FNV-1a para la semilla y mulberry32 como generador.
  let h = 2166136261;
  for (const c of semilla) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
  const azar = () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const orden = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [orden[i], orden[j]] = [orden[j], orden[i]];
  }
  if (n > 1 && orden.every((x, i) => x === i)) orden.push(orden.shift()!); // rotar: ya no queda resuelto
  return orden;
}
