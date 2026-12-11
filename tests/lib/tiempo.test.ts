import { beforeEach, describe, expect, it } from "vitest";
import { leerTiempo, sumarMinuto } from "@/lib/tiempo";

describe("sumarMinuto", () => {
  beforeEach(() => localStorage.clear());

  it("dos ventanas a la vista cuentan un solo minuto por minuto", () => {
    const t = Date.parse("2026-12-10T10:00:00Z");
    sumarMinuto("2026-12-10", t);
    sumarMinuto("2026-12-10", t + 2_000); // la otra ventana, dos segundos después
    expect(leerTiempo()).toEqual({ "2026-12-10": 1 });
    sumarMinuto("2026-12-10", t + 60_000);
    expect(leerTiempo()).toEqual({ "2026-12-10": 2 });
  });

  it("si el reloj se atrasó, vuelve a contar", () => {
    const t = Date.parse("2026-12-10T10:00:00Z");
    sumarMinuto("2026-12-10", t);
    sumarMinuto("2026-12-10", t - 3_600_000);
    expect(leerTiempo()).toEqual({ "2026-12-10": 2 });
  });
});
