import { getStore } from '@/lib/db';
import { CartProvider } from '@/components/shop/CartProvider';
import { Header } from '@/components/shop/Header';
import { Footer } from '@/components/shop/Footer';
import { CartDrawer } from '@/components/shop/CartDrawer';

export const dynamic = 'force-dynamic';

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const settings = await getStore().getSettings();
  return (
    <CartProvider>
      {settings.announcement_enabled && settings.announcement_text && (
        <div className="relative z-50 overflow-hidden bg-espresso py-2.5 text-ivory/90">
          <p className="text-center text-[0.62rem] uppercase tracking-[0.32em] md:text-[0.66rem]">{settings.announcement_text}</p>
        </div>
      )}
      <Header instagramUrl={settings.instagram_url} />
      <main>{children}</main>
      <Footer settings={settings} />
      <CartDrawer />
    </CartProvider>
  );
}
