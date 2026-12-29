'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { api } from '@/lib/auth';

interface Confirm {
  status: string;
  applied: boolean;
  premiumUntil: string | null;
}

function Result() {
  const params = useSearchParams();
  const paymentId = params.get('payment_id') || params.get('collection_id');
  const [data, setData] = useState<Confirm | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!paymentId) return;
    api<Confirm>('/payments/confirm', { method: 'POST', body: { paymentId } })
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : 'No se pudo confirmar el pago'));
  }, [paymentId]);

  // Pago aprobado: vuelve solo a las salas tras unos segundos
  useEffect(() => {
    if (data?.status !== 'approved') return;
    const t = setTimeout(() => window.location.assign('/rooms'), 4000);
    return () => clearTimeout(t);
  }, [data]);

  let msg = 'Confirmando tu pago…';
  if (!paymentId) msg = 'No encontramos el pago.';
  else if (error) msg = error;
  else if (data?.status === 'approved')
    msg = `✅ Premium activo hasta ${data.premiumUntil ? new Date(data.premiumUntil).toLocaleDateString() : '—'}`;
  else if (data?.status === 'pending' || data?.status === 'in_process') msg = '⏳ Pago pendiente. Se activará al acreditarse.';
  else if (data) msg = '❌ Pago rechazado. Podés intentarlo de nuevo.';

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-bold">{msg}</h1>
      <Link href="/rooms" className="rounded-md bg-indigo-600 px-4 py-2 font-semibold text-white">
        Volver a mis salas
      </Link>
    </main>
  );
}

export default function PaymentResultPage() {
  return (
    <Suspense fallback={null}>
      <Result />
    </Suspense>
  );
}
