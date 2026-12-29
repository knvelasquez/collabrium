'use client';

import { useState, useRef, useEffect } from 'react';
import { useLiveCursorsContext } from '@/hooks/LiveCursorsProvider';
import NoteDecor, { NoteAuthorLine } from '@/components/NoteDecor';
import NoteStylePicker from '@/components/NoteStylePicker';
import NoteIdeas from '@/components/NoteIdeas';
import FeatureGate from '@/components/FeatureGate';
import { getNoteVisual, type NoteStyle } from '@/utils/noteStyle';

const NOTE_COLORS = [
  { name: 'Amarillo', class: 'bg-yellow-200', hover: 'hover:bg-yellow-300' },
  { name: 'Rosa', class: 'bg-pink-200', hover: 'hover:bg-pink-300' },
  { name: 'Azul', class: 'bg-blue-200', hover: 'hover:bg-blue-300' },
  { name: 'Verde', class: 'bg-green-200', hover: 'hover:bg-green-300' },
  { name: 'Púrpura', class: 'bg-purple-200', hover: 'hover:bg-purple-300' },
];

interface NoteCreatorProps {
  readonly areNotesVisible?: boolean;
  readonly onToggleVisibility?: () => void;
  /** Vista ancha activa (sin márgenes laterales). */
  readonly isWide?: boolean;
  readonly onToggleWide?: () => void;
  /** Panel a la izquierda de la nota (ej. guía de la retro). */
  readonly leftPanel?: React.ReactNode;
  /** Panel a la derecha de la nota (ej. actividad en vivo). */
  readonly rightPanel?: React.ReactNode;
}

export default function NoteCreator({
  areNotesVisible = false,
  onToggleVisibility,
  isWide = false,
  onToggleWide,
  leftPanel,
  rightPanel,
}: NoteCreatorProps) {
  const [noteText, setNoteText] = useState('');
  const [selectedColor, setSelectedColor] = useState(NOTE_COLORS[0].class);
  // Personalización (ánimo, firma, forma, letra, textura, color libre, pegatina)
  const [noteStyle, setNoteStyle] = useState<NoteStyle>({});
  const [showStyle, setShowStyle] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  // true mientras el cursor está sobre la sección de crear nota
  const [isHovering, setIsHovering] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { setActivity, me } = useLiveCursorsContext();
  const visual = getNoteVisual(noteStyle);

  // "Escribiendo" mientras el textarea está activo (editando o arrastrando)
  // Se apaga al terminar de editar o al limpiar la nota.
  useEffect(() => {
    let activity: 'typing' | 'dragging' | 'idle' = 'idle';
    if (isDragging) activity = 'dragging';
    else if (isEditing || isHovering) activity = 'typing';
    // Nunca se envía el texto: los demás solo ven una nota oculta
    setActivity(activity, { noteColor: selectedColor });
  }, [isEditing, isHovering, isDragging, selectedColor, setActivity]);

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>) => {
    if (!noteText.trim()) {
      e.preventDefault();
      return;
    }
    
    setIsDragging(true);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', noteText.trim());
    e.dataTransfer.setData('color', selectedColor);
    // El estilo viaja como JSON; quien lo recibe lo valida antes de usarlo
    e.dataTransfer.setData('noteStyle', JSON.stringify(noteStyle));
  };

  const handleDragEnd = () => {
    setIsDragging(false);
    // Limpiar la nota después de arrastrarla
    setTimeout(() => {
      setNoteText('');
      setSelectedColor(NOTE_COLORS[0].class);
      setNoteStyle({});
      setShowStyle(false);
      setIsEditing(false);
    }, 100);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (noteText.trim()) {
        setIsEditing(false);
        textareaRef.current?.blur();
      }
    }
  };

  const handleNoteClick = () => {
    setIsEditing(true);
    setTimeout(() => {
      textareaRef.current?.focus();
    }, 0);
  };

  useEffect(() => {
    if (isEditing && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [isEditing]);

  return (
    <div
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
      className="relative bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-gray-800 dark:to-gray-900 rounded-xl shadow-2xl p-8 mb-8 border-2 border-blue-200 dark:border-blue-900"
    >
      {/* Ampliar / reducir: en el borde superior del contenedor, esquina derecha */}
      {onToggleWide && (
        <button
          type="button"
          onClick={onToggleWide}
          aria-pressed={isWide}
          title={isWide ? 'Volver a la vista con márgenes' : 'Ampliar a todo el ancho de la pantalla'}
          aria-label={isWide ? 'Reducir a la vista con márgenes' : 'Ampliar a todo el ancho'}
          className="absolute -top-4 right-6 z-30 flex h-9 w-9 items-center justify-center rounded-full border border-blue-300 bg-white text-blue-700 shadow-md transition-colors hover:bg-blue-50 dark:border-blue-800 dark:bg-gray-800 dark:text-blue-300 dark:hover:bg-gray-700"
        >
          {isWide ? (
            // Reducir: flechas hacia adentro
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
            </svg>
          ) : (
            // Ampliar: flechas hacia las esquinas
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
            </svg>
          )}
        </button>
      )}

      {/* Escritorio: guía | nota | en vivo. Móvil: la nota primero y los paneles debajo */}
      <div className="grid items-center gap-6 lg:grid-cols-[1fr_minmax(0,28rem)_1fr]">
        {leftPanel && <div className="order-2 lg:order-1">{leftPanel}</div>}

        {/* Nota + botón y panel de personalización */}
        <div className="relative order-1 w-full max-w-md justify-self-center lg:order-2">
        {/* Vista previa de la nota draggable */}
        <div
          draggable={noteText.trim().length > 0}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onClick={handleNoteClick}
          style={visual.css}
          className={`${selectedColor} ${visual.className} relative group w-full p-6 rounded-xl shadow-lg ${
            isDragging ? 'opacity-50 scale-95' : 'opacity-100 scale-100'
          } transition-[opacity,box-shadow] ${
            noteText.trim().length > 0
              ? 'cursor-move hover:shadow-2xl'
              : 'cursor-text'
          } h-[220px] flex flex-col justify-between`}
        >
          <NoteDecor style={noteStyle} />

          {/* Mostrar/ocultar todas las notas: siempre visible, esquina superior derecha */}
          <div className="group/vis absolute -top-3 -right-3 z-20">
            <button
              type="button"
              draggable={false}
              onClick={(e) => {
                e.stopPropagation();
                onToggleVisibility?.();
              }}
              aria-label={areNotesVisible ? 'Ocultar todas las notas' : 'Mostrar todas las notas'}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-lg shadow-lg transition-shadow hover:shadow-xl dark:bg-gray-700"
            >
              {areNotesVisible ? '👁️' : '🙈'}
            </button>
            <div
              role="tooltip"
              className="pointer-events-none absolute right-0 top-full z-30 mt-2 w-60 rounded-lg bg-gray-900 px-3 py-2 text-xs leading-snug text-white opacity-0 shadow-xl transition-opacity group-hover/vis:opacity-100"
            >
              <p className="font-bold">
                {areNotesVisible ? '👁️ Notas visibles' : '🙈 Notas ocultas'}
              </p>
              <p className="mt-0.5 text-gray-300">
                Muestra u oculta el texto de todas las notas del tablero a la vez.
              </p>
              <p className="mt-1 text-amber-300">
                {areNotesVisible
                  ? '👉 Clic para ocultarlas.'
                  : '👉 Clic para mostrarlas y poder agruparlas.'}
              </p>
            </div>
          </div>

          {/* Ideas con IA: justo debajo del botón de mostrar/ocultar */}
          <FeatureGate label="Ideas con IA" compact>
            <NoteIdeas
              draft={noteText}
              onPick={(idea) => {
                setNoteText((prev) => (prev.trim() ? `${prev.trimEnd()} ${idea}` : idea));
                setIsEditing(true);
              }}
            />
          </FeatureGate>

          {/* Selector de color (visible en hover) */}
          <div className="absolute -top-3 left-1/2 transform -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-white dark:bg-gray-800 rounded-full shadow-lg px-3 py-2 flex gap-2 z-10">
            {NOTE_COLORS.map((color) => (
              <button
                key={color.class}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedColor(color.class);
                }}
                className={`w-6 h-6 rounded-full ${color.class} ${color.hover} transition-all ${
                  selectedColor === color.class
                    ? 'ring-3 ring-blue-600 scale-125'
                    : 'ring-1 ring-gray-400 hover:scale-110'
                }`}
                title={color.name}
              />
            ))}
          </div>

          {/* Contenido de la nota */}
          {isEditing || noteText ? (
            <textarea
              ref={textareaRef}
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              onKeyDown={handleKeyDown}
              onBlur={() => setIsEditing(false)}
              placeholder="Write your note here... (Press Enter to finish)"
              className={`w-full bg-transparent ${visual.textClass} font-medium text-base placeholder-gray-500 focus:outline-none resize-none flex-1 min-h-0`}
            />
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <p className="text-gray-500 text-center text-sm font-medium">
                Write your note here... (Press Enter to finish)
              </p>
            </div>
          )}

          {/* Indicador de drag */}
          {noteText.trim().length > 0 && (
            <div className="mt-3 pt-3 border-t border-gray-400/30 flex items-center justify-between">
              <NoteAuthorLine author={me?.name ?? 'Tú'} style={noteStyle} />
              <span className="text-xs text-gray-600 font-semibold">
                Drag to column
              </span>
              <div className="flex gap-1">
                <div className="w-1 h-4 bg-gray-400 rounded"></div>
                <div className="w-1 h-4 bg-gray-400 rounded"></div>
                <div className="w-1 h-4 bg-gray-400 rounded"></div>
              </div>
            </div>
          )}
        </div>

        <div className="mt-3 flex justify-center">
          <button
            type="button"
            onClick={() => setShowStyle((v) => !v)}
            aria-expanded={showStyle}
            className="rounded-full border border-blue-300 bg-white px-4 py-1.5 text-sm font-semibold text-blue-700 shadow-sm transition-colors hover:bg-blue-50 dark:border-blue-800 dark:bg-gray-800 dark:text-blue-300 dark:hover:bg-gray-700"
          >
            🎨 Personalizar nota {showStyle ? '▲' : '▼'}
          </button>
        </div>
        {showStyle && (
          <div className="absolute left-0 right-0 top-full z-40 mt-2">
            <NoteStylePicker style={noteStyle} onChange={setNoteStyle} />
          </div>
        )}
        </div>

        {rightPanel && <div className="order-3">{rightPanel}</div>}
      </div>
    </div>
  );
}
