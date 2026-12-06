'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Monogram } from '../brand/Logo';
import { cn } from '@/lib/format';
import { MenuIcon, CloseIcon } from '../shop/Icons';

type Item = { href: string; label: string; badge?: number; editor?: boolean };

export function AdminNav({ newOrders, role, email, logout }: { newOrders: number; role: 'admin' | 'editor'; email: string; logout: () => Promise<void> }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const items: Item[] = [
    { href: '/admin', label: 'Tableau de bord' },
    { href: '/admin/commandes', label: 'Commandes', badge: newOrders, editor: true },
    { href: '/admin/produits', label: 'Produits' },
    { href: '/admin/categories', label: 'Catégories' },
    { href: '/admin/promotions', label: 'Coupons et promotions' },
    { href: '/admin/contenu', label: 'Contenu du site' },
    { href: '/admin/utilisateurs', label: 'Utilisateurs' },
  ].filter((i) => role === 'admin' || i.editor);
  const active = (href: string) => (href === '/admin' ? pathname === '/admin' : pathname.startsWith(href));

  const nav = (
    <nav className="flex flex-col gap-1">
      {items.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          onClick={() => setOpen(false)}
          className={cn(
            'flex items-center justify-between px-4 py-3 text-[0.78rem] tracking-wide transition-colors',
            active(i.href) ? 'bg-espresso text-ivory' : 'text-espresso/80 hover:bg-champagne/60'
          )}
        >
          {i.label}
          {!!i.badge && <span className={cn('min-w-5 rounded-full px-1.5 text-center text-[0.65rem]', active(i.href) ? 'bg-ivory text-espresso' : 'bg-espresso text-ivory')}>{i.badge}</span>}
        </Link>
      ))}
    </nav>
  );

  const footer = (
    <div className="border-t border-sand/70 pt-5 text-xs text-brown">
      <p className="truncate">{email}</p>
      <p className="mt-0.5 text-taupe">{role === 'admin' ? 'Administrateur' : 'Éditeur (commandes)'}</p>
      <div className="mt-4 flex items-center gap-4">
        <Link href="/" target="_blank" className="underline-offset-4 hover:underline">
          Voir le site
        </Link>
        <form action={logout}>
          <button className="underline-offset-4 hover:underline">Déconnexion</button>
        </form>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile */}
      <div className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-sand/70 bg-ivory px-4 lg:hidden">
        <button onClick={() => setOpen(true)} aria-label="Menu" className="p-2">
          <MenuIcon className="h-6 w-6" />
        </button>
        <span className="font-serif text-lg tracking-[0.2em]">MAILLE D’OR</span>
        <Link href="/admin/commandes" className="relative p-2 text-xs">
          {newOrders > 0 && <span className="rounded-full bg-espresso px-2 py-0.5 text-ivory">{newOrders}</span>}
        </Link>
      </div>
      <div className={cn('fixed inset-0 z-50 bg-espresso/30 transition-opacity lg:hidden', open ? 'opacity-100' : 'pointer-events-none opacity-0')} onClick={() => setOpen(false)} />
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-72 flex-col gap-8 bg-linen-texture p-5 transition-transform duration-500 lg:sticky lg:top-0 lg:z-auto lg:h-screen lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex items-center justify-between">
          <Link href="/admin" className="flex items-center gap-3">
            <Monogram id="adm" className="h-11 w-11 text-espresso" />
            <span>
              <span className="block font-serif text-lg leading-none tracking-[0.18em]">MAILLE D’OR</span>
              <span className="text-[0.55rem] uppercase tracking-[0.3em] text-gold">Back-office</span>
            </span>
          </Link>
          <button onClick={() => setOpen(false)} className="p-1 lg:hidden" aria-label="Fermer">
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1">{nav}</div>
        {footer}
      </aside>
    </>
  );
}
