import type { Metadata } from 'next';
import { requireAdmin } from '@/lib/auth';
import { getStore } from '@/lib/db';
import { AdminNav } from '@/components/admin/AdminNav';
import { logout } from '../actions';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: { default: 'Back-office', template: '%s · Back-office MAILLE D’OR' }, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin('editor');
  const store = getStore();
  const orders = await store.listOrders();
  const newOrders = orders.filter((o) => o.status === 'new').length;
  return (
    <div className="min-h-screen bg-ivory lg:grid lg:grid-cols-[288px_1fr]">
      <AdminNav newOrders={newOrders} role={user.role} email={user.email} logout={logout} />
      <div className="min-w-0 px-4 py-8 md:px-8 lg:px-12 lg:py-12">
        {store.kind === 'local' && (
          <p className="mb-8 border border-gold/40 bg-champagne/50 px-4 py-3 text-xs text-brown">
            Mode démonstration : les données sont enregistrées localement. Configurez Supabase (voir README) pour la mise en ligne.
          </p>
        )}
        {children}
      </div>
    </div>
  );
}
