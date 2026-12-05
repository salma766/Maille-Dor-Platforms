/**
 * Crée (ou promeut) un compte administrateur Supabase.
 * Usage : npm run admin:create -- email@exemple.com "MotDePasseSolide" [admin|editor]
 */
import { createClient } from '@supabase/supabase-js';

const [email, password, role = 'admin'] = process.argv.slice(2);
const rawUrl = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
const url = rawUrl ? new URL(rawUrl).origin : '';
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key || !email || !password || !['admin', 'editor'].includes(role)) {
  console.error('Usage : npm run admin:create -- email motdepasse [admin|editor]  (variables Supabase requises)');
  process.exit(1);
}
if (password.length < 10) {
  console.error('Choisissez un mot de passe d’au moins 10 caractères.');
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false } });

async function run() {
  let userId: string | undefined;
  const created = await db.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) {
    const list = await db.auth.admin.listUsers({ perPage: 1000 });
    userId = list.data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase())?.id;
    if (!userId) throw created.error;
    await db.auth.admin.updateUserById(userId, { password });
  } else userId = created.data.user.id;
  const r = await db.from('admin_users').upsert({ id: userId, email, role });
  if (r.error) throw r.error;
  console.log(`Compte ${role} prêt : ${email}`);
}
run().catch((e) => {
  console.error(e.message ?? e);
  process.exit(1);
});
