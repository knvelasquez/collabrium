
/**
 * Notas de ejemplo para demostrar la funcionalidad de agrupación automática
 */

export interface ExampleNote {
  text: string;
  columnId: string;
  color: string;
}

export const EXAMPLE_NOTES: ExampleNote[] = [
  // Columna 1: Lo que venimos haciendo bien
  {
    text: 'Excelente comunicación en las dailies',
    columnId: 'col-1',
    color: 'bg-yellow-200',
  },
  {
    text: 'El equipo se comunica muy bien durante el sprint',
    columnId: 'col-1',
    color: 'bg-pink-200',
  },
  {
    text: 'Buena comunicación con el Product Owner',
    columnId: 'col-1',
    color: 'bg-blue-200',
  },
  {
    text: 'El código está bien documentado',
    columnId: 'col-1',
    color: 'bg-green-200',
  },
  {
    text: 'Buena documentación técnica en Confluence',
    columnId: 'col-1',
    color: 'bg-purple-200',
  },

  // Columna 2: Lo que no estuvo tan bien
  {
    text: 'Falta de testing unitario',
    columnId: 'col-2',
    color: 'bg-yellow-200',
  },
  {
    text: 'Los tests de integración están desactualizados',
    columnId: 'col-2',
    color: 'bg-pink-200',
  },
  {
    text: 'Necesitamos más cobertura de tests',
    columnId: 'col-2',
    color: 'bg-blue-200',
  },
  {
    text: 'Muchos bugs en producción',
    columnId: 'col-2',
    color: 'bg-green-200',
  },
  {
    text: 'El código tiene varios bugs críticos',
    columnId: 'col-2',
    color: 'bg-purple-200',
  },
  {
    text: 'Reuniones muy largas y poco productivas',
    columnId: 'col-2',
    color: 'bg-yellow-200',
  },

  // Columna 3: Lo que debemos mejorar
  {
    text: 'Implementar CI/CD pipeline',
    columnId: 'col-3',
    color: 'bg-yellow-200',
  },
  {
    text: 'Automatizar el proceso de deploy',
    columnId: 'col-3',
    color: 'bg-pink-200',
  },
  {
    text: 'Mejorar la automatización de pruebas',
    columnId: 'col-3',
    color: 'bg-blue-200',
  },
  {
    text: 'Refactorizar el código legacy',
    columnId: 'col-3',
    color: 'bg-green-200',
  },
  {
    text: 'Mejorar la calidad del código',
    columnId: 'col-3',
    color: 'bg-purple-200',
  },
];

export function loadExampleNotes() {
  return EXAMPLE_NOTES.map((note, index) => ({
    ...note,
    id: `example-${Date.now()}-${index}`,
    author: 'Demo User',
    isPublished: false, // Las notas de ejemplo inician ocultas
  }));
}
