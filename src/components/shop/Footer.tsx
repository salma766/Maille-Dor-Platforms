import Link from 'next/link';
import type { Settings } from '@/lib/types';
import { LogoStacked } from '../brand/Logo';
import { InstagramIcon } from './Icons';

export function Footer({ settings }: { settings: Settings }) {
  const year = new Date().getFullYear();
  return (
    <footer className="bg-espresso text-ivory/80">
      <div className="mx-auto max-w-[1440px] px-6 pb-10 pt-20 md:px-10 md:pt-24">
        <div className="grid gap-14 md:grid-cols-[1.2fr_1fr_1fr_1fr] md:gap-10">
          <div className="flex flex-col items-center text-center md:items-start md:text-left">
            <LogoStacked dark id="ftr" className="md:items-start [&>span]:md:self-start" />
            <p className="mt-8 max-w-xs text-sm leading-relaxed text-ivory/60">{settings.footer_text}</p>
          </div>

          <FooterCol title="Maison">
            <FooterLink href="/boutique">Boutique</FooterLink>
            <FooterLink href="/collections">Collections</FooterLink>
            <FooterLink href="/notre-histoire">Notre histoire</FooterLink>
            <FooterLink href="/contact">Contact</FooterLink>
          </FooterCol>

          <FooterCol title="Service client">
            <FooterLink href="/livraison">Livraison et retours</FooterLink>
            <FooterLink href="/confidentialite">Politique de confidentialité</FooterLink>
            <FooterLink href="/conditions">Conditions générales</FooterLink>
            <FooterLink href="/panier">Mon panier</FooterLink>
          </FooterCol>

          <FooterCol title="Nous écrire">
            {settings.contact_phone && (
              <a href={`tel:${settings.contact_phone.replace(/\s/g, '')}`} className="hover:text-ivory">
                {settings.contact_phone}
              </a>
            )}
            {settings.contact_email && (
              <a href={`mailto:${settings.contact_email}`} className="hover:text-ivory">
                {settings.contact_email}
              </a>
            )}
            {settings.contact_address && <span className="text-ivory/60">{settings.contact_address}</span>}
            {settings.instagram_url && (
              <a href={settings.instagram_url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-2 hover:text-ivory">
                <InstagramIcon className="h-4 w-4" /> Instagram
              </a>
            )}
          </FooterCol>
        </div>

        <div className="mt-20 flex flex-col items-center justify-between gap-4 border-t border-ivory/10 pt-8 text-[0.68rem] uppercase tracking-[0.2em] text-ivory/45 md:flex-row">
          <span>© {year} MAILLE D’OR · Tous droits réservés</span>
          <span>Fait main, maille après maille</span>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 text-sm md:items-start">
      <p className="mb-3 text-[0.65rem] uppercase tracking-[0.3em] text-gold-light">{title}</p>
      {children}
    </div>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="transition-colors hover:text-ivory">
      {children}
    </Link>
  );
}
