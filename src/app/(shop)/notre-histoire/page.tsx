import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { getStore } from '@/lib/db';
import { Reveal } from '@/components/shop/Reveal';
import { Monogram } from '@/components/brand/Logo';

export const metadata: Metadata = { title: 'Notre histoire' };

const STEPS = [
  { n: '01', t: 'Le fil', d: 'Rubans de coton recyclé, fils métallisés au fini mat : chaque matière est choisie pour sa tenue, sa douceur et sa façon d’accrocher la lumière.' },
  { n: '02', t: 'La maille', d: 'Point après point, la forme se construit à la main. Un sac demande entre huit et vingt heures de travail selon sa taille et son relief.' },
  { n: '03', t: 'La finition', d: 'Armatures gainées, cordons tressés, doublures cousues : les détails qui font durer une pièce sont réalisés avec la même patience.' },
];

export default async function StoryPage() {
  const s = await getStore().getSettings();
  return (
    <>
      <header className="mx-auto flex max-w-4xl flex-col items-center px-6 py-20 text-center md:py-28">
        <Monogram id="story-h" className="h-16 w-16 text-espresso" />
        <p className="eyebrow mt-8">Notre histoire</p>
        <h1 className="mt-6 text-5xl leading-[1.05] md:text-7xl">{s.story_title}</h1>
      </header>

      <section className="mx-auto grid max-w-[1440px] items-center gap-12 px-5 pb-24 md:grid-cols-2 md:gap-20 md:px-10 md:pb-32">
        <Reveal className="relative aspect-[4/5] overflow-hidden">
          <Image src={s.story_image} alt="Mailles faites main" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" preload />
        </Reveal>
        <Reveal delay={120} className="prose-luxe max-w-lg text-[1.02rem]">
          {s.story_text.split(/\n{2,}/).map((p, i) => (
            <p key={i} className={i === 0 ? 'font-serif !text-[1.6rem] !leading-snug !text-espresso' : ''}>
              {p}
            </p>
          ))}
        </Reveal>
      </section>

      <section className="bg-linen-texture py-24 md:py-32">
        <div className="mx-auto max-w-[1280px] px-5 md:px-10">
          <Reveal className="mb-16 text-center">
            <p className="eyebrow">Le geste</p>
            <h2 className="mt-5 font-serif text-4xl italic text-brown md:text-5xl">Trois temps, une seule exigence</h2>
          </Reveal>
          <div className="grid gap-14 md:grid-cols-3 md:gap-10">
            {STEPS.map((st, i) => (
              <Reveal key={st.n} delay={i * 120} className="text-center md:text-left">
                <p className="font-serif text-5xl text-gold">{st.n}</p>
                <h3 className="mt-4 text-3xl">{st.t}</h3>
                <p className="mt-4 leading-relaxed text-brown">{st.d}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-5 py-24 md:px-10 md:py-32">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6">
          {s.editorial_images.slice(0, 3).map((src, i) => (
            <Reveal key={src + i} delay={i * 120} className={i === 2 ? 'col-span-2 md:col-span-1' : ''}>
              <div className={`relative overflow-hidden ${i === 2 ? 'aspect-[16/10] md:aspect-[3/4]' : 'aspect-[3/4]'}`}>
                <Image src={src} alt="" fill sizes="(min-width: 768px) 33vw, 50vw" className="object-cover" />
              </div>
            </Reveal>
          ))}
        </div>
        <div className="mt-20 text-center">
          <Link href="/boutique" className="btn-primary">
            Découvrir les pièces
          </Link>
        </div>
      </section>
    </>
  );
}
