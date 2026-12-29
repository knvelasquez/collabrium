'use client';

import { useEffect, useState } from 'react';
import { useLiveCursorsContext } from '@/hooks/LiveCursorsProvider';

interface LiveCursorsProps {
  /** Si false, no se dibujan los punteros. */
  shouldConnect?: boolean;
}

/**
 * Renderiza en tiempo real los punteros de todos los participantes
 * conectados a la sala mediante el collabrium-server.
 *
 * Debe colocarse una sola vez en la página de la sala.
 */
export default function LiveCursors({ shouldConnect = true }: Readonly<LiveCursorsProps>) {
  // Socket compartido: NO abrimos una conexión propia.
  const { cursors, me, connected, cursorEmojis } = useLiveCursorsContext();

  // Posición de mi propio mouse, para pintar mi emoji a su lado
  const [mouse, setMouse] = useState({ x: 0, y: 0 });
  useEffect(() => {
    const onMove = (e: MouseEvent) => setMouse({ x: e.clientX, y: e.clientY });
    window.addEventListener('mousemove', onMove);
    window.addEventListener('dragover', onMove);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('dragover', onMove);
    };
  }, []);

  return (
    <>
      {/* Indicador de conexión 
      <div className="fixed bottom-4 right-4 z-[9998] flex items-center gap-2 rounded-full bg-white/90 dark:bg-gray-800/90 px-3 py-1.5 text-xs font-medium shadow-md backdrop-blur">
        <span
          className={`inline-block h-2.5 w-2.5 rounded-full ${
            connected ? 'bg-green-500 animate-pulse' : 'bg-red-500'
          }`}
        />
        {connected ? 'En vivo' : 'Desconectado'}
      </div>*/}

      {/* Mi propio emoji junto a mi mouse */}
      {cursorEmojis.me && (
        <div className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden">
          <span
            className="cursor-emoji absolute text-3xl drop-shadow-lg"
            style={{ transform: `translate(${mouse.x + 16}px, ${mouse.y - 34}px)` }}
          >
            {cursorEmojis.me}
          </span>
        </div>
      )}
      <style>{`
        @keyframes cursor-emoji-pop {
          0% { opacity: 0; scale: 0.4; }
          15% { opacity: 1; scale: 1.2; }
          30% { scale: 1; }
          85% { opacity: 1; }
          100% { opacity: 0; }
        }
        .cursor-emoji { animation: cursor-emoji-pop 2s ease-out forwards; }
      `}</style>

      {/* Punteros de los demás participantes */}
      {shouldConnect && (
        <div className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden">
          {Object.values(cursors)
            .filter((cursor) => cursor.id !== me?.id)
            .map((cursor) => (
            <div
              key={cursor.id}
              className="absolute transition-transform duration-75 ease-linear"
              style={{
                transform: `translate(${cursor.x * 100}vw, ${cursor.y * 100}vh)`,
              }}
            >
              {/* Icono del cursor */}
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="drop-shadow-md"
              >
                <path
                  d="M5.5 3.5L19 11L12.5 12.5L9.5 19L5.5 3.5Z"
                  fill={cursor.color}
                  stroke="white"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
              </svg>

              {/* Etiqueta con el nombre */}
              <span
                className="ml-4 -mt-1 inline-block whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-semibold text-white shadow-md"
                style={{ backgroundColor: cursor.color }}
              >
                {cursor.name}
                {cursor.activity === 'typing' && ' escribiendo...'}
              </span>

              {cursorEmojis[cursor.id] && (
                <span className="cursor-emoji absolute left-5 -top-7 text-3xl drop-shadow-lg">
                  {cursorEmojis[cursor.id]}
                </span>
              )}

              {/* Nota fantasma translúcida que acompaña al cursor mientras la arrastra */}
              {cursor.activity === 'dragging' && (
                <div
                  className={`${cursor.noteColor ?? 'bg-yellow-200'} ml-3 mt-2 w-44 min-h-[80px] rotate-3 rounded-xl p-3 opacity-60 shadow-xl ring-2 ring-white/60`}
                >
                  <p className="select-none text-lg font-bold tracking-wider text-gray-600">
                    ••••••••••
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
