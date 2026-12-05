import { ORDER_STATUS_LABELS, type OrderStatus } from '@/lib/types';
import { cn } from '@/lib/format';

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 md:mb-10 md:flex-row md:items-end md:justify-between">
      <div>
        <h1 className="text-4xl md:text-[2.8rem]">{title}</h1>
        {subtitle && <p className="mt-2 text-sm text-brown">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </div>
  );
}

export function Card({ children, className = '', title, actions }: { children: React.ReactNode; className?: string; title?: string; actions?: React.ReactNode }) {
  return (
    <section className={cn('border border-sand/70 bg-[#fffdf9] p-5 md:p-7', className)}>
      {(title || actions) && (
        <div className="mb-5 flex items-center justify-between gap-4">
          {title && <h2 className="font-serif text-2xl">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

const STATUS_STYLE: Record<OrderStatus, string> = {
  new: 'bg-espresso text-ivory',
  pending: 'bg-rose/60 text-espresso',
  confirmed: 'bg-champagne text-espresso',
  preparing: 'bg-sand/70 text-espresso',
  shipped: 'bg-gold-light/70 text-espresso',
  delivered: 'bg-[#dfe5d6] text-espresso',
  cancelled: 'bg-transparent text-taupe line-through ring-1 ring-sand',
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={cn('inline-block whitespace-nowrap px-2.5 py-1 text-[0.62rem] uppercase tracking-[0.14em]', STATUS_STYLE[status])}>{ORDER_STATUS_LABELS[status]}</span>;
}

export function Pill({ children, tone = 'neutral' }: { children: React.ReactNode; tone?: 'neutral' | 'dark' | 'muted' | 'gold' }) {
  const t = { neutral: 'bg-champagne', dark: 'bg-espresso text-ivory', muted: 'text-taupe ring-1 ring-sand', gold: 'bg-gold-light/60' }[tone];
  return <span className={cn('inline-block whitespace-nowrap px-2 py-0.5 text-[0.6rem] uppercase tracking-[0.14em]', t)}>{children}</span>;
}

export function Label({ children, htmlFor }: { children: React.ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="field-label">
      {children}
    </label>
  );
}

/** Champ texte « admin » : encadré, lisible */
export const inputCls = 'w-full border border-sand bg-ivory/60 px-3.5 py-2.5 text-sm text-espresso outline-none transition-colors focus:border-espresso placeholder:text-taupe/70';
