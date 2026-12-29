import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

// Configuración (en .env.local). Funciona con OpenAI o cualquier API compatible.
const API_KEY = process.env.AI_API_KEY;
const BASE_URL = process.env.AI_BASE_URL ?? 'https://api.openai.com/v1';
// Dirección del servidor de salas visto desde este servidor (en Docker suele ser distinta a localhost)
const SERVER_URL = process.env.SERVER_API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';
const MODEL = process.env.AI_MODEL ?? 'gpt-4o-mini';

// Sin clave de IA se devuelven arranques genéricos para no dejar el botón roto
const POOL = [
  'Algo que funcionó muy bien fue...',
  'Me sentí bloqueado cuando...',
  'Una idea para mejorar sería...',
  'Me gustaría que como equipo...',
  'Lo que más me ayudó esta semana fue...',
  'Me sorprendió que...',
  'Algo que repetiría sin dudar es...',
  'Nos hizo perder tiempo...',
  'Necesitamos hablar de...',
  'Me gustaría dejar de...',
  'Un reconocimiento para...',
  'Si pudiera cambiar una cosa sería...',
  'La comunicación mejoraría si...',
  'Aprendí que...',
  'Un riesgo que veo es...',
  'Lo que más disfruté fue...',
];

function pick(exclude: string[]): string[] {
  const fresh = POOL.filter((x) => !exclude.includes(x));
  const base = fresh.length >= 4 ? fresh : POOL;
  return [...base].sort(() => Math.random() - 0.5).slice(0, 4);
}

function clean(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((x): x is string => typeof x === 'string')
    .map((x) => x.trim().slice(0, 140))
    .filter(Boolean)
    .slice(0, 4);
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { draft?: unknown; previous?: unknown; room?: unknown; token?: unknown };
  const previous = clean(body.previous);
  const draft = typeof body.draft === 'string' ? body.draft.trim().slice(0, 300) : '';

  if (!API_KEY) return NextResponse.json({ ideas: pick(previous), source: 'local' });

  // En una sala, el servidor lleva la cuenta de usos de IA (la demo tiene tope); si se agotó, se usa el pool local
  if (typeof body.room === 'string' && typeof body.token === 'string') {
    const use = await fetch(`${SERVER_URL}/rooms/${encodeURIComponent(body.room)}/ai-use`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${body.token}` },
      body: '{}',
    })
      .then((r) => r.json() as Promise<{ ok?: boolean }>)
      .catch(() => ({ ok: false }));
    if (!use.ok) return NextResponse.json({ ideas: pick(previous), source: 'local' });
  }

  const avoid = previous.length ? ` No repitas estas ideas: ${previous.join(' | ')}.` : '';
  const prompt = draft
    ? `Esta es una nota a medias de una retrospectiva ágil: "${draft}". Sugiere 4 formas distintas de continuarla o mejorarla.${avoid}`
    : 'Sugiere 4 formas de empezar una nota en una retrospectiva ágil (qué salió bien, qué no, qué mejorar).' + avoid;

  try {
    const res = await fetch(`${BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${API_KEY}` },
      body: JSON.stringify({
        model: MODEL,
        temperature: 1,
        max_tokens: 250,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              'Ayudas a equipos en retrospectivas. Responde SOLO JSON: {"ideas": ["...", "...", "...", "..."]}. ' +
              'Cada idea en español, máximo 15 palabras, empieza una frase que la persona completará (puede terminar en "..."). Sin datos personales.',
          },
          { role: 'user', content: prompt },
        ],
      }),
    });
    if (!res.ok) throw new Error(`IA respondió ${res.status}`);
    const data = await res.json();
    const parsed = JSON.parse(data?.choices?.[0]?.message?.content ?? '{}');
    const ideas = clean(parsed.ideas);
    if (ideas.length === 0) throw new Error('Respuesta vacía');
    return NextResponse.json({ ideas, source: 'ai' });
  } catch (err) {
    console.error('note-ideas:', err);
    return NextResponse.json({ ideas: pick(previous), source: 'local' });
  }
}
