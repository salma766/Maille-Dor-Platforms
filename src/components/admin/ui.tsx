'use client';

import { createContext, useActionState, useContext, useEffect, useRef, useState, useTransition } from 'react';
import { useFormStatus } from 'react-dom';
import type { ActionState } from '@/app/admin/actions';
import { cn } from '@/lib/format';

/** Indique qu'une action est en cours (formulaires soumis sans réinitialisation automatique). */
export const PendingContext = createContext(false);

/**
 * Soumet le formulaire à l'action sans laisser React vider les champs :
 * en cas d'erreur, la saisie est conservée.
 */
export function useKeepValuesSubmit(formAction: (fd: FormData) => void) {
  const [pending, start] = useTransition();
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    start(() => formAction(fd));
  };
  return { pending, onSubmit };
}

export function SubmitButton({ children, className = '', pendingLabel = 'Enregistrement…' }: { children: React.ReactNode; className?: string; pendingLabel?: string }) {
  const status = useFormStatus();
  const ctxPending = useContext(PendingContext);
  const pending = status.pending || ctxPending;
  return (
    <button type="submit" disabled={pending} className={cn('btn-primary', className)}>
      {pending ? pendingLabel : children}
    </button>
  );
}

/** Formulaire branché sur une action serveur avec message de retour. */
export function ActionForm({
  action,
  children,
  className = '',
  resetOnSuccess = false,
}: {
  action: (state: ActionState, form: FormData) => Promise<ActionState>;
  children: React.ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
}) {
  const [state, formAction] = useActionState(action, null);
  const { pending, onSubmit } = useKeepValuesSubmit(formAction);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);
  return (
    <PendingContext.Provider value={pending}>
      <form ref={ref} action={formAction} onSubmit={onSubmit} className={className}>
        {children}
        <Feedback state={state} />
      </form>
    </PendingContext.Provider>
  );
}

export function Feedback({ state }: { state: ActionState }) {
  if (!state) return null;
  return (
    <p role="status" className={cn('mt-4 px-4 py-3 text-sm', state.error ? 'bg-rose/40 text-espresso' : 'bg-champagne text-espresso')}>
      {state.error ?? state.message}
    </p>
  );
}

/** Bouton qui déclenche une action serveur simple (bascule, déplacement…). */
export function ActionButton({
  action,
  children,
  className = '',
  confirm,
  title,
}: {
  action: () => Promise<unknown>;
  children: React.ReactNode;
  className?: string;
  confirm?: string;
  title?: string;
}) {
  const [pending, start] = useTransition();
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <button
      type="button"
      title={title}
      disabled={pending}
      onClick={() => {
        if (confirm && !armed) return setArmed(true);
        setArmed(false);
        start(async () => {
          await action();
        });
      }}
      className={cn('transition-opacity disabled:opacity-40', className, armed && 'text-red-800')}
    >
      {armed ? confirm : children}
    </button>
  );
}

export function Toggle({ on, action, label }: { on: boolean; action: () => Promise<unknown>; label: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      title={label}
      disabled={pending}
      onClick={() => start(async () => void (await action()))}
      className={cn('relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors disabled:opacity-50', on ? 'bg-espresso' : 'bg-sand')}
    >
      <span className={cn('inline-block h-4 w-4 rounded-full bg-ivory shadow transition-transform', on ? 'translate-x-[18px]' : 'translate-x-0.5')} />
    </button>
  );
}

export function Checkbox({ name, defaultChecked, label, hint }: { name: string; defaultChecked?: boolean; label: string; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="mt-0.5 h-4 w-4 accent-[#332820]" />
      <span>
        <span className="text-sm">{label}</span>
        {hint && <span className="block text-xs text-taupe">{hint}</span>}
      </span>
    </label>
  );
}
