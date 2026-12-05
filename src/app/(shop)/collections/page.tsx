import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { publicCatalog } from '@/lib/catalog';
import { Reveal } from '@/components/shop/Reveal';
import { ArrowIcon } from '@/components/shop/Icons';

export const metadata: Metadata = { title: 'Collections' };

export default async function CollectionsPage() {
  const { categories, products } = await publicCatalog();
  const cats = categories.filter((c) => c.visible);
  return (
    <div className="mx-auto max-w-[1440px] px-5 pb-28 md:px-10">
      <header className="flex flex-col items-center py-16 text-center md:py-24">
        <p className="eyebrow">Les collections</p>
        <h1 className="mt-5 text-5xl md:text-7xl">Chaque ligne, une intention</h1>
      </header>
      <div className="flex flex-col gap-20 md:gap-28">
        {cats.map((c, i) => {
          const count = products.filter((p) => p.category_id === c.id).length;
          return (
            <Reveal key={c.id} className={`grid items-center gap-8 md:grid-cols-12 md:gap-12 ${i % 2 ? 'md:[&>*:first-child]:order-2' : ''}`}>
              <Link href={`/boutique?categorie=${c.slug}`} className="group relative block overflow-hidden bg-champagne md:col-span-7">
                <div className="relative aspect-[16/11]">
                  {c.image && (
                    <Image src={c.image} alt={c.name} fill sizes="(min-width: 768px) 58vw, 100vw" className="object-cover transition-transform duration-[1.8s] group-hover:scale-[1.04]" />
                  )}
                </div>
              </Link>
              <div className="md:col-span-5 md:px-6">
                <p className="eyebrow">
                  {String(i + 1).padStart(2, '0')} · {count} pièce{count > 1 ? 's' : ''}
                </p>
                <h2 className="mt-4 text-4xl md:text-5xl">{c.name}</h2>
                <p className="mt-5 max-w-md font-serif text-xl italic leading-relaxed text-brown">{c.description}</p>
                <Link href={`/boutique?categorie=${c.slug}`} className="group mt-8 inline-flex items-center gap-4 text-[0.68rem] uppercase tracking-[0.26em]">
                  <span className="link-underline">Explorer la collection</span>
                  <ArrowIcon className="h-3 w-7 transition-transform duration-500 group-hover:translate-x-1.5" />
                </Link>
              </div>
            </Reveal>
          );
        })}
      </div>
    </div>
  );
}
