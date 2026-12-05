import { NextResponse } from 'next/server';
import { placeOrder } from '@/lib/checkout';

// Limite simple anti-abus : 8 commandes / 10 min par adresse IP (par instance)
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 8;
}

export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  if (limited(ip)) return NextResponse.json({ error: 'Trop de tentatives. Merci de patienter quelques minutes.' }, { status: 429 });
  const body = await req.json().catch(() => null);
  const result = await placeOrder(body);
  if (result.ok) return NextResponse.json({ reference: result.reference }, { status: 201 });
  return NextResponse.json({ error: result.error, quote: result.quote }, { status: 422 });
}
