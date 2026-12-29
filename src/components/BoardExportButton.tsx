'use client';

import { useState } from 'react';
import ImagePreviewModal from '@/components/ImagePreviewModal';
import { renderBoardImage, downloadBoardImage } from '@/utils/exportBoard';

type Notes = Parameters<typeof renderBoardImage>[0];
type Groups = Parameters<typeof renderBoardImage>[1];

interface BoardExportButtonProps {
  readonly notes: Notes;
  readonly groups: Groups;
}

/** Botón que genera una imagen del tablero (3 columnas) y abre el visor para descargarla. */
export default function BoardExportButton({ notes, groups }: BoardExportButtonProps) {
  const [preview, setPreview] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);
  const empty = notes.length === 0 && groups.length === 0;

  const open = async () => {
    setBusy(true);
    try {
      const blob = await renderBoardImage(notes, groups);
      if (blob) setPreview(blob);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={open}
        disabled={empty || busy}
        title={empty ? 'Añade notas para poder generar la imagen' : 'Ver el tablero como imagen y descargarlo'}
        className="flex items-center gap-2 rounded-full border border-blue-300 bg-white px-4 py-1.5 text-sm font-semibold text-blue-700 shadow-sm transition-colors hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-blue-800 dark:bg-gray-800 dark:text-blue-300 dark:hover:bg-gray-700"
      >
        <span aria-hidden="true">🖼️</span>
        <span>{busy ? 'Generando…' : 'Ver tablero como imagen'}</span>
      </button>
      {preview && (
        <ImagePreviewModal
          blob={preview}
          title="🗂️ Tablero"
          alt="Tablero de la retrospectiva"
          onDownload={() => downloadBoardImage(preview)}
          onClose={() => setPreview(null)}
        />
      )}
    </>
  );
}
