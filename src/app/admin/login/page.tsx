import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { LoginForm } from './LoginForm';
import { AuthShell } from '@/components/admin/AuthShell';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Connexion · Back-office', robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ reinitialise?: string }> }) {
  if (await getSession()) redirect('/admin');
  const { reinitialise } = await searchParams;
  return (
    <AuthShell id="login" title="Espace administration">
      {reinitialise && (
        <p role="status" className="mt-6 bg-champagne px-4 py-3 text-sm">
          Mot de passe enregistré. Vous pouvez vous connecter.
        </p>
      )}
      <LoginForm />
      <p className="mt-6 text-center text-xs">
        <Link href="/admin/mot-de-passe-oublie" className="text-brown underline-offset-4 hover:underline">
          Mot de passe oublié ?
        </Link>
      </p>
    </AuthShell>
  );
}
