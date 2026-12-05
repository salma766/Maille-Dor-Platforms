import { NextResponse } from 'next/server';
import { cartInputSchema, quoteCart } from '@/lib/checkout';

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = cartInputSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Panier invalide' }, { status: 400 });
  const { couponRow: _c, ...quote } = await quoteCart(parsed.data);
  return NextResponse.json(quote, { headers: { 'Cache-Control': 'no-store' } });
}
