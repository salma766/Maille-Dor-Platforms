/**
 * Remplit Supabase avec le contenu de démonstration (catégories, produits, promotions, coupons, contenu du site).
 * Usage : npm run seed:supabase   (lit .env.local)
 */
import { createClient } from '@supabase/supabase-js';
import { buildSeed } from '../src/lib/db/seed';

const rawUrl = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
const url = rawUrl ? new URL(rawUrl).origin : '';
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY sont requis (fichier .env.local).');
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false } });

async function run() {
  const { count } = await db.from('products').select('id', { count: 'exact', head: true });
  if ((count ?? 0) > 0 && !process.argv.includes('--force')) {
    console.log('La base contient déjà des produits. Relancez avec --force pour ajouter quand même la démo.');
    return;
  }
  const seed = buildSeed();
  const ok = <T>(r: { error: { message: string } | null; data: T }) => {
    if (r.error) throw new Error(r.error.message);
    return r.data;
  };
  ok(await db.from('categories').insert(seed.categories));
  for (const p of seed.products) {
    const { images, promotions, ...row } = p;
    ok(await db.from('products').insert(row));
    if (images.length) ok(await db.from('product_images').insert(images.map((im) => ({ ...im, product_id: p.id }))));
    if (promotions.length) ok(await db.from('promotions').insert(promotions));
  }
  ok(await db.from('coupons').insert(seed.coupons));
  ok(await db.from('settings').upsert({ id: 1, data: seed.settings }));
  console.log(`Démo importée : ${seed.categories.length} catégories, ${seed.products.length} produits, ${seed.coupons.length} coupons.`);
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
