'use client';

import { useEffect, useRef, useState } from 'react';
import { useLiveCursorsContext } from '@/hooks/LiveCursorsProvider';

const MAX_TEXT = 1000;
const MAX_SIDE = 1280; // la imagen se reduce a este tamaño máximo antes de subirla
const RATING_LABELS = ['Muy mal', 'Mal', 'Regular', 'Bien', 'Excelente'];

/** Lee una imagen, la reduce y la devuelve como data URL JPEG (liviana para subirla). */
function compressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        return reject(new Error('canvas'));
      }
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('imagen'));
    };
    img.src = url;
  });
}

/** Botón flotante (esquina inferior derecha) para dejar feedback: puntuación, comentario e imagen. */
export default function ConnectionStatus() {
  const { sendFeedback, connected } = useLiveCursorsContext();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [text, setText] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  }, []);

  const reset = () => {
    setRating(0);
    setHover(0);
    setText('');
    setImage(null);
    setError('');
  };

  const attach = async (file: File | null | undefined) => {
    if (!file?.type.startsWith('image/')) return;
    try {
      setImage(await compressImage(file));
      setError('');
    } catch {
      setError('No se pudo leer la imagen.');
    }
  };

  // Pegar una imagen (Ctrl/Cmd+V) estando en el cuadro de texto
  const onPaste = (e: React.ClipboardEvent) => {
    const item = Array.from(e.clipboardData.items).find((i) => i.type.startsWith('image/'));
    if (!item) return;
    e.preventDefault();
    void attach(item.getAsFile());
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0) return setError('Primero elige una puntuación de 1 a 5.');
    setSending(true);
    setError('');
    const res = await sendFeedback({ rating, text: text.trim(), image: image ?? undefined });
    setSending(false);
    if (!res.ok) return setError(res.error ?? 'No se pudo enviar.');
    reset();
    setSent(true);
    closeTimer.current = setTimeout(() => {
      setSent(false);
      setOpen(false);
    }, 2000);
  };

  const shown = hover || rating;

  return (
    <div className="fixed bottom-4 right-4 z-[9998] flex flex-col items-end gap-2">
      {open && (
        <section
          aria-label="Enviar feedback"
          className="flex w-80 flex-col overflow-hidden rounded-xl border border-blue-200 bg-white shadow-2xl dark:border-blue-900 dark:bg-gray-800"
        >
          <header className="flex shrink-0 items-center justify-between bg-indigo-600 px-4 py-2 text-white">
            <p className="text-sm font-bold">💬 Tu feedback</p>
            <button type="button" onClick={() => setOpen(false)} aria-label="Cerrar" className="text-sm hover:opacity-80">
              ✕
            </button>
          </header>

          {sent ? (
            <div className="px-4 py-10 text-center">
              <p className="text-4xl">🎉</p>
              <p className="mt-2 text-sm font-semibold text-gray-800 dark:text-gray-100">¡Gracias por tu feedback!</p>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Quedó guardado para revisarlo luego.</p>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-3 p-4">
              {/* 1. Puntuación: va primero y es obligatoria */}
              <div>
                <p className="mb-1 text-xs font-semibold text-gray-700 dark:text-gray-200">
                  1. ¿Cómo valoras la retro? <span className="text-red-500">*</span>
                </p>
                <div className="flex items-center gap-1" onMouseLeave={() => setHover(0)}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      onMouseEnter={() => setHover(n)}
                      aria-label={`${n} de 5: ${RATING_LABELS[n - 1]}`}
                      aria-pressed={rating === n}
                      className={`text-3xl leading-none transition-transform hover:scale-110 ${
                        n <= shown ? 'text-amber-400' : 'text-gray-300 dark:text-gray-600'
                      }`}
                    >
                      ★
                    </button>
                  ))}
                  <span className="ml-2 text-xs text-gray-500 dark:text-gray-400">
                    {shown ? RATING_LABELS[shown - 1] : ''}
                  </span>
                </div>
              </div>

              {/* 2. Comentario e imagen: se desbloquean al puntuar */}
              <div className={rating === 0 ? 'pointer-events-none opacity-40' : ''}>
                <p className="mb-1 text-xs font-semibold text-gray-700 dark:text-gray-200">2. Cuéntanos más (opcional)</p>
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onPaste={onPaste}
                  maxLength={MAX_TEXT}
                  rows={4}
                  disabled={rating === 0}
                  placeholder="Escribe tu comentario o pega una imagen (Ctrl/Cmd+V)…"
                  aria-label="Comentario"
                  className="w-full resize-none rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-indigo-400 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-100"
                />

                {image ? (
                  <div className="relative mt-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={image} alt="Imagen adjunta" className="max-h-32 w-full rounded-lg object-contain ring-1 ring-gray-200 dark:ring-gray-700" />
                    <button
                      type="button"
                      onClick={() => setImage(null)}
                      aria-label="Quitar imagen"
                      className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-xs font-bold text-white"
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <label className="mt-2 inline-block cursor-pointer text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-300">
                    📎 Adjuntar imagen
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        void attach(e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                  </label>
                )}
              </div>

              {error && (
                <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={sending || !connected || rating === 0}
                className="w-full rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-40"
              >
                {sending ? 'Enviando…' : 'Enviar feedback'}
              </button>
              {!connected && <p className="text-center text-[11px] text-red-500">Sin conexión con el servidor.</p>}
            </form>
          )}
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Cerrar feedback' : 'Abrir feedback'}
        aria-expanded={open}
        className="flex items-center gap-2 rounded-full bg-white/90 px-4 py-2 text-sm font-semibold text-gray-800 shadow-lg backdrop-blur transition-colors hover:bg-gray-100 dark:bg-gray-800/90 dark:text-gray-100 dark:hover:bg-gray-700"
      >
        <span
          className={`inline-block h-2.5 w-2.5 rounded-full ${connected ? 'animate-pulse bg-green-500' : 'bg-red-500'}`}
          title={connected ? 'Conectado' : 'Sin conexión'}
        />
        <span>💬 Feedback</span>
      </button>
    </div>
  );
}
