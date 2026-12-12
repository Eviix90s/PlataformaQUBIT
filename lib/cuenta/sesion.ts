// Métodos que prueban que la persona controla su correo o su cuenta externa.
const VERIFICAN = ["otp", "magiclink", "oauth", "email/signup", "recovery"];

// Con solo la app activada, únicamente cuenta la sesión aal2 (contraseña + app).
export function sesionVerificada(s: { aal: "aal1" | "aal2"; metodos: string[]; soloApp: boolean }): boolean {
  if (s.aal === "aal2") return true;
  return !s.soloApp && s.metodos.some((m) => VERIFICAN.includes(m));
}

// Lee aal y amr del payload del access_token sin llamar a Supabase. Ilegible o sin esos claims: null (invitado).
export function nivelDeToken(token: string): { aal: "aal1" | "aal2"; metodos: string[] } | null {
  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { aal, amr } = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))));
    if ((aal !== "aal1" && aal !== "aal2") || !Array.isArray(amr)) return null;
    const metodos = amr.map((m) => (typeof m === "string" ? m : m?.method)).filter((m) => typeof m === "string");
    return { aal, metodos };
  } catch {
    return null;
  }
}
