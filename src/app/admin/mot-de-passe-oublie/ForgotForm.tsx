'use client';

import { useActionState } from 'react';
import { requestPasswordReset } from '../account-actions';
import { PendingContext, SubmitButton, useKeepValuesSubmit } from '@/components/admin/ui';

export function ForgotForm() {
  const [state, action] = useActionState(requestPasswordReset, null);
  const { pending, onSubmit } = useKeepValuesSubmit(action);
  if (state?.ok) return <p role="status" className="mt-8 bg-champagne px-4 py-4 text-sm leading-relaxed">{state.message}</p>;
  return (
    <PendingContext.Provider value={pending}>
      <form action={action} onSubmit={onSubmit} className="mt-8 space-y-7">
        <label className="block">
          <span className="field-label">E-mail</span>
          <input name="email" type="email" required autoComplete="username" className="field" />
        </label>
        {state?.error && <p role="alert" className="text-sm text-brown">{state.error}</p>}
        <SubmitButton className="w-full" pendingLabel="Envoi…">
          Recevoir le lien
        </SubmitButton>
      </form>
    </PendingContext.Provider>
  );
}
