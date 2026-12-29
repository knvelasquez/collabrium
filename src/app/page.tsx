'use client';

import { useEffect, useState } from 'react';
import { api, startGuest, type PlanPrice } from '@/lib/auth';

const FEATURES = [
  { icon: '⚡', title: 'Tiempo real', text: 'Notas, reacciones y cursores de todo el equipo se ven al instante.' },
  { icon: '🗂️', title: 'Agrupa ideas', text: 'Arrastra y agrupa notas parecidas para encontrar los temas importantes.' },
  { icon: '✅', title: 'Accionables', text: 'Convierte las conclusiones en tareas claras antes de cerrar la retro.' },
  { icon: '⏱️', title: 'Temporizador compartido', text: 'Todos ven el mismo reloj y la sala se cierra sola al terminar.' },
  { icon: '💡', title: 'Ideas con IA', text: 'Si no sabes cómo empezar una nota, pide sugerencias.' },
  { icon: '🖼️', title: 'Exporta el tablero', text: 'Descarga el tablero como imagen para compartirlo con el equipo.' },
];

const STEPS = [
  { n: '1', title: 'Crea la sala', text: 'Con tu apodo (demo) o con tu cuenta de Google.' },
  { n: '2', title: 'Invita con un enlace', text: 'Quien lo abre entra con solo escribir su nombre en la demo.' },
  { n: '3', title: 'Hagan la retro', text: 'Escriban, voten, agrupen y definan los siguientes pasos.' },
];

const PLANS = [
  {
    name: 'Demo',
    time: '5 minutos',
    items: ['Sin registro: solo un apodo', 'Hasta 5 personas', 'Tablero con notas de ejemplo', 'Guárdala después con Google'],
  },
  {
    name: 'Básico',
    time: 'Gratis · hasta 60 minutos',
    items: ['Inicia sesión con Google', 'Salas de hasta 2 personas', '10 min de prueba con todas las funciones', 'Funciones limitadas después'],
  },
  {
    name: 'Premium',
    time: '',
    items: ['Salas de hasta 25 personas', 'Hasta 180 minutos', 'Todas las funciones: temporizador, exportar, accionables, ideas con IA'],
    highlight: true,
  },
];

export default function Home() {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [price, setPrice] = useState<PlanPrice | null>(null);

  useEffect(() => {
    api<PlanPrice>('/payments/price').then(setPrice).catch(() => null);
  }, []);

  const tryDemo = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await startGuest(name.trim());
      const room = await api<{ code: string }>('/rooms/demo', { method: 'POST', body: {} });
      window.location.assign(`/room/${room.code}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  const demoForm = (
    <form onSubmit={tryDemo} className="flex w-full max-w-md flex-col gap-3 sm:flex-row">
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={30}
        placeholder="Tu apodo"
        aria-label="Tu apodo"
        className="min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
      />
      <button
        disabled={busy || !name.trim()}
        className="rounded-lg bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow hover:bg-indigo-700 disabled:opacity-50"
      >
        {busy ? 'Creando…' : 'Probar demo'}
      </button>
    </form>
  );

  return (
    <div className="flex-1 bg-gradient-to-b from-slate-50 via-white to-blue-50 text-gray-900">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <a href="/" className="text-xl font-bold text-indigo-700">
          Collabrium
        </a>
        <div className="flex items-center gap-4 text-sm font-medium">
          <a href="#funciones" className="hidden text-gray-600 hover:text-gray-900 sm:inline">Funciones</a>
          <a href="#planes" className="hidden text-gray-600 hover:text-gray-900 sm:inline">Planes</a>
          <a href="/login" className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-gray-800 shadow-sm hover:bg-gray-50">
            Iniciar sesión
          </a>
        </div>
      </nav>

      <header className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-6 pb-20 pt-16 text-center">
        <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">Retrospectivas en tiempo real</span>
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Retros de equipo que sí terminan en acciones</h1>
        <p className="max-w-xl text-lg text-gray-600">
          Un tablero colaborativo para escribir, votar y agrupar ideas juntos, y salir con tareas claras. Pruébalo en 5 minutos, sin registrarte.
        </p>
        {demoForm}
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <p className="text-xs text-gray-500">Solo necesitas un apodo. Sin correo ni contraseña.</p>
      </header>

      <section id="funciones" className="mx-auto max-w-6xl px-6 py-16">
        <h2 className="text-center text-3xl font-bold">Todo lo que necesita tu retro</h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
              <div className="text-3xl" aria-hidden>{f.icon}</div>
              <h3 className="mt-3 font-semibold">{f.title}</h3>
              <p className="mt-1 text-sm text-gray-600">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-indigo-50 py-16">
        <div className="mx-auto max-w-5xl px-6">
          <h2 className="text-center text-3xl font-bold">Cómo funciona</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.n} className="text-center">
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-indigo-600 font-bold text-white">{s.n}</div>
                <h3 className="mt-3 font-semibold">{s.title}</h3>
                <p className="mt-1 text-sm text-gray-600">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="planes" className="mx-auto max-w-4xl px-6 py-16">
        <h2 className="text-center text-3xl font-bold">Elige cómo empezar</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {PLANS.map((p) => (
            <div key={p.name} className={`rounded-2xl bg-white p-6 shadow-sm ${p.highlight ? 'border-2 border-indigo-500' : 'border border-gray-200'}`}>
              <h3 className="text-xl font-bold">{p.name}</h3>
              <p className="mt-1 text-sm font-semibold text-indigo-700">{p.name === 'Premium' && price?.enabled ? `${price.currency} ${price.amount} / ${price.durationDays} días` : p.time}</p>
              <ul className="mt-4 space-y-2 text-sm text-gray-700">
                {p.items.map((i) => (
                  <li key={i} className="flex gap-2"><span aria-hidden>✔️</span>{i}</li>
                ))}
              </ul>
              {p.name !== 'Demo' ? (
                <a href="/login?next=/rooms" className={p.highlight ? 'mt-6 block rounded-lg bg-indigo-600 px-4 py-2 text-center text-sm font-semibold text-white hover:bg-indigo-700' : 'mt-6 block rounded-lg border border-indigo-600 px-4 py-2 text-center text-sm font-semibold text-indigo-700 hover:bg-indigo-50'}>
                  {p.highlight ? 'Entrar y pasar a Premium' : 'Entrar con Google'}
                </a>
              ) : (
                <a href="#top-demo" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="mt-6 block rounded-lg border border-indigo-600 px-4 py-2 text-center text-sm font-semibold text-indigo-700 hover:bg-indigo-50">
                  Probar la demo
                </a>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto flex max-w-3xl flex-col items-center gap-5 px-6 pb-20 text-center">
        <h2 className="text-3xl font-bold">¿Listo para tu próxima retro?</h2>
        <p className="text-gray-600">Crea una demo ahora y compártela con tu equipo.</p>
        {demoForm}
      </section>

      <footer className="border-t border-gray-200 py-6 text-center text-xs text-gray-500">
        © {new Date().getFullYear()} Collabrium · <a href="/about" className="underline">Acerca de</a>
      </footer>
    </div>
  );
}
