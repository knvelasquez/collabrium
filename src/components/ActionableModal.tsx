'use client';

import { useState } from 'react';
import type { ActionableDraft } from '@/types/actionable';
import { useLiveCursorsContext } from '@/hooks/LiveCursorsProvider';

interface ActionableModalProps {
  readonly draft: ActionableDraft;
  readonly onSave: (values: { title: string; description: string; assignee: string }) => void;
  readonly onCancel: () => void;
}

/** Modal para crear o editar un accionable con título y descripción sugeridos. */
export default function ActionableModal({ draft, onSave, onCancel }: ActionableModalProps) {
  const [title, setTitle] = useState(draft.title);
  const [description, setDescription] = useState(draft.description);
  const [assignee, setAssignee] = useState(draft.assignee ?? '');
  const { participants, me } = useLiveCursorsContext();
  // Sugerencias: los conectados (tú incluido); el campo sigue siendo libre
  const suggestions = Array.from(
    new Set([me?.name, ...participants.map((p) => p.name)].filter((n): n is string => Boolean(n)))
  );
  const isEditing = Boolean(draft.id);
  const canSave = title.trim().length > 0;

  const submit = () => {
    if (!canSave) return;
    onSave({ title: title.trim(), description: description.trim(), assignee: assignee.trim() });
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isEditing ? 'Editar accionable' : 'Crear accionable'}
        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl dark:bg-gray-800"
        onKeyDown={(e) => {
          if (e.key === 'Escape') onCancel();
        }}
      >
        <h3 className="text-lg font-bold text-gray-900 dark:text-white">
          🎯 {isEditing ? 'Editar accionable' : 'Crear accionable'}
        </h3>
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Sugerido a partir de {draft.originType === 'nota' ? 'la nota' : 'el grupo'}:{' '}
          <span className="font-semibold">“{draft.originLabel}”</span>. Puedes modificarlo.
        </p>

        <label className="mt-4 block text-sm font-semibold text-gray-700 dark:text-gray-200">
          Título
          <input
            autoFocus
            type="text"
            value={title}
            maxLength={120}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') submit();
            }}
            placeholder="¿Qué vamos a hacer?"
            className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-normal text-gray-900 focus:border-indigo-500 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white"
          />
        </label>

        <label className="mt-4 block text-sm font-semibold text-gray-700 dark:text-gray-200">
          👤 Asignado a (persona o grupo)
          <input
            type="text"
            list="actionable-assignees"
            value={assignee}
            maxLength={60}
            onChange={(e) => setAssignee(e.target.value)}
            placeholder="Escribe un nombre o elige un participante"
            className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-normal text-gray-900 focus:border-indigo-500 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white"
          />
          <datalist id="actionable-assignees">
            {suggestions.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </label>

        <label className="mt-4 block text-sm font-semibold text-gray-700 dark:text-gray-200">
          Descripción
          <textarea
            value={description}
            rows={6}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Detalles, contexto o pasos a seguir…"
            className="mt-1 w-full resize-none rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-normal text-gray-900 focus:border-indigo-500 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white"
          />
        </label>

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={!canSave}
            className="rounded-lg bg-gradient-to-r from-indigo-500 to-purple-600 px-4 py-2 text-sm font-bold text-white shadow-md hover:from-indigo-600 hover:to-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isEditing ? 'Guardar cambios' : 'Crear accionable'}
          </button>
        </div>
      </div>
    </div>
  );
}
