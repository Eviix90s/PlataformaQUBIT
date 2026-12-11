import { User } from "lucide-react";

/** Foto de perfil o, sin foto, el ícono de usuario. Decorativa: el nombre va escrito al lado. */
export default function Foto({ foto, className = "" }: { foto: string; className?: string }) {
  return foto ? (
    // La foto es un data: guardado en este navegador; como fondo no pasa por el optimizador de imágenes.
    <span aria-hidden="true" className={`block shrink-0 bg-surface-2 bg-cover bg-center ${className}`} style={{ backgroundImage: `url("${foto}")` }} />
  ) : (
    <span aria-hidden="true" className={`flex shrink-0 items-center justify-center bg-linear-135 from-logro to-violet text-on-logro ${className}`}>
      <User className="size-1/2" />
    </span>
  );
}
