import type { Metadata } from 'next';
import Image from 'next/image';
import { requireAdmin } from '@/lib/auth';
import { getStore } from '@/lib/db';
import type { Category } from '@/lib/types';
import { Card, PageHeader, inputCls } from '@/components/admin/shared';
import { ActionButton, ActionForm, Checkbox, SubmitButton, Toggle } from '@/components/admin/ui';
import { deleteCategory, moveCategory, saveCategory, toggleCategory } from '../../actions';

export const metadata: Metadata = { title: 'Catégories' };

export default async function CategoriesPage() {
  await requireAdmin();
  const store = getStore();
  const [categories, products] = await Promise.all([store.listCategories(), store.listProducts()]);

  return (
    <>
      <PageHeader title="Catégories" subtitle="L’ordre ci-dessous est celui de la boutique et des collections." />
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-4">
          {categories.map((c, i) => (
            <Card key={c.id} className="p-0!">
              <div className="flex flex-wrap items-center gap-4 p-4 md:p-5">
                <div className="flex flex-col">
                  <ActionButton action={moveCategory.bind(null, c.id, -1)} className="px-2 text-brown disabled:opacity-20" title="Monter">
                    ↑
                  </ActionButton>
                  <ActionButton action={moveCategory.bind(null, c.id, 1)} className="px-2 text-brown" title="Descendre">
                    ↓
                  </ActionButton>
                </div>
                <div className="relative h-16 w-20 shrink-0 overflow-hidden bg-champagne">{c.image && <Image src={c.image} alt="" fill sizes="80px" className="object-cover" />}</div>
                <div className="min-w-0 flex-1">
                  <p className="font-serif text-xl">
                    <span className="mr-2 text-sm text-taupe">{i + 1}.</span>
                    {c.name}
                  </p>
                  <p className="text-xs text-taupe">
                    {products.filter((p) => p.category_id === c.id).length} produit(s) · /boutique?categorie={c.slug}
                  </p>
                </div>
                <div className="flex items-center gap-5 text-xs text-brown">
                  <span className="flex items-center gap-2">
                    Active <Toggle on={c.active} action={toggleCategory.bind(null, c.id, 'active')} label="Active" />
                  </span>
                  <span className="flex items-center gap-2">
                    Affichée <Toggle on={c.visible} action={toggleCategory.bind(null, c.id, 'visible')} label="Affichée dans les menus" />
                  </span>
                </div>
              </div>
              <details className="group border-t border-sand/60">
                <summary className="cursor-pointer list-none px-5 py-3 text-xs uppercase tracking-[0.16em] text-brown hover:text-espresso [&::-webkit-details-marker]:hidden">
                  Modifier
                </summary>
                <div className="px-5 pb-5">
                  <CategoryForm category={c} />
                  <div className="mt-4 border-t border-sand/60 pt-4">
                    <ActionButton action={deleteCategory.bind(null, c.id)} confirm="Cliquer à nouveau pour supprimer" className="text-xs text-red-900 hover:underline">
                      Supprimer la catégorie (les produits sont conservés, sans catégorie)
                    </ActionButton>
                  </div>
                </div>
              </details>
            </Card>
          ))}
        </div>
        <div className="space-y-6">
          <Card title="Nouvelle catégorie">
            <CategoryForm />
          </Card>
          <Card>
            <p className="text-sm leading-relaxed text-brown">
              <strong className="font-medium text-espresso">Active</strong> : décochée, la catégorie et tous ses produits disparaissent du site.
              <br />
              <strong className="font-medium text-espresso">Affichée</strong> : décochée, la catégorie n’apparaît plus dans les menus et collections, mais ses produits restent en boutique.
            </p>
          </Card>
        </div>
      </div>
    </>
  );
}

function CategoryForm({ category }: { category?: Category }) {
  return (
    <ActionForm action={saveCategory} className="grid gap-4" resetOnSuccess={!category}>
      {category && <input type="hidden" name="id" value={category.id} />}
      <label className="block">
        <span className="field-label">Nom *</span>
        <input name="name" required defaultValue={category?.name} className={inputCls} />
      </label>
      <label className="block">
        <span className="field-label">Adresse (slug, facultatif)</span>
        <input name="slug" defaultValue={category?.slug} className={inputCls} placeholder="généré à partir du nom" />
      </label>
      <label className="block">
        <span className="field-label">Description</span>
        <textarea name="description" rows={2} defaultValue={category?.description} className={inputCls} />
      </label>
      <label className="block">
        <span className="field-label">Image {category?.image ? '(remplacer)' : ''}</span>
        <input type="file" name="image" accept="image/jpeg,image/png,image/webp,image/avif" className="text-sm" />
      </label>
      <div className="flex gap-6">
        <Checkbox name="active" defaultChecked={category?.active ?? true} label="Active" />
        <Checkbox name="visible" defaultChecked={category?.visible ?? true} label="Affichée" />
      </div>
      <SubmitButton className="justify-self-start">{category ? 'Enregistrer' : 'Créer la catégorie'}</SubmitButton>
    </ActionForm>
  );
}
