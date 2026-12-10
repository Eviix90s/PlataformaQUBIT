import type { CategoriaNovedad } from './tipos'

export interface Fuente { nombre: string; url: string; categoria: CategoriaNovedad; idioma: 'es' | 'en'; esGoogleNoticias?: boolean }

const googleNoticias = (consulta: string) =>
  `https://news.google.com/rss/search?q=${encodeURIComponent(consulta)}&hl=es-419&gl=MX&ceid=MX:es-419`

const gn = (consulta: string, categoria: CategoriaNovedad): Fuente =>
  ({ nombre: 'Google Noticias', url: googleNoticias(consulta), categoria, idioma: 'es', esGoogleNoticias: true })

export const FUENTES: Fuente[] = [
  gn('inteligencia artificial generativa', 'ia'),
  gn('Claude Anthropic', 'ia'),
  gn('ChatGPT', 'ia'),
  gn('Gemini Google', 'ia'),
  { nombre: 'Google AI Blog', url: 'https://blog.google/technology/ai/rss/', categoria: 'ia', idioma: 'en' },
  { nombre: 'NVIDIA Blog', url: 'https://blogs.nvidia.com/feed/', categoria: 'ia', idioma: 'en' },
  { nombre: 'OpenAI', url: 'https://openai.com/news/rss.xml', categoria: 'ia', idioma: 'en' },
  { nombre: 'WeLiveSecurity', url: 'https://www.welivesecurity.com/es/rss/feed/', categoria: 'ciberseguridad', idioma: 'es' },
  gn('ciberseguridad', 'ciberseguridad'),
  { nombre: 'n8n Blog', url: 'https://blog.n8n.io/rss/', categoria: 'automatizacion', idioma: 'en' },
  { nombre: 'Zapier Blog', url: 'https://zapier.com/blog/feeds/latest/', categoria: 'automatizacion', idioma: 'en' },
  gn('automatización con inteligencia artificial', 'automatizacion'),
  { nombre: 'Ubunlog', url: 'https://ubunlog.com/feed/', categoria: 'linux', idioma: 'es' },
  { nombre: 'Linux Adictos', url: 'https://www.linuxadictos.com/feed', categoria: 'linux', idioma: 'es' },
  gn('Linux', 'linux'),
]

export const URLS_DEVPOST = ['Machine Learning/AI', 'Cybersecurity'].map(
  (tema) => `https://devpost.com/api/hackathons?status[]=upcoming&status[]=open&order_by=deadline&per_page=10&themes[]=${encodeURIComponent(tema)}`,
)
