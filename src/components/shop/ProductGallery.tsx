'use client';

import Image from 'next/image';
import { useRef, useState } from 'react';
import type { ProductImage } from '@/lib/types';
import { cn } from '@/lib/format';

/** Galerie : grandes images empilées sur ordinateur, carrousel glissant sur mobile. */
export function ProductGallery({ images, name }: { images: ProductImage[]; name: string }) {
  const [index, setIndex] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  if (!images.length) return <div className="aspect-[4/5] bg-champagne" />;

  const goTo = (i: number) => {
    setIndex(i);
    track.current?.scrollTo({ left: i * track.current.clientWidth, behavior: 'smooth' });
  };

  return (
    <div>
      {/* Mobile */}
      <div className="relative -mx-5 md:hidden">
        <div
          ref={track}
          className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]"
          onScroll={(e) => {
            const el = e.currentTarget;
            setIndex(Math.round(el.scrollLeft / el.clientWidth));
          }}
        >
          {images.map((im, i) => (
            <div key={im.id} className="relative aspect-[4/5] w-full shrink-0 snap-center bg-champagne">
              <Image src={im.url} alt={im.alt || name} fill preload={i === 0} sizes="100vw" className="object-cover" />
            </div>
          ))}
        </div>
        {images.length > 1 && (
          <div className="absolute inset-x-0 bottom-1 flex justify-center">
            {images.map((im, i) => (
              <button
                key={im.id}
                onClick={() => goTo(i)}
                aria-label={`Image ${i + 1}`}
                aria-current={i === index}
                className="flex h-10 items-center px-1.5"
              >
                <span className={cn('block h-[3px] transition-all duration-500', i === index ? 'w-8 bg-espresso' : 'w-4 bg-espresso/30')} />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Ordinateur */}
      <div className="hidden gap-4 md:grid md:grid-cols-[72px_1fr] lg:grid-cols-[84px_1fr]">
        <div className="sticky top-[120px] flex flex-col gap-3 self-start">
          {images.map((im, i) => (
            <button
              key={im.id}
              onClick={() => {
                setIndex(i);
                document.getElementById(`img-${im.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }}
              className={cn('relative aspect-[4/5] overflow-hidden bg-champagne transition-opacity duration-300', i === index ? 'opacity-100 ring-1 ring-espresso/50' : 'opacity-55 hover:opacity-100')}
              aria-label={`Afficher l’image ${i + 1}`}
            >
              <Image src={im.url} alt="" fill sizes="84px" className="object-cover" />
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-4">
          {images.map((im, i) => (
            <div key={im.id} id={`img-${im.id}`} className="group relative aspect-[4/5] overflow-hidden bg-champagne">
              <Image
                src={im.url}
                alt={im.alt || name}
                fill
                preload={i === 0}
                sizes="(min-width: 1440px) 760px, 55vw"
                className="object-cover transition-transform duration-[1.6s] group-hover:scale-[1.03]"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
