'use client';

import { MinusIcon, PlusIcon } from './Icons';
import { cn } from '@/lib/format';

export function QuantityStepper({ value, onChange, small = false, max = 20 }: { value: number; onChange: (v: number) => void; small?: boolean; max?: number }) {
  return (
    <div className={cn('inline-flex items-center border border-sand', small ? 'h-9' : 'h-12')}>
      <button
        type="button"
        aria-label="Diminuer la quantité"
        className={cn('flex h-full items-center justify-center text-brown transition-colors hover:text-espresso disabled:opacity-30', small ? 'w-9' : 'w-12')}
        onClick={() => onChange(value - 1)}
        disabled={value <= 1}
      >
        <MinusIcon className="h-3.5 w-3.5" />
      </button>
      <span className={cn('text-center tabular-nums', small ? 'w-7 text-sm' : 'w-10')} aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        aria-label="Augmenter la quantité"
        className={cn('flex h-full items-center justify-center text-brown transition-colors hover:text-espresso disabled:opacity-30', small ? 'w-9' : 'w-12')}
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
      >
        <PlusIcon className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
