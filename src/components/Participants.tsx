'use client';

import { useState } from 'react';
import { useLiveCursorsContext } from '@/hooks/LiveCursorsProvider';

// Mismos emojis que acepta el servidor (lista cerrada)
const AVATARS = ['😀', '😎', '🤓', '🥳', '😺', '🐶', '🦊', '🐼', '🐸', '🦄', '🐙', '🚀', '🌟', '🔥', '🍀', '🎧'];

interface ParticipantsProps {
  readonly currentUser?: string | null;
  readonly onLogout?: () => void;
  /** Contenido extra (ej. el timer) que se muestra a la derecha de los avatares. */
  readonly children?: React.ReactNode;
  /** Botones del tour: van justo después del timer. */
  readonly tourComponent?: React.ReactNode;
}

export default function Participants({ currentUser, onLogout, children, tourComponent }: ParticipantsProps) {
  // Reutilizamos el socket compartido en lugar de abrir uno nuevo.
  const { participants: others, me, setAvatar } = useLiveCursorsContext();
  const [showAllParticipants, setShowAllParticipants] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  // Yo primero (marcado como "Tú") y después el resto de conectados
  const myName = me?.name ?? currentUser;
  const everyone = [
    ...(myName
      ? [{ id: me?.id ?? 'me', name: myName, color: me?.color ?? '#6366f1', avatar: me?.avatar ?? null, isMe: true }]
      : []),
    ...others
      .filter((p) => p.id !== me?.id)
      .map((p) => ({ id: p.id, name: p.name, color: p.color, avatar: p.avatar ?? null, isMe: false })),
  ];

  // Hasta 4 avatares apilados; el resto se agrupa en "+N"
  const MAX_VISIBLE = 4;
  const visibleParticipants = everyone.slice(0, MAX_VISIBLE);
  const hiddenCount = Math.max(0, everyone.length - MAX_VISIBLE);

  return (
    <div className="relative flex flex-wrap items-center gap-x-6 gap-y-2">
      {/* Participantes - Avatares en el lado izquierdo */}
      <div className="flex items-center gap-2">
        {/* Avatares apilados (se superponen un poco) */}
        <div className="flex items-center -space-x-3">
          {visibleParticipants.map((participant) => (
            <div key={participant.id} className="group relative hover:z-20">
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-xs border-2 shadow-md group-hover:scale-110 transition-transform cursor-pointer ${
                  participant.isMe ? 'border-yellow-300' : 'border-white'
                }`}
                style={{ backgroundColor: participant.color }}
              >
                {participant.avatar ?? getInitials(participant.name)}
              </div>
              {/* Nombre al pasar el cursor */}
              <span className="pointer-events-none absolute left-1/2 top-full z-30 mt-2 -translate-x-1/2 whitespace-nowrap rounded-md bg-gray-900 px-2 py-1 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                {participant.name}
                {participant.isMe && ' (Tú)'}
              </span>
            </div>
          ))}
        </div>

        {/* Botón para ver más participantes */}
        {hiddenCount > 0 && (
          <button
            type="button"
            onClick={() => setShowAllParticipants(!showAllParticipants)}
            className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white font-bold text-xs border-2 border-white/50 shadow-md transition-all hover:scale-110"
            title={`${hiddenCount} participante${hiddenCount > 1 ? 's' : ''} más`}
          >
            +{hiddenCount}
          </button>
        )}

        {/* Dropdown con todos los participantes */}
        {showAllParticipants && (
          <div className="absolute top-full left-0 mt-2 w-56 bg-white dark:bg-gray-800 rounded-lg shadow-xl z-50 overflow-hidden border border-gray-200 dark:border-gray-700">
            <div className="p-3 border-b border-gray-200 dark:border-gray-700">
              <h4 className="text-sm font-bold text-gray-800 dark:text-white">
                Participantes ({everyone.length})
              </h4>
            </div>
            <div className="max-h-64 overflow-y-auto space-y-1 p-2">
              {everyone.map((participant) => (
                <div
                  key={participant.id}
                  className="flex items-center gap-2 p-2 bg-gray-50 dark:bg-gray-700 rounded hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
                >
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-xs flex-shrink-0"
                    style={{ backgroundColor: participant.color }}
                  >
                    {participant.avatar ?? getInitials(participant.name)}
                  </div>
                  <span className="text-sm text-gray-800 dark:text-white font-medium truncate">
                    {participant.name}
                    {participant.isMe && ' (Tú)'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* A la derecha de los avatares (ej. el timer) */}
      {children}

      {tourComponent}

      {/* Usuario actual - en el lado derecho */}
      {currentUser && (
        <div className="relative ml-auto">
          <button
            type="button"
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2 bg-white/20 hover:bg-white/30 text-white px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer border border-white/30"
          >
            <span className="text-lg">{me?.avatar ?? '👤'}</span>
            <span className="text-sm">{currentUser}</span>
            <span className={`text-xs transform transition-transform ${showUserMenu ? 'rotate-180' : ''}`}>
              ▼
            </span>
          </button>

          {/* Dropdown menu para desloguear */}
          {showUserMenu && (
            <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-gray-800 rounded-lg shadow-xl z-50 overflow-hidden border border-gray-200 dark:border-gray-700">
              {/* Selector de avatar */}
              <div className="p-3 border-b border-gray-200 dark:border-gray-700">
                <p className="mb-2 text-xs font-bold text-gray-700 dark:text-gray-200">🎭 Tu avatar</p>
                <div className="grid grid-cols-8 gap-1">
                  {AVATARS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setAvatar(emoji)}
                      aria-label={`Elegir avatar ${emoji}`}
                      aria-pressed={me?.avatar === emoji}
                      className={`flex h-7 w-7 items-center justify-center rounded-md text-lg transition-transform hover:scale-110 ${
                        me?.avatar === emoji
                          ? 'bg-indigo-100 ring-2 ring-indigo-500 dark:bg-indigo-900/50'
                          : 'hover:bg-gray-100 dark:hover:bg-gray-700'
                      }`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
                {me?.avatar && (
                  <button
                    type="button"
                    onClick={() => setAvatar(null)}
                    className="mt-2 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-300"
                  >
                    Usar mis iniciales
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowUserMenu(false);
                  // Limpiar localStorage antes de hacer logout
                  localStorage.removeItem('retro_user_name');
                  onLogout?.();
                }}
                className="w-full text-left px-4 py-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 font-medium transition-colors text-sm"
              >
                🚪 Desloguear
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
