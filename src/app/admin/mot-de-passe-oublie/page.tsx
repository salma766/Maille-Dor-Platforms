import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthShell } from '@/components/admin/AuthShell';
import { ForgotForm } from './ForgotForm';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Mot de passe oublié · Back-office', robots: { index: false } };

export default function ForgotPage() {
  return (
    <AuthShell id="forgot" title="Mot de passe oublié">
      <p className="mt-4 text-center text-sm text-brown">Indiquez l’adresse e-mail de votre compte : nous vous envoyons un lien pour choisir un nouveau mot de passe.</p>
      <ForgotForm />
      <p className="mt-6 text-center text-xs">
        <Link href="/admin/login" className="text-brown underline-offset-4 hover:underline">
          Retour à la connexion
        </Link>
      </p>
    </AuthShell>
  );
}
