'use client';

import { useState } from 'react';
import { ArrowIcon } from './Icons';

export function NewsletterForm() {
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = new FormData(e.currentTarget).get('email');
    setState('loading');
    const res = await fetch('/api/newsletter', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) }).catch(() => null);
    if (!res) {
      setState('error');
      setMessage('Connexion impossible. Vérifiez votre réseau et réessayez.');
      return;
    }
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setState('done');
      setMessage('Merci. Vous serez la première informée de nos nouvelles pièces.');
    } else {
      setState('error');
      setMessage(data.error ?? 'Une erreur est survenue.');
    }
  }

  if (state === 'done') return <p className="font-serif text-xl italic text-brown">{message}</p>;

  return (
    <form method="post" onSubmit={onSubmit} className="w-full max-w-md">
      <label htmlFor="nl-email" className="sr-only">
        Adresse e-mail
      </label>
      <div className="flex items-center border-b border-espresso/40 transition-colors focus-within:border-espresso">
        <input id="nl-email" name="email" type="email" required placeholder="Votre adresse e-mail" className="w-full bg-transparent py-4 text-[0.95rem] outline-none placeholder:text-taupe" />
        <button type="submit" disabled={state === 'loading'} className="flex items-center gap-3 py-4 pl-4 text-[0.65rem] uppercase tracking-[0.25em] text-espresso disabled:opacity-40" aria-label="S’inscrire">
          S’inscrire <ArrowIcon className="h-3 w-7" />
        </button>
      </div>
      {state === 'error' && <p className="mt-3 text-sm text-brown">{message}</p>}
    </form>
  );
}
