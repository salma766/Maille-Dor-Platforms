import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { LoginForm } from './LoginForm';
import { LogoStacked } from '@/components/brand/Logo';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Connexion · Back-office', robots: { index: false } };

export default async function LoginPage() {
  if (await getSession()) redirect('/admin');
  return (
    <div className="flex min-h-screen items-center justify-center bg-linen-texture px-6">
      <div className="w-full max-w-sm bg-ivory px-8 py-12 shadow-[0_30px_80px_rgba(51,40,32,0.08)] md:px-10">
        <LogoStacked id="login" />
        <h1 className="mt-10 text-center text-3xl">Espace administration</h1>
        <LoginForm />
      </div>
    </div>
  );
}
