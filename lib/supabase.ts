import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type Cliente = SupabaseClient;

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const clave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// Sin variables (build, pruebas) no hay cliente y nada se rompe.
// detectSessionInUrl apagado: la librería limpia la URL agregando una entrada al historial, y "Atrás" devolvería
// la dirección con los tokens. Los lee sesionDeUrl (lib/cuenta/acciones.ts), que reescribe esa misma entrada.
export const supabase: Cliente | null =
  url && clave ? createClient(url, clave, { auth: { detectSessionInUrl: false } }) : null;
