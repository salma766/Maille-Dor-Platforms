'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Monogram, Wordmark } from '../brand/Logo';
import { useCart } from './CartProvider';
import { BagIcon, CloseIcon, MenuIcon, SearchIcon, InstagramIcon } from './Icons';
import { cn } from '@/lib/format';

const NAV = [
  { href: '/', label: 'Accueil' },
  { href: '/boutique', label: 'Boutique' },
  { href: '/collections', label: 'Collections' },
  { href: '/notre-histoire', label: 'Notre histoire' },
  { href: '/contact', label: 'Contact' },
];

export function Header({ instagramUrl }: { instagramUrl: string }) {
  const pathname = usePathname();
  const { count, ready, setDrawerOpen } = useCart();
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  // Le champ de recherche reçoit le focus à l'ouverture ; Échap ferme recherche et menu
  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setSearchOpen(false);
      setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Ferme les panneaux quand on change de page
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
    setSearchOpen(false);
  }

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
  }, [open]);

  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  return (
    <>
    <header
      className={cn(
        'sticky top-0 z-40 transition-all duration-500',
        scrolled ? 'bg-ivory/95 backdrop-blur-sm shadow-[0_1px_0_rgba(51,40,32,0.08)]' : 'bg-ivory'
      )}
    >
      <div className="mx-auto grid h-[72px] max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center px-5 md:h-[88px] md:px-10">
        {/* Gauche : menu mobile / navigation */}
        <div className="flex items-center gap-8">
          <button className="-ml-2 p-2 lg:hidden" aria-label="Ouvrir le menu" aria-expanded={open} onClick={() => setOpen(true)}>
            <MenuIcon className="h-6 w-6" />
          </button>
          <nav className="hidden items-center gap-8 lg:flex" aria-label="Navigation principale">
            {NAV.slice(0, 3).map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-current={isActive(n.href) ? 'page' : undefined}
                className="link-underline text-[0.7rem] uppercase tracking-[0.2em] text-espresso/85 hover:text-espresso"
              >
                {n.label}
              </Link>
            ))}
          </nav>
        </div>

        {/* Centre : logo */}
        <Link href="/" className="group flex flex-col items-center" aria-label="MAILLE D’OR, accueil">
          <Monogram id="hdr" className="h-9 w-9 md:hidden" />
          <Wordmark className="hidden h-[15px] w-auto md:block lg:h-[17px]" />
          <span className="mt-1.5 hidden text-[0.52rem] uppercase tracking-[0.5em] text-gold md:block">Maison de crochet</span>
        </Link>

        {/* Droite */}
        <div className="flex items-center justify-end gap-6">
          <nav className="hidden items-center gap-8 lg:flex" aria-label="Navigation secondaire">
            {NAV.slice(3).map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-current={isActive(n.href) ? 'page' : undefined}
                className="link-underline text-[0.7rem] uppercase tracking-[0.2em] text-espresso/85 hover:text-espresso"
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <button className="p-1" aria-label="Rechercher" aria-expanded={searchOpen} onClick={() => setSearchOpen((v) => !v)}>
            <SearchIcon className="h-[21px] w-[21px]" />
          </button>
          <button className="relative -mr-1 p-1" aria-label={`Panier, ${count} article${count > 1 ? 's' : ''}`} onClick={() => setDrawerOpen(true)}>
            <BagIcon className="h-[22px] w-[22px]" />
            <span
              className={cn(
                'absolute -right-1.5 -top-0.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-espresso px-1 text-[0.6rem] font-medium text-ivory transition-all duration-500',
                ready && count > 0 ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
              )}
            >
              {count}
            </span>
          </button>
        </div>
      </div>

      {/* Recherche */}
      <div className={cn('overflow-hidden border-t border-sand/50 transition-all duration-500', searchOpen ? 'max-h-32' : 'max-h-0 border-transparent')} inert={!searchOpen}>
        <form action="/boutique" role="search" className="mx-auto flex max-w-2xl items-center gap-4 px-5 py-5">
          <SearchIcon className="h-5 w-5 text-taupe" />
          <input
            ref={searchRef}
            name="q"
            type="search"
            aria-label="Rechercher une pièce"
            required
            maxLength={80}
            placeholder="Rechercher une pièce…"
            className="w-full bg-transparent font-serif text-2xl italic text-espresso placeholder:text-taupe/70 outline-none"
            tabIndex={searchOpen ? 0 : -1}
          />
          <button className="text-[0.65rem] uppercase tracking-[0.25em] text-brown" tabIndex={searchOpen ? 0 : -1}>
            Valider
          </button>
        </form>
      </div>

    </header>
      {/* Menu mobile plein écran, hors de l'en-tête : son flou d'arrière-plan piégerait le positionnement fixe */}
      <div
        className={cn('fixed inset-0 z-50 bg-ivory transition-opacity duration-500 lg:hidden', open ? 'opacity-100' : 'pointer-events-none opacity-0')}
        aria-hidden={!open}
        inert={!open}
      >
        <div className="flex h-[72px] items-center justify-between px-5">
          <button className="-ml-2 p-2" aria-label="Fermer le menu" onClick={() => setOpen(false)} tabIndex={open ? 0 : -1}>
            <CloseIcon className="h-6 w-6" />
          </button>
          <Monogram id="hdr-m" className="h-9 w-9" />
          <span className="w-10" />
        </div>
        <nav className="flex flex-col items-center gap-7 px-6 pt-14" aria-label="Menu mobile">
          {NAV.map((n, i) => (
            <Link
              key={n.href}
              href={n.href}
              tabIndex={open ? 0 : -1}
              className={cn('font-serif text-[2.1rem] leading-none text-espresso transition-all duration-700', open ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0')}
              style={{ transitionDelay: open ? `${120 + i * 70}ms` : '0ms' }}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="absolute inset-x-0 bottom-10 flex flex-col items-center gap-4">
          <span className="h-px w-10 bg-gold" />
          <a href={instagramUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-[0.68rem] uppercase tracking-[0.25em] text-brown" tabIndex={open ? 0 : -1}>
            <InstagramIcon className="h-4 w-4" /> Instagram
          </a>
        </div>
      </div>
    </>
  );
}
