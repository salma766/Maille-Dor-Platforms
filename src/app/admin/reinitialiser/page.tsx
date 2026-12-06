import type { Metadata } from 'next';
import Link from 'next/link';
import { verifyResetToken } from '@/lib/auth';
import { AuthShell } from '@/components/admin/AuthShell';
import { ResetForm } from './ResetForm';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Nouveau mot de passe · Back-office', robots: { index: false }, referrer: 'no-referrer' };

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = '' } = await searchParams;
  const account = token ? await verifyResetToken(token) : null;
  return (
    <AuthShell id="reset" title="Nouveau mot de passe">
      {account ? (
        <>
          <p className="mt-4 text-center text-sm text-brown">
            Compte : <strong className="font-medium text-espresso">{account.email}</strong>
          </p>
          <ResetForm token={token} />
        </>
      ) : (
        <>
          <p role="alert" className="mt-8 bg-rose/40 px-4 py-3 text-sm">Ce lien a expiré ou a déjà été utilisé.</p>
          <Link href="/admin/mot-de-passe-oublie" className="btn-primary mt-6 w-full">
            Faire une nouvelle demande
          </Link>
        </>
      )}
    </AuthShell>
  );
}
