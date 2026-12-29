'use client';

import { useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';

// URL del servidor de WebSockets (collabrium-server)
const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3001';

// Intervalo mínimo entre envíos de posición (ms) para no saturar la red
const THROTTLE_MS = 40;

export type Activity = 'typing' | 'dragging' | 'idle';

export interface Cursor {
  id: string;
  name: string;
  color: string;
  /** Emoji elegido como avatar (si no hay, se usan las iniciales). */
  avatar?: string | null;
  x: number;
  y: number;
  activity?: Activity;
  /** Color (clase Tailwind) y texto de la nota que está arrastrando. */
  noteColor?: string;
  noteText?: string;
}

export interface ActivityExtra {
  noteColor?: string;
  noteText?: string;
}

export interface Me {
  id: string;
  name: string;
  color: string;
  avatar?: string | null;
}

/** Clave en localStorage donde se recuerda el avatar elegido. */
export const AVATAR_KEY = 'retro_avatar';

/** Datos de una sala con código (null en la sala pública). */
export interface RoomInfo {
  code: string;
  name: string;
  maxParticipants: number;
  connected: number;
  /** Hora local (ms) en que expira la sala. */
  endsAt: number;
  isDemo?: boolean;
  /** Funciones completas (Premium, demo o trial). Si es false, la sala está en modo Básico. */
  fullFeatures: boolean;
  /** Hora local (ms) en que termina el trial; null si la sala no tiene trial. */
  trialEndsAt: number | null;
}

/** Por qué no se pudo entrar o se terminó la sala. */
export interface RoomEnd {
  code: string;
  message: string;
}

export interface UseLiveCursorsResult {
  roomInfo: RoomInfo | null;
  roomEnd: RoomEnd | null;
  /** Cambia tu avatar (emoji) y avisa a los demás; null = volver a las iniciales. */
  setAvatar: (avatar: string | null) => void;
  /** Envía feedback (puntuación 1-5, comentario e imagen opcional); el servidor lo guarda. */
  sendFeedback: (data: { rating: number; text: string; image?: string }) => Promise<{ ok: boolean; error?: string }>;
  cursors: Record<string, Cursor>;
  participants: Cursor[];
  me: Me | null;
  connected: boolean;
  disconnect: () => void;
  /** Avisa a los demás si estamos escribiendo una nota. */
  setActivity: (activity: Activity, extra?: ActivityExtra) => void;
  /** Avisa a los demás que tiramos confeti en (x, y) en porcentajes 0-1. */
  sendConfetti: (x: number, y: number) => void;
  /** Envía el tablero completo a los demás participantes. */
  sendBoard: (board: unknown) => void;
  /** Envía una reacción (emoji flotante) en la posición horizontal x (0-1). */
  sendReaction: (emoji: string, x: number) => void;
  /** Envía un ping "miren aquí" en (x, y), en porcentajes 0-1 de la ventana. */
  sendPing: (x: number, y: number) => void;
  /** Momento local (ms) en que termina la espera compartida de cada columna. */
  cooldownEnds: Record<string, number>;
  cooldownBy: Record<string, string>;
  /** Emoji temporales junto a cada cursor (clave = id; 'me' = el propio). */
  cursorEmojis: Record<string, string>;
  /** Timer compartido (null si no hay): `endsAt` es una hora local en ms. */
  sharedTimer: { endsAt: number; by: string } | null;
  /** 0.5 = 30 segundos (para pruebas). */
  startTimer: (minutes: 0.5 | 5 | 10 | 15) => void;
  /** Solo el creador: suma (+5) o resta (-5) minutos. */
  adjustTimer: (deltaMin: 5 | -5) => void;
  /** Solo el creador. */
  stopTimer: () => void;
  /** Muestra un emoji junto a tu cursor 2 s (también para los demás). */
  sendCursorEmoji: (emoji: string) => void;
  /**
   * Pide iniciar la espera compartida de una columna (agrupar u ordenar).
   * Devuelve true si te toca a ti; false si otra persona ya la inició.
   */
  requestCooldown: (columnId: string) => Promise<boolean>;
}

/**
 * Hook que conecta con el collabrium-server y comparte/recibe
 * la posición del puntero de cada participante en tiempo real.
 *
 * @param name Nombre del participante local.
 * @param shouldConnect Si false, el socket no se conecta (útil para desloguearse)
 */
export function useLiveCursors(
  name = 'Invitado',
  shouldConnect = true,
  room?: { code: string; token: string }
): UseLiveCursorsResult {
  const roomCode = room?.code;
  const roomToken = room?.token;
  const [roomInfo, setRoomInfo] = useState<RoomInfo | null>(null);
  const [roomEnd, setRoomEnd] = useState<RoomEnd | null>(null);
  const [cursors, setCursors] = useState<Record<string, Cursor>>({});
  const [me, setMe] = useState<Me | null>(null);
  const [connected, setConnected] = useState(false);
  const [cooldownEnds, setCooldownEnds] = useState<Record<string, number>>({});
  const [cooldownBy, setCooldownBy] = useState<Record<string, string>>({});
  const [sharedTimer, setSharedTimer] = useState<{ endsAt: number; by: string } | null>(null);

  // Emoji visibles junto a cada cursor (clave = id; 'me' = el mío)
  const [cursorEmojis, setCursorEmojis] = useState<Record<string, string>>({});
  const emojiTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const cursorsRef = useRef<Record<string, Cursor>>({});
  cursorsRef.current = cursors;
  const mouseRef = useRef({ x: 0, y: 0 });
  const showCursorEmoji = (key: string, emoji: string) => {
    setCursorEmojis((prev) => ({ ...prev, [key]: emoji }));
    clearTimeout(emojiTimers.current[key]);
    emojiTimers.current[key] = setTimeout(() => {
      // Al terminar, el emoji "explota" donde estaba el cursor (lo dibuja ConfettiContextMenu)
      const other = cursorsRef.current[key];
      const x = key === 'me' ? mouseRef.current.x : (other?.x ?? 0) * window.innerWidth;
      const y = key === 'me' ? mouseRef.current.y : (other?.y ?? 0) * window.innerHeight;
      window.dispatchEvent(new CustomEvent('emoji-burst', { detail: { x, y, emoji } }));
      setCursorEmojis((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }, 2000);
  };

  const socketRef = useRef<Socket | null>(null);
  const lastSentRef = useRef(0);
  // Guardamos nuestro id en un ref para que los handlers del socket
  // (que capturan el closure una sola vez) siempre lean el valor actual.
  const myIdRef = useRef<string | null>(null);

  useEffect(() => {
    // Si no debe conectar, desconectar cualquier socket existente
    if (!shouldConnect) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      // Limpiar estado completamente
      myIdRef.current = null;
      setCursors({});
      setCooldownEnds({});
    setCooldownBy({});
    setSharedTimer(null);
      setMe(null);
      setConnected(false);
      setRoomInfo(null);
      return;
    }

    // Desconectar socket anterior si existe
    if (socketRef.current) {
      socketRef.current.removeAllListeners();
      socketRef.current.disconnect();
      socketRef.current = null;
    }

    setRoomEnd(null);
    const socket = io(SOCKET_URL, {
      transports: ['websocket'],
      forceNew: true,
      // En una sala con código se envía el código y la sesión; el servidor valida ambos
      auth: roomCode ? { room: roomCode, token: roomToken } : {},
    });
    socketRef.current = socket;

    // El servidor rechazó la conexión (sin sesión, sala inexistente, vencida, cerrada...)
    socket.on('connect_error', (err: Error & { data?: { code?: string } }) => {
      if (socketRef.current !== socket) return;
      if (err.data?.code) setRoomEnd({ code: err.data.code, message: err.message });
    });
    // Sala llena
    socket.on('room:error', (e: RoomEnd) => {
      if (socketRef.current !== socket) return;
      setRoomEnd({ code: e.code, message: e.message });
    });
    // La sala expiró o el dueño la cerró
    socket.on('room:ended', (e: { reason: string }) => {
      if (socketRef.current !== socket) return;
      setRoomEnd({
        code: e.reason,
        message: e.reason === 'closed' ? 'El dueño cerró la sala.' : 'La sala llegó a su fecha de expiración.',
      });
    });
    // Datos de la sala: el servidor manda los ms restantes (no la hora) para no depender de relojes ajenos
    socket.on(
      'room:info',
      (i: {
        code: string;
        name: string;
        maxParticipants: number;
        connected: number;
        remainingMs: number;
        isDemo?: boolean;
        features?: { full: boolean; trialRemainingMs: number | null };
      }) => {
        setRoomInfo({
          code: i.code,
          name: i.name,
          maxParticipants: i.maxParticipants,
          connected: i.connected,
          endsAt: Date.now() + i.remainingMs,
          isDemo: i.isDemo,
          fullFeatures: i.features?.full ?? true,
          trialEndsAt: i.features?.trialRemainingMs == null ? null : Date.now() + i.features.trialRemainingMs,
        });
      }
    );

    socket.on('connect', () => {
      // Solo el socket activo puede tocar el estado.
      if (socketRef.current !== socket) return;
      setConnected(true);
      myIdRef.current = socket.id ?? null;
      // Estado limpio en cada (re)conexión: current_users lo repuebla.
      setCursors({});
      socket.emit('join', { name, avatar: localStorage.getItem(AVATAR_KEY) ?? undefined });
    });

    socket.on('disconnect', () => {
      if (socketRef.current !== socket) return;
      setConnected(false);
    });

    // Alguien (yo incluido) cambió de avatar
    socket.on('avatar:update', (d: { id: string; avatar: string | null }) => {
      setCursors((prev) => (prev[d.id] ? { ...prev, [d.id]: { ...prev[d.id], avatar: d.avatar } } : prev));
      setMe((prev) => (prev && prev.id === d.id ? { ...prev, avatar: d.avatar } : prev));
    });

    // El servidor nos confirma nuestra identidad
    socket.on('me', (data: Me) => {
      myIdRef.current = data.id;
      setMe(data);
      // Por si el servidor nos envió nuestro propio cursor antes de conocernos
      setCursors((prev) => {
        if (!prev[data.id]) return prev;
        const next = { ...prev };
        delete next[data.id];
        return next;
      });
    });

    const isMe = (id: string) => id === myIdRef.current || id === socket.id;

    // Lista de usuarios que ya estaban conectados al entrar
    socket.on('current_users', (users: Cursor[]) => {
      setCursors((prev) => {
        const next = { ...prev };
        users.forEach((u) => {
          // NUNCA agregar nuestro propio cursor
          if (!isMe(u.id)) {
            next[u.id] = u;
          }
        });
        return next;
      });
    });

    // Un nuevo usuario se unió
    socket.on('user_joined', (user: Cursor) => {
      // NUNCA agregar nuestro propio cursor
      if (!isMe(user.id)) {
        setCursors((prev) => ({ ...prev, [user.id]: user }));
      }
    });

    // Actualización de la posición del cursor de otro usuario
    socket.on('cursor_update', (data: Cursor) => {
      // NUNCA actualizar nuestro propio cursor
      if (!isMe(data.id)) {
        setCursors((prev) => ({ ...prev, [data.id]: data }));
      }
    });

    // Otro usuario tiró confeti: avisamos a la app con un evento de ventana
    socket.on('confetti', (data: { x: number; y: number }) => {
      window.dispatchEvent(new CustomEvent('remote-confetti', { detail: data }));
    });

    // Ping de otro usuario
    socket.on('ping', (data: unknown) => {
      window.dispatchEvent(new CustomEvent('remote-ping', { detail: data }));
    });

    // Esperas compartidas (agrupar / ordenar): el servidor manda los ms RESTANTES
    // y aquí se convierten a una hora local, para no depender de relojes ajenos.
    socket.on('cooldown:state', (left: Record<string, { ms: number; by: string | null }>) => {
      const now = Date.now();
      const entries = Object.entries(left);
      setCooldownEnds(Object.fromEntries(entries.map(([id, v]) => [id, now + v.ms])));
      setCooldownBy(
        Object.fromEntries(entries.filter(([, v]) => v.by).map(([id, v]) => [id, v.by as string]))
      );
    });
    socket.on('cooldown:update', (d: { columnId: string; remainingMs: number; by?: string | null }) => {
      setCooldownEnds((prev) => ({ ...prev, [d.columnId]: Date.now() + d.remainingMs }));
      const who = d.by;
      if (who) setCooldownBy((prev) => ({ ...prev, [d.columnId]: who }));
    });

    // Timer compartido: el servidor manda ms restantes (o null si no hay)
    socket.on('timer:state', (t: { remainingMs: number; by: string } | null) => {
      setSharedTimer(t ? { endsAt: Date.now() + t.remainingMs, by: t.by } : null);
    });

    // Emoji junto al cursor de otro usuario: dura 2 s
    socket.on('cursor:emoji', (d: { id: string; emoji: string }) => {
      showCursorEmoji(d.id, d.emoji);
      const who = cursorsRef.current[d.id];
      window.dispatchEvent(
        new CustomEvent('remote-cursor-emoji', {
          detail: { emoji: d.emoji, name: who?.name, color: who?.color },
        })
      );
    });

    // Reacción de otro usuario
    socket.on('reaction', (data: unknown) => {
      window.dispatchEvent(new CustomEvent('remote-reaction', { detail: data }));
    });

    // Llegó el tablero compartido (al entrar o cuando otro lo modifica)
    socket.on('board:state', (board: unknown) => {
      window.dispatchEvent(new CustomEvent('remote-board', { detail: board }));
    });

    // Un usuario se desconectó: eliminamos su cursor
    socket.on('user_disconnected', (id: string) => {
      setCursors((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    });

    return () => {
      // IMPORTANTE: cerramos el socket de ESTA ejecución del efecto,
      // no socketRef.current (que en StrictMode ya puede apuntar a otro).
      socket.removeAllListeners();
      socket.disconnect();
      if (socketRef.current === socket) {
        socketRef.current = null;
        myIdRef.current = null;
      }
    };
  }, [name, shouldConnect, roomCode, roomToken]);

  // Enviamos la posición del mouse (con throttling)
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      mouseRef.current = { x: e.clientX, y: e.clientY };
      const now = Date.now();
      if (now - lastSentRef.current < THROTTLE_MS) return;
      lastSentRef.current = now;

      const socket = socketRef.current;
      if (!socket?.connected) return;

      // Guardamos porcentajes para que la posición sea consistente
      // entre pantallas de distinto tamaño.
      socket.emit('cursor_move', {
        x: e.clientX / window.innerWidth,
        y: e.clientY / window.innerHeight,
      });
    };

    window.addEventListener('mousemove', handleMouseMove);
    // Durante un arrastre HTML5 el navegador NO dispara mousemove, sí dragover
    window.addEventListener('dragover', handleMouseMove);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('dragover', handleMouseMove);
    };
  }, []);

  const disconnect = () => {
    socketRef.current?.removeAllListeners();
    socketRef.current?.disconnect();
    socketRef.current = null;
    myIdRef.current = null;
    setCursors({});
    setCooldownEnds({});
    setCooldownBy({});
    setSharedTimer(null);
    setMe(null);
    setConnected(false);
  };

  const lastActivityRef = useRef<Activity>('idle');
  const setActivity = (activity: Activity, extra: ActivityExtra = {}) => {
    // Evita emitir en cada tecla: solo cuando cambia
    if (lastActivityRef.current === activity) return;
    lastActivityRef.current = activity;
    socketRef.current?.emit('activity', activity, extra);
  };

  const sendConfetti = (x: number, y: number) => {
    socketRef.current?.emit('confetti', { x, y });
  };

  const sendPing = (x: number, y: number) => {
    socketRef.current?.emit('ping', { x, y });
  };

  const sendReaction = (emoji: string, x: number) => {
    socketRef.current?.emit('reaction', { emoji, x });
  };

  const setAvatar = (avatar: string | null) => {
    if (avatar) localStorage.setItem(AVATAR_KEY, avatar);
    else localStorage.removeItem(AVATAR_KEY);
    socketRef.current?.emit('avatar:set', { avatar });
  };

  const sendCursorEmoji = (emoji: string) => {
    showCursorEmoji('me', emoji);
    socketRef.current?.emit('cursor:emoji', { emoji });
  };

  const startTimer = (minutes: 0.5 | 5 | 10 | 15) => {
    socketRef.current?.emit('timer:start', { minutes });
  };
  const adjustTimer = (deltaMin: 5 | -5) => {
    socketRef.current?.emit('timer:adjust', { deltaMin });
  };
  const stopTimer = () => {
    socketRef.current?.emit('timer:stop');
  };

  const sendFeedback = (data: { rating: number; text: string; image?: string }) =>
    new Promise<{ ok: boolean; error?: string }>((resolve) => {
      const socket = socketRef.current;
      if (!socket?.connected) return resolve({ ok: false, error: 'Sin conexión con el servidor.' });
      socket.timeout(10000).emit(
        'feedback:send',
        data,
        (err: Error | null, res?: { ok: boolean; error?: string }) => {
          if (err || !res) return resolve({ ok: false, error: 'El servidor no respondió.' });
          resolve(res);
        }
      );
    });

  const sendBoard = (board: unknown) => {
    socketRef.current?.emit('board:update', board);
  };

  // Pide al servidor iniciar la espera de una columna. Solo uno gana: el servidor responde
  // ok=false a quien llegue cuando ya hay una espera vigente (y actualiza su contador).
  const requestCooldown = (columnId: string) =>
    new Promise<boolean>((resolve) => {
      const socket = socketRef.current;
      if (!socket?.connected) return resolve(false);
      socket.timeout(5000).emit(
        'cooldown:request',
        { columnId },
        (err: Error | null, res?: { ok: boolean; remainingMs: number; by?: string | null }) => {
          if (err || !res) return resolve(false);
          if (res.remainingMs > 0) {
            setCooldownEnds((prev) => ({ ...prev, [columnId]: Date.now() + res.remainingMs }));
            const who = res.by;
            if (who) setCooldownBy((prev) => ({ ...prev, [columnId]: who }));
          }
          resolve(res.ok);
        }
      );
    });

  const participants = Object.values(cursors).sort((a, b) => a.name.localeCompare(b.name));

  return {
    roomInfo,
    roomEnd,
    sendFeedback,
    cursors,
    participants,
    me,
    connected,
    disconnect,
    setActivity,
    sendConfetti,
    sendBoard,
    sendReaction,
    sendPing,
    cooldownEnds,
    cooldownBy,
    requestCooldown,
    cursorEmojis,
    sendCursorEmoji,
    setAvatar,
    sharedTimer,
    startTimer,
    adjustTimer,
    stopTimer,
  };
}

export default useLiveCursors;
