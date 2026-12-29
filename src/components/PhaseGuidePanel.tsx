'use client';

export type Phase = 1 | 2 | 3 | 4;

const STEPS: readonly { icon: string; title: string; hint: string }[] = [
  { icon: '✍️', title: 'Escribe tus notas', hint: 'Escribe en la nota amarilla y arrástrala a una columna.' },
  { icon: '🙈', title: 'Muestra las notas', hint: 'Pulsa el botón 🙈 de la nota para que todos vean tu texto.' },
  { icon: '🧩', title: 'Agrupa', hint: 'Junta notas parecidas arrastrándolas o con ✨ al pasar el cursor por una columna.' },
  { icon: '🎯', title: 'Accionables', hint: 'Marca con 🎯 lo que se convertirá en una tarea concreta.' },
];

interface PhaseGuidePanelProps {
  /** Fase actual (1 a 4). */
  readonly phase: Phase;
}

/** Guía corta de los pasos de la retro, con el paso actual resaltado. */
export default function PhaseGuidePanel({ phase }: PhaseGuidePanelProps) {
  return (
    <aside
      aria-label="Guía de la retro"
      className="h-80 w-full overflow-hidden rounded-xl border border-blue-200 bg-white/70 p-4 shadow-sm dark:border-blue-900 dark:bg-gray-800/70"
    >
      <h3 className="mb-3 text-sm font-bold text-gray-800 dark:text-white">🧭 Guía de la retro</h3>
      <ol className="space-y-2">
        {STEPS.map((step, i) => {
          const n = i + 1;
          const current = n === phase;
          const done = n < phase;
          let style = 'text-gray-500 dark:text-gray-400';
          if (current) style = 'bg-indigo-100 text-indigo-900 ring-1 ring-indigo-300 dark:bg-indigo-900/40 dark:text-indigo-100 dark:ring-indigo-700';
          else if (done) style = 'text-green-700 dark:text-green-400';
          return (
            <li
              key={step.title}
              aria-current={current ? 'step' : undefined}
              className={`rounded-lg px-3 py-2 text-sm transition-colors ${style}`}
            >
              <p className="font-semibold">
                {done ? '✅' : step.icon} {n}. {step.title}
              </p>
              {current && <p className="mt-1 text-xs leading-snug">{step.hint}</p>}
            </li>
          );
        })}
      </ol>
    </aside>
  );
}
