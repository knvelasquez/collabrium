'use client';

import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

interface Step {
  readonly icon: string;
  readonly title: string;
  readonly text: string;
  /** Selector CSS del elemento a resaltar (si no existe, se muestra centrado). */
  readonly selector?: string;
}

const STEPS: readonly Step[] = [
  { icon: '👋', title: 'Bienvenido a Collabrium', text: 'Un tablero de retrospectiva en tiempo real. Te muestro cada parte de arriba hacia abajo.' },
  { icon: '⏱️', title: 'Temporizador compartido', text: 'Inicia un timer para todos. Quien lo inicia puede sumar, restar o detenerlo.', selector: '[title^="Iniciar un timer"], [title="Detener el timer para todos"]' },
  { icon: '📝', title: 'Crea tu nota', text: 'Escribe aquí tu nota, elige color y columna, y personalízala con ánimo, sticker, forma, fuente o firma anónima.', selector: 'textarea' },
  { icon: '💡', title: 'Ideas con IA', text: 'Si no sabes qué escribir, pide sugerencias. Puedes usarlo cada 30 segundos.', selector: '[aria-label="Sugerencias con IA para tu nota"]' },
  { icon: '👁️', title: 'Mostrar / ocultar notas', text: 'Mantén las notas ocultas mientras el equipo escribe y revélalas todas juntas.', selector: '[aria-label$="todas las notas"]' },
  { icon: '↔️', title: 'Ampliar la vista', text: 'Usa todo el ancho de la pantalla. Se recuerda tu preferencia.', selector: '[aria-label*="Ampliar a todo"], [aria-label^="Reducir a la vista"]' },
  { icon: '🧭', title: 'Guía de la retro', text: 'Te dice en qué fase está la sesión y qué toca hacer.', selector: '[aria-label="Guía de la retro"]' },
  { icon: '📡', title: 'Actividad en vivo', text: 'Las últimas acciones del equipo: reacciones, pings, confeti y quién está escribiendo o moviendo notas.', selector: '[aria-label="Actividad en vivo"]' },
  { icon: '🗂️', title: 'Ver tablero como imagen', text: 'Genera una imagen PNG del tablero con notas y reacciones, y descárgala.', selector: '[title^="Ver el tablero"], [title^="Añade notas"]' },
  { icon: '✨', title: 'Agrupar con IA', text: 'Está en el menú lateral de cada columna. Agrupa automáticamente las notas parecidas (con las notas visibles). También puedes soltar una nota sobre otra.', selector: '[aria-label="Agrupar notas similares de esta columna"]' },
  { icon: '🎯', title: 'Marcar accionable', text: 'Actívalo y haz clic en una nota o grupo para convertirlo en una tarea que luego puedes exportar.', selector: '[aria-label="Marcar una nota o grupo como accionable"]' },
  { icon: '📊', title: 'Ordenar por reacciones', text: 'Ordena la columna dejando arriba las notas con más reacciones.', selector: '[aria-label="Ordenar por reacciones"]' },
  { icon: '👍', title: 'Reacciones en notas', text: 'Cada nota tiene sus propias reacciones; mira quién reaccionó.', selector: '[aria-label^="Reaccionar con"]' },
  { icon: '🙌', title: 'Reacciones al equipo', text: 'Reacciona con emojis que todos ven en vivo. Límite de 3 por minuto.', selector: '[aria-label^="Reaccionar:"]' },
  { icon: '🖱️', title: 'Emoji junto a tu cursor', text: 'Muestra un emoji junto a tu cursor. Con clic derecho lanzas confeti.', selector: '[aria-label="Poner un emoji junto a mi cursor"]' },
  { icon: '📋', title: 'Panel de accionables', text: 'Al final del tablero ves todos los accionables: tareas surgidas de notas o grupos. Puedes editarlos o eliminarlos, y ves las reacciones que recibieron.', selector: '[aria-label="Accionables"]' },
  { icon: '📥', title: 'Exportar accionables', text: 'Descarga todos los accionables como una imagen PNG para compartirla con el equipo. Se activa cuando hay al menos uno.', selector: '[title^="Descargar todos los accionables"], [title^="Crea un accionable"]' },
  { icon: '💬', title: 'Feedback', text: 'Cuéntanos qué te pareció con una calificación, comentario e imagen opcional. ¡Listo, a retrospectar! 🎉', selector: '[aria-label$="feedback"]' },
];

const FEATURES: readonly { icon: string; title: string; text: string }[] = [
  { icon: '📝', title: 'Notas personalizables', text: 'Color libre, ánimo, sticker, forma, fuente, textura y firma anónima.' },
  { icon: '💡', title: 'Ideas con IA', text: 'Sugerencias para empezar tu nota (cada 30 s).' },
  { icon: '👁️', title: 'Mostrar / ocultar', text: 'Oculta las notas hasta que el equipo las revele.' },
  { icon: '🖐️', title: 'Arrastrar y soltar', text: 'Mueve notas entre columnas y reordénalas.' },
  { icon: '🧩', title: 'Grupos', text: 'Suelta una nota sobre otra, o usa ✨ para agrupar automáticamente.' },
  { icon: '👍', title: 'Reacciones en notas', text: 'Reacciona a cada nota y mira quién reaccionó.' },
  { icon: '📊', title: 'Ordenar por reacciones', text: 'Las notas con más reacciones suben primero.' },
  { icon: '🎉', title: 'Confeti', text: 'Clic derecho en cualquier lugar para lanzar confeti al equipo.' },
  { icon: '��', title: 'Pings y cursores', text: 'Llama la atención en un punto y mira los cursores de todos.' },
  { icon: '⏱️', title: 'Temporizador compartido', text: 'Un timer sincronizado para toda la sala.' },
  { icon: '✅', title: 'Accionables', text: 'Convierte notas o grupos en tareas, revísalas en el panel final y exporta todas como imagen PNG.' },
  { icon: '🗂️', title: 'Tablero como imagen', text: 'Descarga el tablero con notas y reacciones.' },
  { icon: '🙂', title: 'Avatar', text: 'Elige tu emoji desde el menú de usuario.' },
  { icon: '💬', title: 'Feedback', text: 'Envía tu opinión con estrellas, texto e imagen.' },
];

const SEEN_KEY = 'retro_tour_seen';

/** Botones del header: tour guiado y modal con todas las funciones. */
export default function BoardTour() {
  const [open, setOpen] = useState(false);
  const [info, setInfo] = useState(false);
  const [i, setI] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);

  const step = STEPS[i];
  const last = i === STEPS.length - 1;

  const close = useCallback(() => {
    setOpen(false);
    setI(0);
    setRect(null);
    localStorage.setItem(SEEN_KEY, '1');
  }, []);

  // Activa estilos que muestran los menús ocultos mientras dura el tour
  useEffect(() => {
    if (!open) return;
    document.documentElement.setAttribute('data-tour', '');
    return () => document.documentElement.removeAttribute('data-tour');
  }, [open]);

  // Resalta el elemento del paso actual (si existe y es visible)
  useEffect(() => {
    if (!open) return;
    const find = () => {
      if (!step.selector) return null;
      const els = Array.from(document.querySelectorAll(step.selector));
      return els.find((e) => (e as HTMLElement).offsetParent !== null || e.getClientRects().length > 0) ?? null;
    };
    const measure = () => setRect(find()?.getBoundingClientRect() ?? null);
    setRect(null);
    find()?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    const t = setTimeout(measure, 450);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      clearTimeout(t);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [open, step]);

  useEffect(() => {
    if (!open && !info) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setInfo(false);
        if (open) close();
      }
      if (!open) return;
      if (e.key === 'ArrowRight') setI((v) => Math.min(STEPS.length - 1, v + 1));
      if (e.key === 'ArrowLeft') setI((v) => Math.max(0, v - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, info, close]);

  const btn = 'flex shrink-0 items-center gap-2 rounded-full bg-white/20 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/30';
  // Si el elemento está en la mitad de abajo, la tarjeta va arriba para no taparlo
  const cardOnTop = rect ? rect.top > window.innerHeight * 0.5 : false;

  return (
    <>
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => setOpen(true)} className={btn} title="Tour guiado" aria-label="Tour guiado">
          <span aria-hidden>🧭</span> <span className="hidden 2xl:inline">Tour</span>
        </button>
        <button type="button" onClick={() => setInfo(true)} className={btn} title="Funciones" aria-label="Ver funciones">
          <span aria-hidden>ℹ️</span> <span className="hidden 2xl:inline">Funciones</span>
        </button>
      </div>

      {open &&
        createPortal(
          <div className="fixed inset-0 z-[1000]" role="dialog" aria-modal="true" aria-label="Tour del tablero">
            {rect ? (
              <div
                className="pointer-events-none fixed rounded-xl ring-4 ring-amber-300 transition-all duration-300"
                style={{
                  top: rect.top - 6,
                  left: rect.left - 6,
                  width: rect.width + 12,
                  height: rect.height + 12,
                  boxShadow: '0 0 0 9999px rgba(0,0,0,0.65)',
                }}
              />
            ) : (
              <div className="fixed inset-0 bg-black/65" />
            )}

            <div
              className={`fixed left-1/2 w-[min(92vw,26rem)] -translate-x-1/2 rounded-2xl bg-white p-5 text-gray-800 shadow-2xl dark:bg-gray-800 dark:text-gray-100 ${
                rect ? (cardOnTop ? 'top-6' : 'bottom-6') : 'top-1/2 -translate-y-1/2'
              }`}
            >
              <div className="mb-1 flex items-center justify-between text-xs text-gray-500">
                <span>Paso {i + 1} de {STEPS.length}</span>
                <button type="button" onClick={close} className="hover:text-gray-800 dark:hover:text-white">
                  Saltar ✕
                </button>
              </div>
              <h3 className="text-lg font-bold">{step.icon} {step.title}</h3>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{step.text}</p>
              {step.selector && !rect && (
                <p className="mt-1 text-xs text-amber-600">Este elemento aparece cuando la sala lo necesita (no está visible ahora).</p>
              )}

              <div className="mt-3 flex gap-1">
                {STEPS.map((s, n) => (
                  <span key={s.title} className={`h-1 flex-1 rounded ${n <= i ? 'bg-indigo-500' : 'bg-gray-200 dark:bg-gray-600'}`} />
                ))}
              </div>

              <div className="mt-4 flex justify-between">
                <button
                  type="button"
                  disabled={i === 0}
                  onClick={() => setI(i - 1)}
                  className="rounded-lg px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-30 dark:text-gray-300 dark:hover:bg-gray-700"
                >
                  ← Atrás
                </button>
                <button
                  type="button"
                  onClick={() => (last ? close() : setI(i + 1))}
                  className="rounded-lg bg-indigo-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  {last ? 'Terminar' : 'Siguiente →'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {info &&
        createPortal(
          <div
            className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/60 p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Funcionalidades"
            onClick={() => setInfo(false)}
          >
            <div
              className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 text-gray-800 shadow-2xl dark:bg-gray-800 dark:text-gray-100"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-xl font-bold">ℹ️ Qué puedes hacer en Collabrium</h2>
                <button type="button" onClick={() => setInfo(false)} aria-label="Cerrar" className="text-gray-500 hover:text-gray-900 dark:hover:text-white">
                  ✕
                </button>
              </div>
              <ul className="grid gap-3 sm:grid-cols-2">
                {FEATURES.map((f) => (
                  <li key={f.title} className="rounded-xl bg-gray-50 p-3 dark:bg-gray-700/60">
                    <p className="text-sm font-bold">{f.icon} {f.title}</p>
                    <p className="mt-0.5 text-xs text-gray-600 dark:text-gray-300">{f.text}</p>
                  </li>
                ))}
              </ul>
              <div className="mt-5 text-right">
                <button
                  type="button"
                  onClick={() => {
                    setInfo(false);
                    setOpen(true);
                  }}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  🧭 Iniciar tour guiado
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
