import Image from 'next/image';
import Link from 'next/link';
import { getStore } from '@/lib/db';
import { publicCatalog } from '@/lib/catalog';
import { toCard } from '@/lib/cards';
import { ProductCard } from '@/components/shop/ProductCard';
import { Reveal } from '@/components/shop/Reveal';
import { ArrowIcon } from '@/components/shop/Icons';
import { NewsletterForm } from '@/components/shop/NewsletterForm';
import { Monogram } from '@/components/brand/Logo';

export default async function HomePage() {
  const [settings, { categories, products }] = await Promise.all([getStore().getSettings(), publicCatalog()]);
  const visibleCats = categories.filter((c) => c.visible);
  const featured = settings.featured_category_ids
    .map((id) => visibleCats.find((c) => c.id === id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));
  const collections = (featured.length ? featured : visibleCats).slice(0, 3);
  const best = [...products]
    .sort((a, b) => Number(b.is_bestseller) - Number(a.is_bestseller) || Number(b.is_new) - Number(a.is_new))
    .slice(0, 4)
    .map(toCard);
  const editorial = settings.editorial_images.filter(Boolean).slice(0, 3);

  return (
    <>
      {/* HERO */}
      <section className="relative">
        <div className="mx-auto grid max-w-[1440px] md:min-h-[calc(100svh-140px)] md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="relative order-2 flex flex-col justify-center px-6 py-14 md:order-1 md:px-10 md:py-20 lg:px-16 xl:px-24">
            <p className="eyebrow animate-fade-up">{settings.hero_eyebrow}</p>
            <h1 className="mt-6 animate-fade-up font-serif text-[2.9rem] leading-[1.02] text-espresso [animation-delay:120ms] sm:text-6xl lg:text-[4.6rem] xl:text-[5.2rem]">
              {settings.hero_title}
            </h1>
            <p className="mt-7 max-w-md animate-fade-up text-[0.98rem] leading-[1.8] text-brown [animation-delay:240ms]">{settings.hero_subtitle}</p>
            <div className="mt-10 animate-fade-up [animation-delay:360ms]">
              <Link href="/boutique" className="group inline-flex items-center gap-5 text-[0.7rem] uppercase tracking-[0.28em] text-espresso">
                <span className="link-underline">{settings.hero_cta}</span>
                <ArrowIcon className="h-3 w-8 transition-transform duration-500 group-hover:translate-x-1.5" />
              </Link>
            </div>
            <div className="mt-16 hidden items-center gap-4 text-[0.62rem] uppercase tracking-[0.3em] text-taupe md:flex">
              <span className="h-px w-10 bg-gold" /> Façonné à la main · Pièces en petites séries
            </div>
          </div>
          <div className="relative order-1 aspect-[4/5] overflow-hidden sm:aspect-[16/11] md:order-2 md:aspect-auto">
            <Image
              src={settings.hero_image}
              alt="Sac en crochet MAILLE D’OR"
              fill
              preload
              sizes="(min-width: 768px) 58vw, 100vw"
              className="animate-fade-in object-cover"
            />
          </div>
        </div>
      </section>

      {/* BANDEAU */}
      <div className="overflow-hidden border-y border-sand/60 bg-linen-texture py-5">
        <div className="flex w-max animate-marquee gap-16 whitespace-nowrap font-serif text-xl italic text-brown/80 md:text-2xl">
          {Array.from({ length: 2 }).flatMap((_, k) =>
            ['Façonné à la main', 'Petites séries', 'Fil choisi avec soin', 'Chaque pièce est unique', 'Vingt heures de patience'].map((w, i) => (
              <span key={`${k}-${i}`} className="flex items-center gap-16">
                {w} <span className="h-1 w-1 rounded-full bg-gold" />
              </span>
            ))
          )}
        </div>
      </div>

      {/* COLLECTIONS */}
      {collections.length > 0 && (
        <section className="mx-auto max-w-[1440px] px-5 py-24 md:px-10 md:py-32">
          <Reveal className="mb-14 flex flex-col items-center text-center md:mb-20">
            <p className="eyebrow">Les collections</p>
            <h2 className="mt-5 text-4xl md:text-6xl">
              Une maison, <em className="text-brown">plusieurs gestes</em>
            </h2>
          </Reveal>
          <div className="grid gap-5 md:grid-cols-2 md:gap-6">
            {collections.map((c, i) => (
              <Reveal key={c.id} delay={i * 120} className={i === 0 ? 'md:row-span-2' : ''}>
                <Link href={`/boutique?categorie=${c.slug}`} className="group relative block h-full overflow-hidden bg-champagne">
                  <div className={`relative ${i === 0 ? 'aspect-[4/5] md:h-full md:min-h-[760px] md:aspect-auto' : 'aspect-[16/11]'}`}>
                    {c.image && (
                      <Image
                        src={c.image}
                        alt={c.name}
                        fill
                        sizes="(min-width: 768px) 50vw, 100vw"
                        className="object-cover transition-transform duration-[1.8s] ease-[cubic-bezier(0.22,0.61,0.36,1)] group-hover:scale-[1.04]"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-espresso/55 via-espresso/5 to-transparent" />
                  </div>
                  <div className="absolute inset-x-0 bottom-0 p-7 text-ivory md:p-10">
                    <h3 className="text-3xl md:text-[2.6rem]">{c.name}</h3>
                    <p className="mt-2 max-w-sm text-sm leading-relaxed text-ivory/85">{c.description}</p>
                    <span className="mt-5 inline-flex items-center gap-4 text-[0.65rem] uppercase tracking-[0.28em]">
                      Explorer <ArrowIcon className="h-3 w-7 transition-transform duration-500 group-hover:translate-x-1.5" />
                    </span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* BEST-SELLERS */}
      {best.length > 0 && (
        <section className="bg-champagne/45 py-24 md:py-32">
          <div className="mx-auto max-w-[1440px] px-5 md:px-10">
            <Reveal className="mb-12 flex flex-col items-start justify-between gap-6 md:mb-16 md:flex-row md:items-end">
              <div>
                <p className="eyebrow">Les plus désirées</p>
                <h2 className="mt-5 text-4xl md:text-6xl">Nos pièces signatures</h2>
              </div>
              <Link href="/boutique" className="link-underline text-[0.68rem] uppercase tracking-[0.25em]">
                Toute la boutique
              </Link>
            </Reveal>
            <div className="grid grid-cols-2 gap-x-4 gap-y-12 md:gap-x-6 lg:grid-cols-4">
              {best.map((p, i) => (
                <Reveal key={p.id} delay={i * 90}>
                  <ProductCard p={p} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* SAVOIR-FAIRE */}
      <section className="mx-auto grid max-w-[1440px] items-center gap-12 px-5 py-24 md:grid-cols-2 md:gap-20 md:px-10 md:py-36">
        <Reveal className="relative">
          <div className="relative aspect-[4/5] overflow-hidden">
            <Image src={settings.story_image} alt="Détail d’une maille faite main" fill sizes="(min-width: 768px) 45vw, 100vw" className="object-cover" />
          </div>
          <div className="absolute -bottom-8 -right-4 hidden h-36 w-36 items-center justify-center bg-ivory md:flex lg:-right-10">
            <Monogram id="story" className="h-20 w-20 text-espresso" />
          </div>
        </Reveal>
        <Reveal delay={150} className="md:pl-6">
          <p className="eyebrow">Le savoir-faire</p>
          <h2 className="mt-6 text-[2.6rem] leading-[1.05] md:text-[3.6rem]">{settings.story_title}</h2>
          <div className="prose-luxe mt-8 max-w-lg text-[0.98rem]">
            {settings.story_text.split(/\n{2,}/).map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </div>
          <Link href="/notre-histoire" className="btn-outline mt-6">
            Notre histoire
          </Link>
        </Reveal>
      </section>

      {/* ÉDITORIAL */}
      {editorial.length > 0 && (
        <section className="bg-linen-texture py-24 md:py-32">
          <div className="mx-auto max-w-[1440px] px-5 md:px-10">
            <Reveal className="mb-14 text-center md:mb-20">
              <p className="eyebrow">Carnet</p>
              <h2 className="mt-5 font-serif text-4xl italic text-brown md:text-6xl">Lumière, matière, geste</h2>
            </Reveal>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6">
              {editorial.map((src, i) => (
                <Reveal key={src + i} delay={i * 140} className={i === 1 ? 'md:mt-24' : i === 2 ? 'col-span-2 md:col-span-1 md:mt-10' : ''}>
                  <figure>
                    <div className={`relative overflow-hidden ${i === 2 ? 'aspect-[16/10] md:aspect-[3/4]' : 'aspect-[3/4]'}`}>
                      <Image src={src} alt="" fill sizes="(min-width: 768px) 33vw, 50vw" className="object-cover" />
                    </div>
                    <figcaption className="mt-4 font-serif text-lg italic text-brown">{['La lumière', 'La matière', 'Le geste'][i]}</figcaption>
                  </figure>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* NEWSLETTER */}
      <section className="mx-auto flex max-w-3xl flex-col items-center px-6 py-24 text-center md:py-32">
        <Reveal className="flex flex-col items-center">
          <Monogram id="nl" className="h-14 w-14 text-espresso" />
          <h2 className="mt-8 text-4xl md:text-5xl">La lettre de la maison</h2>
          <p className="mt-5 max-w-md text-[0.95rem] leading-relaxed text-brown">
            Nouvelles pièces, éditions limitées et coulisses de l’atelier. Une lettre rare, jamais envahissante.
          </p>
          <div className="mt-10 flex w-full justify-center">
            <NewsletterForm />
          </div>
        </Reveal>
      </section>
    </>
  );
}
