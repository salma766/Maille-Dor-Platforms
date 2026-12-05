import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getStore } from '@/lib/db';

const schema = z.object({ email: z.string().trim().toLowerCase().email().max(200) });

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Adresse e-mail invalide.' }, { status: 400 });
  await getStore().addSubscriber(parsed.data.email);
  return NextResponse.json({ ok: true });
}
