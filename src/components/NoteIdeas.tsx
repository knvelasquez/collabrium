'use client';

import { useEffect, useState } from 'react';

// Espera entre usos, por usuario
const COOLDOWN_MS = 30_000;

interface NoteIdeasProps {
  /** Texto que la persona lleva escrito (puede estar vacío). */
  readonly draft: string;
  /** Se llama con la idea elegida. */
  readonly onPick: (idea: string) => void;
}

/** Botón 💡 que pide ideas a la IA para empezar una nota. Uso cada 30 s. */
export default function NoteIdeas({ draft, onPick }: NoteIdeasProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [ideas, setIdeas] = useState<string[]>([]);
  const [source, setSource] = useState<'ai' | 'local' | null>(null);
  const [endsAt, setEndsAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (endsAt <= Date.now()) return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [endsAt]);

  const left = Math.max(0, Math.ceil((endsAt - now) / 1000));

  const request = async () => {
    setOpen(true);
    setLoading(true);
    const start = Date.now();
    setNow(start);
    setEndsAt(start + COOLDOWN_MS);
    try {
      const res = await fetch('/api/note-ideas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          draft,
          previous: ideas,
          room: /^\/room\/([A-Z0-9]+)/i.exec(window.location.pathname)?.[1],
          token: localStorage.getItem('collabrium_token') ?? undefined,
        }),
      });
      const data = (await res.json()) as { ideas?: string[]; source?: 'ai' | 'local' };
      setIdeas(data.ideas ?? []);
      setSource(data.source ?? 'local');
    } catch {
      setIdeas([]);
      setSource(null);
    } finally {
      setLoading(false);
    }
  };

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (loading) return;
    // En espera: solo abre/cierra las ideas que ya tenías
    if (left > 0) setOpen((v) => !v);
    else void request();
  };

  return (
    <div className="group/ideas absolute -right-3 top-14 z-20" draggable={false}>
      <button
        type="button"
        draggable={false}
        onClick={handleClick}
        aria-label="Sugerencias con IA para tu nota"
        className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-lg shadow-lg transition-shadow hover:shadow-xl dark:bg-gray-700"
      >
        {left > 0 && !loading ? <span className="text-xs font-bold text-gray-600 dark:text-gray-200">{left}s</span> : '💡'}
      </button>

      {/* Tooltip con el mismo estilo del botón de mostrar/ocultar */}
      {!open && (
        <div
          role="tooltip"
          className="pointer-events-none absolute right-0 top-full z-30 mt-2 w-60 rounded-lg bg-gray-900 px-3 py-2 text-xs leading-snug text-white opacity-0 shadow-xl transition-opacity group-hover/ideas:opacity-100"
        >
          <p className="font-bold">💡 Ayuda para crear la nota</p>
          <p className="mt-0.5 text-gray-300">Te sugiere ideas con IA para empezar o continuar tu nota.</p>
          <p className="mt-1 text-amber-300">
            {left > 0 ? `⏳ Nuevas ideas en ${left}s.` : '👉 Clic para ver ideas.'}
          </p>
        </div>
      )}

      {open && (
        <div
          className="absolute right-0 top-full z-30 mt-2 w-72 cursor-default rounded-lg bg-white p-3 text-left shadow-xl ring-1 ring-gray-200 dark:bg-gray-800 dark:ring-gray-700"
          onClick={(e) => e.stopPropagation()}
          aria-live="polite"
        >
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-bold text-gray-800 dark:text-white">
              💡 Ideas {source === 'ai' ? 'con IA' : ''}
            </p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Cerrar ideas"
              className="text-xs text-gray-500 hover:text-gray-800 dark:hover:text-white"
            >
              ✕
            </button>
          </div>

          {loading && <p className="text-xs text-gray-500">Pensando ideas…</p>}
          {!loading && ideas.length === 0 && (
            <p className="text-xs text-gray-500">No se pudieron cargar ideas. Inténtalo de nuevo en {left}s.</p>
          )}
          {!loading && ideas.length > 0 && (
            <ul className="space-y-1">
              {ideas.map((idea) => (
                <li key={idea}>
                  <button
                    type="button"
                    onClick={() => {
                      onPick(idea);
                      setOpen(false);
                    }}
                    className="w-full rounded-md bg-gray-50 px-2 py-1.5 text-left text-xs text-gray-800 hover:bg-indigo-100 dark:bg-gray-700 dark:text-gray-100 dark:hover:bg-indigo-900/50"
                  >
                    {idea}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-[10px] text-gray-400">
            {left > 0 ? `Nuevas ideas en ${left}s` : 'Puedes pedir nuevas ideas ahora'}
          </p>
        </div>
      )}
    </div>
  );
}
