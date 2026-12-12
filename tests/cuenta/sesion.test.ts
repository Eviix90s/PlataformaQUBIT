import { describe, expect, it } from "vitest";
import { nivelDeToken, sesionVerificada } from "@/lib/cuenta/sesion";
import { token } from "./token";
const s = (metodos: string[], aal: "aal1" | "aal2" = "aal1", soloApp = false) => sesionVerificada({ aal, metodos, soloApp });

it("solo contraseña no es sesión verificada", () => expect(s(["password"])).toBe(false));
it.each(["otp", "magiclink", "oauth", "email/signup", "recovery"])("%s sí verifica", (m) => expect(s([m])).toBe(true));
it("contraseña más app (aal2) verifica", () => expect(s(["password", "totp"], "aal2")).toBe(true));
it("con solo app activada, el código por correo no basta", () => {
  expect(s(["otp"], "aal1", true)).toBe(false);
  expect(s(["oauth"], "aal1", true)).toBe(false);
  expect(s(["password", "totp"], "aal2", true)).toBe(true);
});
it("sin métodos no verifica", () => expect(s([])).toBe(false));

describe("nivelDeToken", () => {
  it("lee aal y los métodos de amr (objetos o cadenas)", () => {
    expect(nivelDeToken(token({ aal: "aal1", amr: [{ method: "otp", timestamp: 1 }, "password"] }))).toEqual({ aal: "aal1", metodos: ["otp", "password"] });
    expect(nivelDeToken(token({ aal: "aal2", amr: [{ method: "totp" }] }))).toEqual({ aal: "aal2", metodos: ["totp"] });
  });
  it("sin amr o sin aal válido da null", () => {
    expect(nivelDeToken(token({ aal: "aal1" }))).toBeNull();
    expect(nivelDeToken(token({ aal: "aal3", amr: [{ method: "otp" }] }))).toBeNull();
  });
  it.each(["", "basura", "a.b.c", "a.%%%.c", "a.bnVsbA.c", "a.Wzld.c"])("token ilegible (%s) da null sin lanzar", (t) => {
    expect(nivelDeToken(t)).toBeNull();
  });
  it("entiende base64url con - y _", () => {
    const t = token({ aal: "aal1", amr: [{ method: "otp" }], x: "?>?>?>" });
    expect(t.split(".")[1]).toMatch(/-/);
    expect(t.split(".")[1]).toMatch(/_/);
    expect(nivelDeToken(t)).toEqual({ aal: "aal1", metodos: ["otp"] });
  });
  it("entiende un payload con caracteres no ASCII", () => {
    expect(nivelDeToken(token({ aal: "aal1", amr: [{ method: "oauth" }], nombre: "Ñandú José 🦉" }))).toEqual({ aal: "aal1", metodos: ["oauth"] });
  });
});
