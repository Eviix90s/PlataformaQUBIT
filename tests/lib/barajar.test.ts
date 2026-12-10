import { describe, expect, it } from "vitest";
import { barajar } from "@/lib/barajar";

const identidad = (n: number) => Array.from({ length: n }, (_, i) => i);

describe("barajar", () => {
  it("misma semilla, misma mezcla (servidor y cliente coinciden)", () => {
    expect(barajar(6, "ia-generativa/m1/m1l1#or")).toEqual(barajar(6, "ia-generativa/m1/m1l1#or"));
  });

  it("devuelve una permutación de 0..n-1", () => {
    expect([...barajar(7, "x")].sort()).toEqual(identidad(7));
  });

  it("con 2 o más elementos nunca deja el orden original", () => {
    for (let n = 2; n <= 8; n++) {
      for (let s = 0; s < 300; s++) expect(barajar(n, `semilla-${s}`)).not.toEqual(identidad(n));
    }
  });

  it("semillas distintas dan mezclas distintas", () => {
    const mezclas = new Set(Array.from({ length: 20 }, (_, s) => barajar(5, `s${s}`).join()));
    expect(mezclas.size).toBeGreaterThan(5);
  });

  it("0 o 1 elemento se queda igual", () => {
    expect(barajar(0, "a")).toEqual([]);
    expect(barajar(1, "a")).toEqual([0]);
  });
});
