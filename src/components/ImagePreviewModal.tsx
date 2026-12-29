'use client';

import { useEffect, useState } from 'react';
import { WATERMARK } from '@/utils/exportActionables';

interface ImagePreviewModalProps {
  readonly blob: Blob;
  readonly onDownload: () => void;
  readonly onClose: () => void;
  readonly title?: string;
  readonly alt?: string;
}

/** Visor de la imagen generada, con opción de descargar o cerrar. */
export default function ImagePreviewModal({
  blob,
  onDownload,
  onClose,
  title = '👁️ Vista previa',
  alt = 'Accionables exportados',
}: ImagePreviewModalProps) {
  const [url, setUrl] = useState<string | null>(null);
  const [zoom, setZoom] = useState(100); // % del ancho del visor
  const [full, setFull] = useState(false);

  const changeZoom = (delta: number) => setZoom((z) => Math.min(400, Math.max(50, z + delta)));

  useEffect(() => {
    const objectUrl = URL.createObjectURL(blob);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [blob]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === '+' || e.key === '=') changeZoom(25);
      if (e.key === '-') changeZoom(-25);
      if (e.key === '0') setZoom(100);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <dialog
      open
      aria-label="Vista previa de la imagen"
      className="fixed inset-0 z-[100] m-0 flex h-full w-full max-w-none items-center justify-center bg-black/60 p-4"
    >
      <div
        className={`flex max-h-full w-full flex-col rounded-2xl bg-white p-4 shadow-2xl transition-[max-width] dark:bg-gray-800 ${
          full ? 'h-full max-w-none' : 'max-w-4xl'
        }`}
      >
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">{title}</h3>
          <div className="ml-auto mr-3 flex items-center gap-1 text-sm">
            <button
              type="button"
              onClick={() => changeZoom(-25)}
              disabled={zoom <= 50}
              aria-label="Alejar"
              title="Alejar (-)"
              className="h-8 w-8 rounded-lg bg-gray-100 font-bold text-gray-700 hover:bg-gray-200 disabled:opacity-40 dark:bg-gray-700 dark:text-gray-200"
            >
              −
            </button>
            <button
              type="button"
              onClick={() => setZoom(100)}
              title="Ajustar al ancho (0)"
              className="h-8 min-w-[3.5rem] rounded-lg bg-gray-100 px-2 text-xs font-semibold text-gray-700 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-200"
            >
              {zoom}%
            </button>
            <button
              type="button"
              onClick={() => changeZoom(25)}
              disabled={zoom >= 400}
              aria-label="Acercar"
              title="Acercar (+)"
              className="h-8 w-8 rounded-lg bg-gray-100 font-bold text-gray-700 hover:bg-gray-200 disabled:opacity-40 dark:bg-gray-700 dark:text-gray-200"
            >
              +
            </button>
            <button
              type="button"
              onClick={() => setFull((v) => !v)}
              aria-label={full ? 'Reducir ventana' : 'Ampliar ventana'}
              title={full ? 'Reducir ventana' : 'Ampliar ventana'}
              className="ml-1 h-8 rounded-lg bg-gray-100 px-2 text-xs font-semibold text-gray-700 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-200"
            >
              {full ? '🗗 Reducir' : '⛶ Ampliar'}
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded p-1 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700"
          >
            ✕
          </button>
        </div>

        <div className="relative flex-1 overflow-auto rounded-lg border border-gray-200 bg-slate-100 dark:border-gray-600">
          {url && <img src={url} alt={alt} style={{ width: `${zoom}%`, maxWidth: 'none' }} className="mx-auto h-auto" />}
          {/* Marca de agua del visor (la imagen descargada ya la lleva integrada) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex select-none items-center justify-center overflow-hidden"
          >
            <span className="-rotate-12 whitespace-nowrap text-6xl font-extrabold tracking-widest text-indigo-700/10">
              {WATERMARK}
            </span>
          </div>
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
          >
            Cerrar
          </button>
          <button
            type="button"
            onClick={onDownload}
            className="rounded-lg bg-gradient-to-r from-indigo-500 to-purple-600 px-4 py-2 text-sm font-bold text-white shadow-md hover:from-indigo-600 hover:to-purple-700"
          >
            ⬇️ Descargar PNG
          </button>
        </div>
      </div>
    </dialog>
  );
}
