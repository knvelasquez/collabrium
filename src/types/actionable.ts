/** Tarea concreta que sale de la retro (de una nota o de un grupo). */
export interface Actionable {
  id: string;
  title: string;
  description: string;
  /** De dónde salió: una nota o un grupo (la votación se agregará después). */
  originType: 'nota' | 'grupo';
  originId: string;
  /** Texto corto del origen para dar contexto en el panel y en la imagen. */
  originLabel: string;
  createdBy: string;
  createdAt: number;
  /** Persona o grupo responsable (texto libre). */
  assignee?: string;
}

/** Datos para abrir el modal: con `id` se edita, sin `id` se crea. */
export type ActionableDraft = Omit<Actionable, 'id' | 'createdBy' | 'createdAt'> & {
  id?: string;
};
