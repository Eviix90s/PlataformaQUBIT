import { describe, expect, it } from "vitest";
import { nivelDe, xpActividad } from "@/lib/xp";

describe("xp", () => {
  it("xpActividad penaliza pistas con minimo 1", () => {
    expect(xpActividad(0)).toBe(10);
    expect(xpActividad(1)).toBe(7);
    expect(xpActividad(5)).toBe(1);
  });
  it("nivelDe", () => {
    expect(nivelDe(0)).toMatchObject({ nivel: 1, base: 0, siguiente: 150, pct: 0 });
    expect(nivelDe(150).nivel).toBe(2);
    expect(nivelDe(275)).toMatchObject({ nivel: 2, pct: 50 });
    expect(nivelDe(1950)).toMatchObject({ nivel: 7, siguiente: null, pct: 100 });
    expect(nivelDe(99999).nivel).toBe(7);
  });
});
