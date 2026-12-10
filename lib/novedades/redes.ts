export interface Redes { x?: string; instagram?: string; facebook?: string }

// Fuentes que son el blog oficial de la empresa o institución (llave = nombre en FUENTES).
// Las cuentas se tomaron de los enlaces que cada una pone en su propio sitio; la que no los publica se queda sin íconos.
export const OFICIALES: Record<string, Redes> = {
  OpenAI: { x: 'OpenAI', instagram: 'openai' },
  'Google AI Blog': { x: 'google', instagram: 'google', facebook: 'Google' },
  'Google DeepMind': {},
  'NVIDIA Blog': { x: 'nvidia', instagram: 'nvidia', facebook: 'NVIDIA' },
  Microsoft: {},
  Meta: { facebook: 'MetaNewsroom' },
  AWS: { x: 'awscloud', instagram: 'amazonwebservices', facebook: 'amazonwebservices' },
  'Hugging Face': { x: 'huggingface' },
  'Mistral AI': { x: 'mistralai' },
  GitHub: { x: 'github', instagram: 'github' },
  CISA: { x: 'CISAgov', instagram: 'cisagov', facebook: 'CISA' },
  'Kali Linux': { x: 'kalilinux', instagram: 'kalilinux', facebook: 'KaliLinux' },
  'Microsoft Security': { x: 'msftsecurity' },
  'Google Seguridad': { x: 'google', instagram: 'google', facebook: 'Google' },
  Cloudflare: { x: 'cloudflare' },
  'n8n Blog': { x: 'n8n_io', instagram: 'n8n.io', facebook: 'n8nio' },
  'Zapier Blog': { x: 'zapier', facebook: 'ZapierApp' },
  'Power Automate': {},
  Ubuntu: { x: 'ubuntu', instagram: 'ubuntu_os', facebook: 'ubuntulinux' },
  'Fedora Magazine': { x: 'fedora', instagram: 'thefedoraproject', facebook: 'TheFedoraProject' },
  'Red Hat': { x: 'RedHat', instagram: 'red_hat', facebook: 'RedHat' },
}
