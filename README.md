# QUBIT — plataforma

Aplicación web de QUBIT: cursos cortos con actividades interactivas para docentes. Next.js 16 (App Router), React 19, TypeScript y Tailwind CSS 4. El avance se guarda en el navegador de cada persona (`localStorage`); las cuentas (Supabase) son opcionales, ver «Cuentas».

## Requisitos

- Node.js 22 (hay un `.nvmrc`: `nvm use`)
- npm

## Uso

Todos los comandos se ejecutan dentro de `plataforma/`.

| Comando | Qué hace |
|---|---|
| `npm install` | Instala las dependencias |
| `npm run dev` | Servidor de desarrollo en <http://localhost:3000> |
| `npm run test` | Pruebas con Vitest |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Revisión de tipos |
| `npm run build` | Valida el contenido y genera la versión de producción |
| `npm run start` | Sirve la versión de producción ya generada |

Antes de subir cambios deben pasar `test`, `lint`, `tsc` y `build`.

## Carpetas

| Carpeta | Contenido |
|---|---|
| `app/` | Páginas: Entrar (raíz `/`), Mi aprendizaje (`/tablero`), Perfil, cursos, lecciones y aviso de privacidad (`/privacidad`) |
| `components/` | Interfaz, bloques de lección y actividades (un archivo por tipo) |
| `content/cursos/` | Cursos y lecciones en YAML |
| `lib/` | Carga y validación del contenido, progreso, XP y preferencias |
| `tests/` | Pruebas, en espejo de `lib/` y `components/` |

## Cuentas

Las cuentas usan Supabase Auth (correo y contraseña, código por correo, Google y GitHub) con comprobación anti-bots de Cloudflare Turnstile. Los correos salen por Resend.

**Variables de entorno.** Copia `.env.example` a `.env.local` y llena las tres (son públicas; nunca pongas aquí claves secretas):

| Variable | De dónde sale |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase, Project Settings > API |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase, Project Settings > API (clave publicable) |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Cloudflare Turnstile (clave del sitio) |

Sin ellas la app corre igual, solo con modo invitado: el avance se queda en el navegador. En producción van en Vercel > Environment Variables.

**Configuración fuera del código** (la hace quien administra el proyecto):

1. Supabase > Authentication > URL Configuration: Site URL `https://qubitlabtec.com`; Redirect URLs `https://qubitlabtec.com/**`, `https://www.qubitlabtec.com/**` y `http://localhost:3001/**`.
2. Supabase > Authentication > Emails > SMTP: host `smtp.resend.com`, puerto `465`, usuario `resend`, contraseña una clave de Resend solo de envío, remitente `QUBIT <no-responder@qubitlabtec.com>`.
3. Supabase > Emails > Templates: pegar cada HTML de `correos/` con su asunto. La plantilla Magic Link lleva `codigo-verificacion.html` (es el código de entrada). Activar los avisos de seguridad.
4. Supabase > Sign In / Providers > Email: **Confirm email** activado (debe quedar así), contraseña mínima de 8, código de 6 dígitos con vigencia de 10 minutos.
5. Google Cloud: cliente OAuth web con la URI de regreso `https://<proyecto>.supabase.co/auth/v1/callback`; pegar ID y secreto en Supabase > Providers > Google.
6. GitHub > Settings > Developer settings > OAuth Apps: misma URI de regreso; pegar ID y secreto en Supabase > Providers > GitHub.
7. Cloudflare Turnstile: widget con los dominios `qubitlabtec.com` y `localhost`. La clave del sitio va a Vercel y a `.env.local`; la secreta, a Supabase > Attack Protection.
8. Vercel > Environment Variables: las tres `NEXT_PUBLIC_…`.
9. Supabase > Rate Limits: subir el límite de correos por hora si el valor por defecto es bajo.
10. Supabase > Authentication > Multi-Factor: **TOTP y Phone en "Disabled"** hasta la entrega 3. Con solo la contraseña, alguien podría inscribir su propia app autenticadora por la API.

## Agregar una lección

1. **Declárala en el temario.** En `content/cursos/<curso>/curso.yaml`, agrega la lección al módulo que le toca:

   ```yaml
   lecciones:
     - { id: m1l1, titulo: "¿Qué es la IA Generativa?", minutos: 8 }
   ```

2. **Crea su archivo** en `content/cursos/<curso>/<modulo>/<leccion>.yaml`; el nombre es el `id` de la lección (por ejemplo `content/cursos/ia-generativa/m1/m1l1.yaml`). Una lección es una lista de bloques, y cada bloque lleva un `id` que no se repite dentro del archivo:

   ```yaml
   bloques:
     - discriminant: texto
       value:
         id: t1
         markdown: |
           Una idea breve, en 150 palabras o menos.
     - discriminant: opcionMultiple
       value:
         id: om1
         pregunta: "¿Cuánto debe durar un bloque de texto?"
         opciones:
           - { texto: "150 palabras o menos", correcta: true, retro: "Así se lee de una sola vez." }
           - { texto: "Lo que haga falta", correcta: false, retro: "Si es largo, divídelo en dos bloques." }
   ```

3. **Valida.** `npm run test` revisa todo `content/`. `npm run build` hace la misma revisión antes de compilar (`prebuild`) y se detiene si algo falla.

Mientras una lección no tenga archivo, aparece en el temario como «En preparación» y no se puede abrir.

### Tipos de bloque

| Tipo (`discriminant`) | Para qué sirve |
|---|---|
| `texto` | Explicación en Markdown, máximo 150 palabras |
| `gancho` | Pregunta que abre la lección |
| `aula` | Idea para llevar a la clase |
| `video` | Video incrustado (solo URL `https`) |
| `opcionMultiple` | Pregunta con opciones y retroalimentación para cada una |
| `verdaderoFalso` | Tarjetas de verdadero o falso |
| `ordenar` | Poner pasos en orden |
| `relacionar` | Unir pares |
| `completar` | Llenar huecos `[[respuesta]]` con un banco de opciones |
| `acertijo` | Resolver un enigma, con pistas |
| `phishing` | Bandeja de correos: decidir cuáles son engaño y por qué |
| `terminal` | Terminal simulada, comando por comando |
| `comparador` | Comparar dos prompts y sus respuestas |
| `reflexion` | Respuesta abierta que se guarda en el navegador |

Los campos exactos de cada tipo están en `lib/contenido/esquema.ts`; `content/cursos/ia-generativa/m0/` tiene un ejemplo de cada uno.

### Qué revisa la validación

Si algo falla, el mensaje nombra el archivo. Entre otras cosas revisa:

- campos faltantes o YAML mal escrito;
- textos de más de 150 palabras;
- `id` repetidos (bloques, lecciones o módulos);
- un archivo de lección que no está en `curso.yaml`;
- actividades que no se podrían resolver (sin opción correcta, respuestas que no están en el banco, pares repetidos, terminal sin pasos, correo de phishing sin señales);
- videos cuya URL no es `https`.
