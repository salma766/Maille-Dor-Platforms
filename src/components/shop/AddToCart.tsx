'use client';

import { useState } from 'react';
import { useCart } from './CartProvider';
import { QuantityStepper } from './QuantityStepper';
import { cn } from '@/lib/format';

type Props = {
  product: {
    id: string;
    slug: string;
    name: string;
    image: string | null;
    price: number;
    originalPrice: number;
    colors: { name: string; hex: string }[];
  };
  purchasable: boolean;
};

export function AddToCart({ product, purchasable }: Props) {
  const { add } = useCart();
  const [color, setColor] = useState<string | null>(product.colors[0]?.name ?? null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  return (
    <div className="mt-8">
      {product.colors.length > 0 && (
        <fieldset className="mb-8">
          <legend className="mb-4 text-[0.66rem] uppercase tracking-[0.22em] text-brown">
            Coloris : <span className="normal-case tracking-normal text-espresso">{color}</span>
          </legend>
          <div className="flex flex-wrap gap-3">
            {product.colors.map((c) => (
              <button
                key={c.name}
                type="button"
                onClick={() => setColor(c.name)}
                aria-pressed={color === c.name}
                aria-label={c.name}
                title={c.name}
                className={cn('rounded-full p-[3px] ring-1 transition-all', color === c.name ? 'ring-espresso' : 'ring-transparent hover:ring-sand')}
              >
                <span className="block h-7 w-7 rounded-full ring-1 ring-sand/80" style={{ background: c.hex }} />
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <div className="flex gap-3">
        <QuantityStepper value={qty} onChange={setQty} />
        <button
          type="button"
          disabled={!purchasable}
          onClick={() => {
            add({ productId: product.id, slug: product.slug, name: product.name, image: product.image, price: product.price, originalPrice: product.originalPrice, color }, qty);
            setAdded(true);
            setTimeout(() => setAdded(false), 2200);
          }}
          className="btn-primary flex-1"
        >
          {!purchasable ? 'Indisponible' : added ? 'Ajouté au panier' : 'Ajouter au panier'}
        </button>
      </div>
    </div>
  );
}
