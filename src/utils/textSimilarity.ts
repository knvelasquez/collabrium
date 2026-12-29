
/**
 * Calcula la similitud entre dos textos usando múltiples métricas
 * Retorna un valor entre 0 (sin similitud) y 1 (idénticos)
 */
export function calculateJaccardSimilarity(text1: string, text2: string): number {
  const tokens1 = tokenize(text1);
  const tokens2 = tokenize(text2);
  
  const set1 = new Set(tokens1);
  const set2 = new Set(tokens2);
  
  const intersection = new Set([...set1].filter(x => set2.has(x)));
  const union = new Set([...set1, ...set2]);
  
  const jaccardScore = union.size === 0 ? 0 : intersection.size / union.size;
  
  // Bonus: Si tienen palabras clave en común, aumentar la similitud
  const keywords1 = extractKeywords([text1], 5);
  const keywords2 = extractKeywords([text2], 5);
  const keywordOverlap = keywords1.filter(k => keywords2.includes(k)).length;
  const keywordBonus = keywordOverlap > 0 ? 0.1 * keywordOverlap : 0;
  
  // Bonus: Si tienen longitud similar (indica contexto similar)
  const lengthRatio = Math.min(text1.length, text2.length) / Math.max(text1.length, text2.length);
  const lengthBonus = lengthRatio > 0.5 ? 0.05 : 0;
  
  // Combinar scores con límite máximo de 1.0
  return Math.min(1.0, jaccardScore + keywordBonus + lengthBonus);
}

/**
 * Tokeniza un texto en palabras, convirtiendo a minúsculas y eliminando caracteres especiales
 */
function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Elimina acentos
    .replace(/[^\w\s]/g, ' ') // Reemplaza caracteres especiales con espacios
    .split(/\s+/)
    .filter(word => word.length > 2); // Filtra palabras muy cortas
}

/**
 * Extrae palabras clave del texto (las más frecuentes)
 */
export function extractKeywords(texts: string[], topN: number = 3): string[] {
  const wordFrequency = new Map<string, number>();
  
  // Palabras comunes a ignorar (stop words en español)
  const stopWords = new Set([
    'el', 'la', 'de', 'que', 'y', 'a', 'en', 'un', 'ser', 'se', 'no', 'haber',
    'por', 'con', 'su', 'para', 'como', 'estar', 'tener', 'le', 'lo', 'todo',
    'pero', 'mas', 'hacer', 'o', 'poder', 'decir', 'este', 'ir', 'otro', 'ese',
    'si', 'me', 'ya', 'ver', 'porque', 'dar', 'cuando', 'muy', 'sin', 'vez',
    'mucho', 'saber', 'que', 'sobre', 'tambien', 'me', 'hasta', 'hay', 'donde',
    'quien', 'desde', 'todos', 'durante', 'puede', 'esto', 'tiene', 'son'
  ]);
  
  texts.forEach(text => {
    const tokens = tokenize(text);
    tokens.forEach(token => {
      if (!stopWords.has(token)) {
        wordFrequency.set(token, (wordFrequency.get(token) || 0) + 1);
      }
    });
  });
  
  return Array.from(wordFrequency.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, topN)
    .map(([word]) => word);
}

/**
 * Calcula la similitud promedio de un texto con un grupo de textos
 */
export function calculateGroupSimilarity(text: string, groupTexts: string[]): number {
  if (groupTexts.length === 0) return 0;
  
  const similarities = groupTexts.map(groupText => 
    calculateJaccardSimilarity(text, groupText)
  );
  
  return similarities.reduce((sum, sim) => sum + sim, 0) / similarities.length;
}

/**
 * Genera un título sugerido para un grupo basado en las palabras clave comunes y contexto
 */
export function generateGroupTitle(texts: string[]): string {
  if (texts.length === 0) return 'Grupo sin categoría';
  
  const keywords = extractKeywords(texts, 3);
  
  if (keywords.length === 0) {
    return 'Grupo sin categoría';
  }
  
  // Analizar el sentimiento/contexto común
  const allText = texts.join(' ').toLowerCase();
  
  // Detectar temas comunes
  const themes = {
    problema: ['problema', 'issue', 'bug', 'error', 'fallo', 'no funciona', 'roto'],
    mejora: ['mejorar', 'optimizar', 'mejor', 'upgrade', 'actualizar', 'perfeccionar'],
    comunicacion: ['comunicacion', 'reunion', 'hablar', 'discutir', 'informar', 'avisar'],
    proceso: ['proceso', 'metodologia', 'workflow', 'flujo', 'procedimiento'],
    equipo: ['equipo', 'team', 'colaboracion', 'juntos', 'grupo'],
    codigo: ['codigo', 'code', 'programar', 'desarrollar', 'implementar', 'function'],
    documentacion: ['documentacion', 'docs', 'documentar', 'escribir', 'readme'],
    testing: ['test', 'prueba', 'qa', 'testing', 'validar', 'verificar'],
  };
  
  let detectedTheme = '';
  for (const [theme, words] of Object.entries(themes)) {
    if (words.some(word => allText.includes(word))) {
      detectedTheme = theme.charAt(0).toUpperCase() + theme.slice(1);
      break;
    }
  }
  
  // Capitalizar primera letra de cada palabra clave
  const capitalizedKeywords = keywords.map(word => 
    word.charAt(0).toUpperCase() + word.slice(1)
  );
  
  // Si detectamos un tema, incluirlo
  if (detectedTheme) {
    return `${detectedTheme}: ${capitalizedKeywords.slice(0, 2).join(' & ')}`;
  }
  
  return capitalizedKeywords.join(' & ');
}
