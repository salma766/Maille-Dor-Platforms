import { LogoStacked } from '@/components/brand/Logo';

/** Cadre commun des pages de connexion, mot de passe oublié et réinitialisation */
export function AuthShell({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-linen-texture px-6 py-10">
      <div className="w-full max-w-sm bg-ivory px-8 py-12 shadow-[0_30px_80px_rgba(51,40,32,0.08)] md:px-10">
        <LogoStacked id={id} />
        <h1 className="mt-10 text-center text-3xl">{title}</h1>
        {children}
      </div>
    </div>
  );
}
