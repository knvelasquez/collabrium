'use client';

import { useEffect, useRef } from 'react';
import { useLiveCursorsContext } from '@/hooks/LiveCursorsProvider';

interface BoardSyncProps<T> {
  /** Estado actual del tablero local. */
  readonly board: T;
  /** Se llama cuando otro usuario cambió el tablero. */
  readonly onRemote: (board: T) => void;
}

/**
 * Sincroniza el tablero por socket (no renderiza nada).
 * - Al recibir un tablero remoto lo aplica con `onRemote`.
 * - Al cambiar el tablero local lo envía a los demás.
 * Para no enviar de vuelta lo que acabamos de recibir (bucle infinito),
 * se compara con el último JSON recibido/enviado.
 */
export default function BoardSync<T>({ board, onRemote }: BoardSyncProps<T>) {
  const { sendBoard, connected } = useLiveCursorsContext();
  const lastJson = useRef('');
  const synced = useRef(false);
  const sendRef = useRef(sendBoard);
  const remoteRef = useRef(onRemote);
  sendRef.current = sendBoard;
  remoteRef.current = onRemote;

  // Recibir
  useEffect(() => {
    const handler = (e: Event) => {
      const incoming = (e as CustomEvent<T>).detail;
      lastJson.current = JSON.stringify(incoming);
      synced.current = true;
      remoteRef.current(incoming);
    };
    window.addEventListener('remote-board', handler);
    return () => window.removeEventListener('remote-board', handler);
  }, []);

  // Al desconectarse, esperar el tablero del servidor antes de volver a enviar
  useEffect(() => {
    if (!connected) synced.current = false;
  }, [connected]);

  // Enviar
  useEffect(() => {
    // Hasta recibir el tablero inicial no enviamos: evitaría borrar el de los demás
    if (!synced.current) return;
    const json = JSON.stringify(board);
    if (json === lastJson.current) return;
    lastJson.current = json;
    sendRef.current(board);
  }, [board]);

  return null;
}
