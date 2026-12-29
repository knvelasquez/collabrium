import { useRef } from 'react';

/**
 * Límite de usos: `max` intentos y, al gastar el último, espera `lockMs`.
 * `tryUse()` devuelve 0 si se puede usar (y lo registra) o los segundos que faltan.
 * Se lleva en este navegador: recargar la página lo reinicia.
 */
export function useUseLimit(max = 3, lockMs = 60_000) {
  const used = useRef(0);
  const lockedUntil = useRef(0);

  const tryUse = (): number => {
    const now = Date.now();
    if (lockedUntil.current > now) return Math.ceil((lockedUntil.current - now) / 1000);
    if (lockedUntil.current) {
      // La espera terminó: se recuperan los intentos
      lockedUntil.current = 0;
      used.current = 0;
    }
    used.current += 1;
    if (used.current >= max) lockedUntil.current = now + lockMs;
    return 0;
  };

  return { tryUse };
}
