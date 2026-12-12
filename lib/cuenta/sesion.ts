// Métodos que prueban que la persona controla su correo o su cuenta externa.
const VERIFICAN = ["otp", "magiclink", "oauth", "email/signup", "recovery"];

// Con solo la app activada, únicamente cuenta la sesión aal2 (contraseña + app).
export function sesionVerificada(s: { aal: "aal1" | "aal2"; metodos: string[]; soloApp: boolean }): boolean {
  if (s.aal === "aal2") return true;
  return !s.soloApp && s.metodos.some((m) => VERIFICAN.includes(m));
}

// Payload del access_token (JWT), sin comprobar la firma: eso lo hace Supabase. Ilegible: null.
export function payloadDeToken(token: string): Record<string, unknown> | null {
  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const p: unknown = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))));
    return p && typeof p === "object" ? (p as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

// Lee aal y amr del access_token sin llamar a Supabase. Ilegible o sin esos claims: null (invitado).
export function nivelDeToken(token: string): { aal: "aal1" | "aal2"; metodos: string[] } | null {
  const { aal, amr } = payloadDeToken(token) ?? {};
  if ((aal !== "aal1" && aal !== "aal2") || !Array.isArray(amr)) return null;
  const metodos = amr
    .map((m: unknown) => (typeof m === "string" ? m : (m as { method?: unknown } | null)?.method))
    .filter((m): m is string => typeof m === "string");
  return { aal, metodos };
}
