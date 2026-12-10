import { obtenerAvisos } from '@/lib/notificaciones'

// Avisos generales de la campana: sin datos de usuarios.
export async function GET() {
  return Response.json(await obtenerAvisos())
}
