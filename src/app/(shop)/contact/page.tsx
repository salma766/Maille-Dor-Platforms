import type { Metadata } from 'next';
import Image from 'next/image';
import { getStore } from '@/lib/db';
import { whatsappNumber } from '@/lib/format';
import { InstagramIcon, PhoneIcon } from '@/components/shop/Icons';

export const metadata: Metadata = { title: 'Contact' };

export default async function ContactPage() {
  const s = await getStore().getSettings();
  return (
    <div className="mx-auto grid max-w-[1440px] gap-12 px-5 pb-28 pt-12 md:grid-cols-2 md:gap-20 md:px-10 md:pt-20">
      <div className="relative order-2 aspect-[4/5] overflow-hidden md:order-1">
        <Image src="/images/atelier-lumiere.webp" alt="L’atelier MAILLE D’OR" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
      </div>
      <div className="order-1 flex flex-col justify-center md:order-2">
        <p className="eyebrow">Contact</p>
        <h1 className="mt-5 text-5xl leading-[1.05] md:text-6xl">Parlons de votre pièce</h1>
        <p className="mt-6 max-w-md font-serif text-xl italic leading-relaxed text-brown">
          Une question sur un modèle, une commande sur mesure, un cadeau à préparer ? Nous vous répondons avec plaisir.
        </p>
        <div className="mt-12 space-y-8">
          {s.contact_phone && (
            <ContactRow label="Téléphone et WhatsApp">
              <a href={`tel:${s.contact_phone.replace(/\s/g, '')}`} className="flex items-center gap-3 text-lg hover:text-brown">
                <PhoneIcon className="h-4 w-4" /> {s.contact_phone}
              </a>
              <a href={`https://wa.me/${whatsappNumber(s.contact_phone)}`} target="_blank" rel="noreferrer" className="mt-2 inline-block text-[0.65rem] uppercase tracking-[0.22em] text-brown underline underline-offset-4">
                Écrire sur WhatsApp
              </a>
            </ContactRow>
          )}
          {s.contact_email && (
            <ContactRow label="E-mail">
              <a href={`mailto:${s.contact_email}`} className="text-lg hover:text-brown">
                {s.contact_email}
              </a>
            </ContactRow>
          )}
          {s.contact_address && (
            <ContactRow label="Atelier">
              <p className="text-lg">{s.contact_address}</p>
              <p className="mt-1 text-sm text-taupe">Visites sur rendez-vous uniquement.</p>
            </ContactRow>
          )}
          {s.instagram_url && (
            <ContactRow label="Instagram">
              <a href={s.instagram_url} target="_blank" rel="noreferrer" className="flex items-center gap-3 text-lg hover:text-brown">
                <InstagramIcon className="h-4 w-4" /> {s.instagram_url.replace(/^https?:\/\/(www\.)?instagram\.com\//, '@').replace(/\/$/, '')}
              </a>
            </ContactRow>
          )}
        </div>
      </div>
    </div>
  );
}

function ContactRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-sand/70 pt-6">
      <p className="mb-3 text-[0.62rem] uppercase tracking-[0.25em] text-taupe">{label}</p>
      {children}
    </div>
  );
}
