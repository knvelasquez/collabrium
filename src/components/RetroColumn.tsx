'use client';

import { useState } from 'react';

interface Note {
  id: string;
  text: string;
  color: string;
  author: string;
}

interface NoteGroup {
  id: string;
  notes: Note[];
}

interface ColumnProps {
  readonly title: string;
  readonly color: string;
  readonly icon: string;
  readonly columnId: string;
}

const NOTE_COLORS = [
  'bg-yellow-200',
  'bg-pink-200',
  'bg-blue-200',
  'bg-green-200',
  'bg-purple-200',
];

export default function RetroColumn({ title, color, icon, columnId }: ColumnProps) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [groups, setGroups] = useState<NoteGroup[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newNoteText, setNewNoteText] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);
  const [dragOverNoteId, setDragOverNoteId] = useState<string | null>(null);
  const [selectedNotes, setSelectedNotes] = useState<Set<string>>(new Set());
  const [isGroupMode, setIsGroupMode] = useState(false);

  const handleAddNote = (text?: string, noteColor?: string) => {
    const textToAdd = text || newNoteText.trim();
    if (textToAdd) {
      const randomIndex = Math.floor(Math.random() * NOTE_COLORS.length);
      const newNote: Note = {
        id: `${columnId}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        text: textToAdd,
        color: noteColor || NOTE_COLORS[randomIndex],
        author: 'Usuario',
      };
      setNotes([...notes, newNote]);
      setNewNoteText('');
      setIsAdding(false);
    }
  };

  const handleDeleteNote = (id: string) => {
    setNotes(notes.filter((note) => note.id !== id));
    setSelectedNotes(prev => {
      const newSet = new Set(prev);
      newSet.delete(id);
      return newSet;
    });
  };

  const handleSelectNote = (id: string) => {
    if (!isGroupMode) return;
    
    setSelectedNotes(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const handleGroupSelected = () => {
    if (selectedNotes.size < 2) return;
    
    const notesToGroup = notes.filter(note => selectedNotes.has(note.id));
    const remainingNotes = notes.filter(note => !selectedNotes.has(note.id));
    
    const newGroup: NoteGroup = {
      id: `group-${Date.now()}`,
      notes: notesToGroup,
    };
    
    setGroups([...groups, newGroup]);
    setNotes(remainingNotes);
    setSelectedNotes(new Set());
    setIsGroupMode(false);
  };

  const handleUngroupNotes = (groupId: string) => {
    const group = groups.find(g => g.id === groupId);
    if (group) {
      setNotes([...notes, ...group.notes]);
      setGroups(groups.filter(g => g.id !== groupId));
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX;
    const y = e.clientY;
    
    if (x < rect.left || x >= rect.right || y < rect.top || y >= rect.bottom) {
      setIsDragOver(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const text = e.dataTransfer.getData('text/plain');
    const noteColor = e.dataTransfer.getData('color');
    const noteId = e.dataTransfer.getData('noteId');
    const fromColumn = e.dataTransfer.getData('fromColumn');
    const noteData = e.dataTransfer.getData('noteData');
    
    if (noteId && fromColumn && fromColumn !== columnId && noteData) {
      try {
        const note = JSON.parse(noteData) as Note;
        setNotes([...notes, note]);
      } catch (error) {
        console.error('Error parsing note data:', error);
      }
    } else if (text && !noteId) {
      handleAddNote(text, noteColor);
    }
  };

  const handleNoteDragStart = (e: React.DragEvent<HTMLDivElement>, note: Note, index: number) => {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('noteId', note.id);
    e.dataTransfer.setData('fromColumn', columnId);
    e.dataTransfer.setData('noteData', JSON.stringify(note));
    e.dataTransfer.setData('noteIndex', index.toString());
    e.currentTarget.style.opacity = '0.5';
  };

  const handleNoteDragEnd = (e: React.DragEvent<HTMLDivElement>) => {
    e.currentTarget.style.opacity = '1';
    setDragOverNoteId(null);
  };

  const handleNoteDragOver = (e: React.DragEvent<HTMLDivElement>, targetNoteId: string) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';
    setDragOverNoteId(targetNoteId);
  };

  const handleNoteDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.stopPropagation();
    setDragOverNoteId(null);
  };

  const handleNoteDrop = (e: React.DragEvent<HTMLDivElement>, targetNoteId: string, targetIndex: number) => {
    e.preventDefault();
    e.stopPropagation();
    
    const draggedNoteId = e.dataTransfer.getData('noteId');
    const fromColumn = e.dataTransfer.getData('fromColumn');
    const noteData = e.dataTransfer.getData('noteData');
    
    if (fromColumn === columnId) {
      const draggedIndex = notes.findIndex(n => n.id === draggedNoteId);
      
      if (draggedIndex !== -1 && targetIndex !== -1 && draggedIndex !== targetIndex) {
        const newNotes = [...notes];
        const [draggedNote] = newNotes.splice(draggedIndex, 1);
        newNotes.splice(targetIndex, 0, draggedNote);
        setNotes(newNotes);
      }
    } else if (noteData) {
      try {
        const note = JSON.parse(noteData) as Note;
        const newNotes = [...notes];
        newNotes.splice(targetIndex, 0, note);
        setNotes(newNotes);
      } catch (error) {
        console.error('Error parsing note data:', error);
      }
    }
    
    setDragOverNoteId(null);
  };

  return (
    <div 
      className="flex flex-col h-full"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className={`${color} rounded-t-xl p-4 shadow-md ${isDragOver ? 'ring-4 ring-blue-500 ring-offset-2' : ''} transition-all`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-3xl">{icon}</span>
            <div>
              <h2 className="text-xl font-bold text-gray-800">{title}</h2>
              <p className="text-sm text-gray-700 mt-1">
                {notes.length} notas{groups.length > 0 && ` • ${groups.length} grupos`}
              </p>
            </div>
          </div>
          
          <div className="flex gap-2">
            {selectedNotes.size >= 2 && (
              <button
                type="button"
                onClick={handleGroupSelected}
                className="px-3 py-1 bg-purple-500 text-white rounded-md font-semibold hover:bg-purple-600 transition-colors text-xs flex items-center gap-1"
                title="Agrupar notas seleccionadas"
              >
                🔗 Agrupar ({selectedNotes.size})
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setIsGroupMode(!isGroupMode);
                if (isGroupMode) {
                  setSelectedNotes(new Set());
                }
              }}
              className={`px-3 py-1 rounded-md font-semibold transition-colors text-xs ${
                isGroupMode
                  ? 'bg-blue-600 text-white hover:bg-blue-700'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
              title="Modo selección múltiple"
            >
              {isGroupMode ? '✓ Seleccionar' : '☐ Seleccionar'}
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 bg-gray-50 dark:bg-gray-800 p-4 overflow-y-auto min-h-[500px] max-h-[calc(100vh-300px)]">
        {groups.map((group) => (
          <div
            key={group.id}
            className="mb-4 p-3 bg-purple-100 dark:bg-purple-900/30 rounded-lg border-2 border-purple-300 dark:border-purple-600"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-bold text-purple-800 dark:text-purple-300">
                📦 Grupo ({group.notes.length} notas)
              </span>
              <button
                type="button"
                onClick={() => handleUngroupNotes(group.id)}
                className="text-xs px-2 py-1 bg-purple-500 text-white rounded hover:bg-purple-600 transition-colors"
              >
                Desagrupar
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {group.notes.map((note) => (
                <div
                  key={note.id}
                  className={`${note.color} p-3 rounded-lg shadow-sm`}
                >
                  <p className="text-gray-800 font-medium text-sm whitespace-pre-wrap break-words">
                    {note.text}
                  </p>
                  <div className="flex items-center gap-2 mt-2 pt-2 border-t border-gray-400/30">
                    <span className="text-xs text-gray-600">👤 {note.author}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {notes.map((note, index) => (
            <div
              key={note.id}
              draggable={!isGroupMode}
              onDragStart={(e) => handleNoteDragStart(e, note, index)}
              onDragEnd={handleNoteDragEnd}
              onDragOver={(e) => handleNoteDragOver(e, note.id)}
              onDragLeave={handleNoteDragLeave}
              onDrop={(e) => handleNoteDrop(e, note.id, index)}
              onClick={() => handleSelectNote(note.id)}
              className={`${note.color} p-4 rounded-lg shadow-md hover:shadow-lg transition-all relative group ${
                !isGroupMode ? 'cursor-move' : 'cursor-pointer'
              } ${
                selectedNotes.has(note.id) ? 'ring-4 ring-blue-500 scale-105' : ''
              } ${
                dragOverNoteId === note.id ? 'ring-4 ring-green-500 scale-105' : ''
              }`}
            >
              {isGroupMode && (
                <div className="absolute top-2 left-2">
                  <input
                    type="checkbox"
                    checked={selectedNotes.has(note.id)}
                    readOnly
                    className="w-5 h-5 cursor-pointer"
                  />
                </div>
              )}
              
              {!isGroupMode && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteNote(note.id);
                  }}
                  className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-xs font-bold hover:bg-red-600 z-10"
                  title="Eliminar nota"
                >
                  ✕
                </button>
              )}
              
              <p className="text-gray-800 font-medium whitespace-pre-wrap break-words text-sm">
                {note.text}
              </p>
              <div className="flex items-center justify-between mt-3 pt-2 border-t border-gray-400/30">
                <span className="text-xs text-gray-600">👤 {note.author}</span>
                {!isGroupMode && (
                  <span className="text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity text-xs">
                    ⋮⋮
                  </span>
                )}
              </div>
            </div>
          ))}
          
          {isAdding ? (
            <div className="col-span-full bg-white dark:bg-gray-700 p-4 rounded-lg shadow-md border-2 border-blue-500">
              <textarea
                value={newNoteText}
                onChange={(e) => setNewNoteText(e.target.value)}
                placeholder="Escribe tu nota aquí..."
                className="w-full bg-transparent text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none resize-none min-h-[80px]"
                autoFocus
              />
              <div className="flex gap-2 mt-3">
                <button
                  type="button"
                  onClick={() => handleAddNote()}
                  className="px-4 py-2 bg-green-500 text-white rounded-md font-semibold hover:bg-green-600 transition-colors text-sm"
                >
                  Agregar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsAdding(false);
                    setNewNoteText('');
                  }}
                  className="px-4 py-2 bg-gray-500 text-white rounded-md font-semibold hover:bg-gray-600 transition-colors text-sm"
                >
                  Cancelar
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsAdding(true)}
              className="col-span-full p-4 border-2 border-dashed border-gray-400 dark:border-gray-600 rounded-lg hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors group min-h-[100px] flex items-center justify-center"
            >
              <span className="text-gray-600 dark:text-gray-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 font-medium flex flex-col items-center gap-2">
                <span className="text-3xl">+</span>
                <span className="text-sm">Agregar nota</span>
              </span>
            </button>
          )}
        </div>
      </div>

      <div className={`${color} rounded-b-xl p-2 flex justify-center`}>
        <button
          type="button"
          onClick={() => setIsAdding(true)}
          className="text-sm text-gray-700 hover:text-gray-900 font-medium"
        >
          + Nueva nota
        </button>
      </div>
    </div>
  );
}
