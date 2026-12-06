'use client';

import { useState, useTransition } from 'react';
import { resendInvite } from '../../account-actions';

export function ResendInvite({ id }: { id: string }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <span className="flex items-center gap-3 text-xs">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await resendInvite(id);
            setMsg(r.error ?? r.message ?? null);
          })
        }
        className="text-brown underline-offset-4 hover:underline disabled:opacity-40"
      >
        Envoyer un lien pour choisir son mot de passe
      </button>
      {msg && <span role="status" className="text-taupe">{msg}</span>}
    </span>
  );
}
