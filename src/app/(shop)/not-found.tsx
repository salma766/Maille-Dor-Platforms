import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex flex-col items-center px-6 py-32 text-center">
      <p className="eyebrow">Page introuvable</p>
      <h1 className="mt-5 text-5xl md:text-6xl">Une maille a filé…</h1>
      <p className="mt-6 max-w-md font-serif text-xl italic text-brown">La page que vous cherchez n’existe pas ou n’est plus disponible.</p>
      <Link href="/boutique" className="btn-primary mt-10">Retour à la boutique</Link>
    </div>
  );
}
