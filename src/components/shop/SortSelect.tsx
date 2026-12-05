'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';

const OPTIONS = [
  { value: 'selection', label: 'Notre sélection' },
  { value: 'nouveautes', label: 'Nouveautés' },
  { value: 'prix-asc', label: 'Prix croissant' },
  { value: 'prix-desc', label: 'Prix décroissant' },
];

export function SortSelect({ value }: { value: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  return (
    <label className="flex items-center gap-2 text-[0.66rem] uppercase tracking-[0.18em] text-brown">
      <span className="hidden sm:inline">Trier</span>
      <select
        value={value}
        onChange={(e) => {
          const p = new URLSearchParams(params.toString());
          if (e.target.value === 'selection') p.delete('tri');
          else p.set('tri', e.target.value);
          router.push(`${pathname}${p.toString() ? `?${p}` : ''}`, { scroll: false });
        }}
        className="cursor-pointer bg-transparent py-1.5 text-[0.66rem] uppercase tracking-[0.18em] text-espresso outline-none"
      >
        {OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
