import type { Metadata } from 'next';
import Image from 'next/image';
import { requireAdmin } from '@/lib/auth';
import { getStore } from '@/lib/db';
import { Card, PageHeader, inputCls } from '@/components/admin/shared';
import { ActionForm, Checkbox, SubmitButton } from '@/components/admin/ui';
import { saveSettings } from '../../actions';
import { formatDate } from '@/lib/format';

export const metadata: Metadata = { title: 'Contenu du site' };

export default async function ContentPage() {
  await requireAdmin('admin');
  const store = getStore();
  const [s, categories, subscribers] = await Promise.all([store.getSettings(), store.listCategories(), store.listSubscribers()]);

  return (
    <>
      <PageHeader title="Contenu du site" subtitle="Modifiez les textes et images du site sans toucher au code." />
      <ActionForm action={saveSettings} className="grid gap-6 xl:grid-cols-2">
        <Card title="Bandeau d’annonce">
          <div className="space-y-4">
            <Checkbox name="announcement_enabled" defaultChecked={s.announcement_enabled} label="Afficher le bandeau en haut du site" />
            <Field name="announcement_text" label="Message" value={s.announcement_text} />
          </div>
        </Card>

        <Card title="Page d’accueil · Ouverture">
          <div className="space-y-4">
            <ImageField name="hero_image_file" label="Image principale (remplacer)" src={s.hero_image} />
            <Field name="hero_eyebrow" label="Surtitre" value={s.hero_eyebrow} />
            <Field name="hero_title" label="Titre" value={s.hero_title} />
            <Field name="hero_subtitle" label="Description" value={s.hero_subtitle} rows={3} />
            <Field name="hero_cta" label="Texte du bouton" value={s.hero_cta} />
          </div>
        </Card>

        <Card title="Collections mises en avant">
          <p className="mb-4 text-xs text-taupe">Choisissez jusqu’à 3 catégories affichées sur la page d’accueil.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {categories.map((c) => (
              <Checkbox key={c.id} name="featured_category_ids" defaultChecked={s.featured_category_ids.includes(c.id)} label={c.name} />
            ))}
          </div>
        </Card>

        <Card title="Histoire de la marque">
          <div className="space-y-4">
            <ImageField name="story_image_file" label="Image (remplacer)" src={s.story_image} />
            <Field name="story_title" label="Titre" value={s.story_title} />
            <Field name="story_text" label="Texte" value={s.story_text} rows={7} hint="Laissez une ligne vide entre deux paragraphes." />
            <p className="field-label pt-2">Images du carnet (accueil et histoire)</p>
            <div className="grid gap-3">
              {[0, 1, 2].map((i) => (
                <ImageField key={i} name={`editorial_${i}`} label={`Image ${i + 1}`} src={s.editorial_images[i] ?? ''} />
              ))}
            </div>
          </div>
        </Card>

        <Card title="Coordonnées et réseaux">
          <div className="space-y-4">
            <Field name="contact_phone" label="Téléphone" value={s.contact_phone} />
            <Field name="contact_email" label="E-mail" value={s.contact_email} />
            <Field name="contact_address" label="Adresse" value={s.contact_address} />
            <Field name="instagram_url" label="Lien Instagram" value={s.instagram_url} />
            <Field name="footer_text" label="Texte du pied de page" value={s.footer_text} rows={2} />
          </div>
        </Card>

        <Card title="Livraison et notifications">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field name="delivery_fee" label="Frais de livraison (TND)" value={s.delivery_fee} />
              <Field name="free_delivery_threshold" label="Offerte dès (TND)" value={s.free_delivery_threshold} hint="0 = jamais offerte" />
            </div>
            <Field name="delivery_info" label="Page Livraison et retours" value={s.delivery_info} rows={5} />
            <Field
              name="notification_email"
              label="E-mail de notification des commandes"
              value={s.notification_email}
              hint="Reçoit un e-mail à chaque commande (nécessite la clé RESEND_API_KEY, voir README)."
            />
          </div>
        </Card>

        <Card title="Pages légales" className="xl:col-span-2">
          <div className="grid gap-4 xl:grid-cols-2">
            <Field name="privacy_text" label="Politique de confidentialité" value={s.privacy_text} rows={8} />
            <Field name="terms_text" label="Conditions générales" value={s.terms_text} rows={8} />
          </div>
        </Card>

        <div className="sticky bottom-4 z-10 border border-sand/70 bg-ivory/95 p-4 backdrop-blur xl:col-span-2">
          <SubmitButton>Enregistrer le contenu</SubmitButton>
        </div>
      </ActionForm>

      <Card title={`Inscrites à la lettre (${subscribers.length})`} className="mt-10">
        {subscribers.length === 0 ? (
          <p className="text-sm text-taupe">Aucune inscription pour le moment.</p>
        ) : (
          <ul className="grid gap-2 text-sm md:grid-cols-2">
            {subscribers.map((x) => (
              <li key={x.email} className="flex justify-between gap-4 border-b border-sand/50 py-1.5">
                <span>{x.email}</span>
                <span className="text-xs text-taupe">{formatDate(x.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}

function Field({ name, label, value, rows, hint }: { name: string; label: string; value: string | number; rows?: number; hint?: string }) {
  return (
    <label className="block">
      <span className="field-label">{label}</span>
      {rows ? <textarea name={name} defaultValue={value} rows={rows} className={inputCls} /> : <input name={name} defaultValue={value} className={inputCls} />}
      {hint && <span className="mt-1 block text-xs text-taupe">{hint}</span>}
    </label>
  );
}

function ImageField({ name, label, src }: { name: string; label: string; src: string }) {
  return (
    <div className="flex items-center gap-4">
      <div className="relative h-20 w-16 shrink-0 overflow-hidden bg-champagne">{src && <Image src={src} alt="" fill sizes="64px" className="object-cover" />}</div>
      <label className="block">
        <span className="field-label">{label}</span>
        <input type="file" name={name} accept="image/jpeg,image/png,image/webp,image/avif" className="text-sm" />
      </label>
    </div>
  );
}
