'use client';

import { useActionState } from 'react';
import { resetPassword } from '../account-actions';
import { PendingContext, SubmitButton, useKeepValuesSubmit } from '@/components/admin/ui';

export function ResetForm({ token }: { token: string }) {
  const [state, action] = useActionState(resetPassword, null);
  const { pending, onSubmit } = useKeepValuesSubmit(action);
  return (
    <PendingContext.Provider value={pending}>
      <form action={action} onSubmit={onSubmit} className="mt-8 space-y-7">
        <input type="hidden" name="token" value={token} />
        <label className="block">
          <span className="field-label">Nouveau mot de passe</span>
          <input name="password" type="password" required minLength={10} autoComplete="new-password" className="field" />
          <span className="mt-1.5 block text-xs text-taupe">10 caractères minimum.</span>
        </label>
        <label className="block">
          <span className="field-label">Confirmer le mot de passe</span>
          <input name="confirm" type="password" required minLength={10} autoComplete="new-password" className="field" />
        </label>
        {state?.error && <p role="alert" className="text-sm text-brown">{state.error}</p>}
        <SubmitButton className="w-full" pendingLabel="Enregistrement…">
          Enregistrer
        </SubmitButton>
      </form>
    </PendingContext.Provider>
  );
}
