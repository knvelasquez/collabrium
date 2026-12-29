'use client';

import type { Actionable } from '@/types/actionable';
import { useState } from 'react';
import ImagePreviewModal from '@/components/ImagePreviewModal';
import { renderActionablesImage, downloadActionablesImage } from '@/utils/exportActionables';

interface ActionablesPanelProps {
  readonly items: readonly Actionable[];
  /** Reacciones actuales del origen: originId -> emoji -> cantidad. */
  readonly reactionsByOrigin?: Record<string, Record<string, number>>;
  readonly onEdit: (item: Actionable) => void;
  readonly onDelete: (id: string) => void;
}

/** Sección con todos los accionables de la retro, debajo del tablero. */
export default function ActionablesPanel({ items, reactionsByOrigin = {}, onEdit, onDelete }: ActionablesPanelProps) {
  const [preview, setPreview] = useState<Blob | null>(null);

  const openPreview = async () => {
    const blob = await renderActionablesImage([...items], reactionsByOrigin);
    if (blob) setPreview(blob);
  };

  return (
    <section
      aria-label="Accionables"
      className="mt-10 rounded-xl border-2 border-indigo-200 bg-white p-6 shadow-lg dark:border-indigo-900 dark:bg-gray-800"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            🎯 Accionables <span className="text-base font-semibold text-gray-500">({items.length})</span>
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Tareas que salen de las notas y grupos de la retro.
          </p>
        </div>
        <button
          type="button"
          onClick={openPreview}
          disabled={items.length === 0}
          className="rounded-lg bg-gradient-to-r from-indigo-500 to-purple-600 px-4 py-2 text-sm font-bold text-white shadow-md transition-all hover:from-indigo-600 hover:to-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
          title={items.length === 0 ? 'Crea un accionable para poder exportar' : 'Descargar todos los accionables como imagen PNG'}
        >
          📷 Exportar imagen
        </button>
      </div>

      {items.length === 0 ? (
        <div className="rounded-lg border-2 border-dashed border-gray-300 p-8 text-center text-sm text-gray-500 dark:border-gray-600 dark:text-gray-400">
          Aún no hay accionables. Pasa el cursor sobre una nota o un grupo y pulsa <span className="font-bold">🎯</span> para crear uno.
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((item, index) => (
            <li
              key={item.id}
              className="flex flex-col rounded-xl border-l-4 border-indigo-500 bg-indigo-50/60 p-4 shadow-sm dark:bg-gray-700/60"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  {index + 1}. {item.title}
                </h3>
                <div className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    onClick={() => onEdit(item)}
                    className="rounded p-1 text-sm hover:bg-white/80 dark:hover:bg-gray-600"
                    title="Editar accionable"
                    aria-label="Editar accionable"
                  >
                    ✏️
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(item.id)}
                    className="rounded p-1 text-sm hover:bg-red-100 dark:hover:bg-red-900/40"
                    title="Eliminar accionable"
                    aria-label="Eliminar accionable"
                  >
                    🗑️
                  </button>
                </div>
              </div>

              <p className="mt-2 text-sm font-semibold text-indigo-700 dark:text-indigo-300">
                {item.assignee ? `👤 Asignado a: ${item.assignee}` : 'Sin asignar'}
              </p>

              {item.description && (
                <p className="mt-2 whitespace-pre-wrap break-words text-sm text-gray-700 dark:text-gray-200">
                  {item.description}
                </p>
              )}

              {Object.keys(reactionsByOrigin[item.originId] ?? {}).length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1" aria-label="Reacciones recibidas">
                  {Object.entries(reactionsByOrigin[item.originId]).map(([emoji, count]) => (
                    <span
                      key={emoji}
                      className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-gray-700 shadow-sm dark:bg-gray-600 dark:text-gray-100"
                    >
                      {emoji} {count}
                    </span>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {preview && (
        <ImagePreviewModal
          blob={preview}
          onDownload={() => downloadActionablesImage(preview)}
          onClose={() => setPreview(null)}
        />
      )}
    </section>
  );
}
