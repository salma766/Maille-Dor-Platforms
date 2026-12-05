'use client';

import { useActionState } from 'react';
import { login } from '../actions';
import { PendingContext, SubmitButton, useKeepValuesSubmit } from '@/components/admin/ui';

export function LoginForm() {
  const [state, action] = useActionState(login, null);
  const { pending, onSubmit } = useKeepValuesSubmit(action);
  return (
    <PendingContext.Provider value={pending}>
    {/* action : envoi sécurisé (POST) même avant le chargement du JavaScript, jamais d’identifiants dans l’URL */}
    <form action={action} onSubmit={onSubmit} className="mt-8 space-y-7">
      <label className="block">
        <span className="field-label">E-mail</span>
        <input name="email" type="email" required autoComplete="username" className="field" />
      </label>
      <label className="block">
        <span className="field-label">Mot de passe</span>
        <input name="password" type="password" required autoComplete="current-password" className="field" />
      </label>
      {state?.error && <p className="text-sm text-brown">{state.error}</p>}
      <SubmitButton className="w-full" pendingLabel="Connexion…">
        Se connecter
      </SubmitButton>
    </form>
    </PendingContext.Provider>
  );
}
