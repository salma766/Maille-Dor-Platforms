import type { Category, Coupon, Order, Product, Settings } from '../types';

/** Contenu de démonstration : la boutique est complète dès le premier lancement. */

export const DEFAULT_SETTINGS: Settings = {
  announcement_enabled: true,
  announcement_text: 'Fait main avec amour  ·  Découvrez notre nouvelle collection',
  hero_image: '/images/nuage-ivoire.webp',
  hero_eyebrow: 'Collection Hiver 2026',
  hero_title: 'L’art de l’élégance faite main',
  hero_subtitle:
    'Des sacs façonnés maille après maille dans notre atelier, pour celles qui préfèrent la rareté à l’évidence.',
  hero_cta: 'Découvrir la collection',
  featured_category_ids: [],
  story_title: 'Fait lentement. Fait magnifiquement.',
  story_text:
    'Chaque pièce MAILLE D’OR naît entre les mains d’une artisane. Il faut parfois plus de vingt heures pour qu’un sac prenne forme : choisir le fil, monter les premières mailles, sculpter le volume, nouer les finitions.\n\nCette lenteur est notre luxe. Elle donne à chaque sac une tension, un relief, une âme qu’aucune machine ne reproduit. Aucun modèle n’est tout à fait identique à un autre : c’est la signature du fait main.',
  story_image: '/images/texture-ivoire.webp',
  editorial_images: ['/images/atelier-lumiere.webp', '/images/texture-soleil.webp', '/images/noeud-ivoire.webp'],
  contact_email: 'contact@mailledor.tn',
  contact_phone: '+216 20 000 000',
  contact_address: 'Atelier MAILLE D’OR, Tunis',
  instagram_url: 'https://instagram.com/mailledor',
  footer_text: 'Maison de crochet. Pièces façonnées à la main, en petites séries.',
  delivery_fee: 8,
  free_delivery_threshold: 300,
  delivery_info:
    'Livraison partout en Tunisie sous 2 à 5 jours ouvrés après confirmation de votre commande par téléphone. Paiement à la livraison. Les pièces réalisées sur commande sont expédiées sous 10 à 15 jours.',
  privacy_text:
    'Les informations transmises lors de votre commande (nom, téléphone, adresse) sont utilisées uniquement pour traiter et livrer votre commande. Elles ne sont jamais revendues ni partagées avec des tiers, à l’exception du transporteur. Vous pouvez demander leur suppression à tout moment en nous écrivant.',
  terms_text:
    'Les commandes passées sur le site sont confirmées par téléphone par notre équipe avant préparation. Les prix sont indiqués en dinars tunisiens (TND), toutes taxes comprises. Le paiement s’effectue à la livraison. Chaque pièce étant faite à la main, de légères variations de teinte ou de dimension peuvent exister et font partie de son caractère. Les échanges sont acceptés sous 7 jours pour toute pièce non portée, dans son emballage d’origine.',
  notification_email: '',
};

const day = 86400000;
const iso = (offsetDays: number) => new Date(Date.now() + offsetDays * day).toISOString();
const id = () => crypto.randomUUID();

export function buildSeed() {
  const now = new Date().toISOString();
  const cat = (slug: string, name: string, description: string, image: string, position: number): Category => ({
    id: id(),
    slug,
    name,
    description,
    image,
    position,
    active: true,
    visible: true,
    created_at: now,
  });

  const soir = cat('pochettes-du-soir', 'Pochettes du soir', 'Lumière douce, fils métallisés mats, silhouettes sculptées.', '/images/duo-pochettes.webp', 1);
  const epaule = cat('sacs-epaule', 'Sacs d’épaule', 'Volumes souples et drapés, à porter du matin au soir.', '/images/nuage-ivoire.webp', 2);
  const mini = cat('mini-sacs', 'Mini sacs', 'L’essentiel, en version précieuse.', '/images/noeud-ivoire.webp', 3);
  const cabas = cat('cabas', 'Cabas', 'Grands formats tissés pour les journées pleines.', '/images/texture-ivoire.webp', 4);
  const ete = cat('collection-ete', 'Collection Été', 'Teintes de sable et de lumière méditerranéenne.', '/images/nuage-sable.webp', 5);
  const categories = [soir, epaule, mini, cabas, ete];

  const img = (url: string, alt: string, position: number) => ({ id: id(), url, alt, position });
  const p = (
    o: Partial<Product> & Pick<Product, 'slug' | 'name' | 'price' | 'category_id' | 'images'>,
    createdOffset: number
  ): Product => ({
    id: id(),
    short_description: '',
    description: '',
    stock_status: 'in_stock',
    visible: true,
    label: null,
    is_new: false,
    is_bestseller: false,
    materials: '',
    dimensions: '',
    colors: [],
    promotions: [],
    created_at: iso(createdOffset),
    updated_at: now,
    ...o,
  });

  const products: Product[] = [
    p(
      {
        slug: 'pochette-soleil',
        name: 'Pochette Soleil',
        short_description: 'Pochette sculptée en fil doré mat, fermoir rigide gainé.',
        description:
          'Inspirée de la lumière de fin d’après-midi, la Pochette Soleil est crochetée en fil métallisé au fini mat, monté en mailles serrées pour un volume structuré. Son armature rigide, entièrement gainée à la main, s’ouvre d’un geste et se tient comme un bijou.\n\nUne pièce du soir qui se porte aussi en plein jour, avec une chemise blanche et un jean brut.',
        category_id: soir.id,
        price: 189,
        is_bestseller: true,
        label: 'bestseller',
        materials: 'Fil polyester métallisé mat, armature métal gainée, doublure coton',
        dimensions: '30 × 17 × 9 cm',
        colors: [
          { name: 'Or soleil', hex: '#C9A24A' },
          { name: 'Champagne', hex: '#D9C9A0' },
        ],
        images: [
          img('/images/pochette-soleil.webp', 'Pochette Soleil dorée posée sur une étagère en bois', 0),
          img('/images/texture-soleil.webp', 'Détail des mailles dorées', 1),
          img('/images/soleil-large.webp', 'Pochette Soleil de face', 2),
        ],
      },
      -40
    ),
    p(
      {
        slug: 'pochette-champagne',
        name: 'Pochette Champagne',
        short_description: 'La même silhouette, dans un champagne pâle et lumineux.',
        description:
          'Sœur de la Pochette Soleil, la Pochette Champagne joue la carte de la discrétion : un fil clair, presque nacré, qui accroche la lumière sans jamais briller. Fermoir souple gainé de fil, intérieur doublé.\n\nParfaite pour les mariages, les dîners d’été et les soirées où l’on veut être remarquée avec retenue.',
        category_id: soir.id,
        price: 189,
        label: 'sale',
        materials: 'Fil polyester métallisé mat, armature métal gainée, doublure coton',
        dimensions: '32 × 18 × 9 cm',
        colors: [{ name: 'Champagne', hex: '#D9C9A0' }],
        images: [
          img('/images/pochette-champagne.webp', 'Pochette Champagne', 0),
          img('/images/champagne-large.webp', 'Pochette Champagne vue de trois quarts', 1),
          img('/images/duo-pochettes.webp', 'Pochettes Champagne et Soleil', 2),
        ],
      },
      -30
    ),
    p(
      {
        slug: 'sac-nuage-ivoire',
        name: 'Sac Nuage Ivoire',
        short_description: 'Volume drapé, maille en relief, cordon coulissant.',
        description:
          'Le Sac Nuage est notre pièce signature : un volume généreux, froncé par un cordon tressé main, et une maille en relief qui dessine un véritable tissage. Souple, léger, il épouse la silhouette et se porte à l’épaule ou en main.\n\nChaque Nuage demande près de vingt heures de travail.',
        category_id: epaule.id,
        price: 165,
        is_new: true,
        label: 'new',
        materials: 'Fil ruban de coton recyclé, cordon tressé main',
        dimensions: '38 × 26 × 12 cm, anse 55 cm',
        colors: [
          { name: 'Ivoire', hex: '#F3EEE3' },
          { name: 'Crème', hex: '#E6D7BD' },
        ],
        images: [
          img('/images/nuage-ivoire.webp', 'Sac Nuage Ivoire posé sur un miroir', 0),
          img('/images/nuage-profil.webp', 'Sac Nuage Ivoire de profil', 1),
          img('/images/texture-ivoire.webp', 'Gros plan sur la maille en relief', 2),
          img('/images/noeud-ivoire.webp', 'Détail du cordon froncé', 3),
        ],
      },
      -3
    ),
    p(
      {
        slug: 'sac-nuage-creme',
        name: 'Sac Nuage Crème',
        short_description: 'Le Nuage dans une teinte crème chaude.',
        description:
          'Toute la douceur du Sac Nuage, dans un fil crème qui rappelle le sable au petit matin. Une teinte facile, lumineuse, qui accompagne le lin comme la maille.',
        category_id: ete.id,
        price: 165,
        is_new: true,
        materials: 'Fil ruban de coton recyclé, cordon tressé main',
        dimensions: '38 × 26 × 12 cm, anse 55 cm',
        colors: [{ name: 'Crème', hex: '#E6D7BD' }],
        images: [
          img('/images/nuage-sable.webp', 'Sac Nuage Crème', 0),
          img('/images/texture-ivoire.webp', 'Détail de la maille', 1),
        ],
      },
      -5
    ),
    p(
      {
        slug: 'mini-nuage',
        name: 'Mini Nuage',
        short_description: 'Le Nuage en format bijou, pour l’essentiel.',
        description:
          'Une version miniature de notre sac signature : le même froncé, la même maille en relief, dans un format qui accueille téléphone, rouge à lèvres et clés. À porter au poignet ou en bandoulière avec sa fine chaînette de fil.',
        category_id: mini.id,
        price: 120,
        label: 'sale',
        is_bestseller: true,
        materials: 'Fil ruban de coton recyclé',
        dimensions: '22 × 16 × 8 cm',
        colors: [{ name: 'Ivoire', hex: '#F3EEE3' }],
        images: [
          img('/images/noeud-ivoire.webp', 'Mini Nuage', 0),
          img('/images/nuage-ivoire.webp', 'Mini Nuage porté', 1),
        ],
      },
      -20
    ),
    p(
      {
        slug: 'duo-lumiere',
        name: 'Coffret Duo Lumière',
        short_description: 'Les pochettes Soleil et Champagne réunies, en édition limitée.',
        description:
          'Une édition limitée à quelques coffrets par saison : la Pochette Soleil et la Pochette Champagne, présentées ensemble dans leur écrin de lin. Un cadeau rare, pour soi ou pour une personne chère.',
        category_id: soir.id,
        price: 340,
        label: 'limited',
        stock_status: 'made_to_order',
        materials: 'Fil polyester métallisé mat, armatures gainées, écrin en lin',
        dimensions: '2 pochettes, 30 × 17 cm et 32 × 18 cm',
        colors: [{ name: 'Or et champagne', hex: '#CDB27A' }],
        images: [
          img('/images/duo-pochettes.webp', 'Coffret Duo Lumière', 0),
          img('/images/atelier-lumiere.webp', 'Les pochettes dans la lumière de l’atelier', 1),
        ],
      },
      -12
    ),
    p(
      {
        slug: 'cabas-riviera',
        name: 'Cabas Riviera',
        short_description: 'Grand cabas en maille ivoire, réalisé sur commande.',
        description:
          'Pensé pour les journées au bord de l’eau comme pour la ville, le Cabas Riviera associe une maille dense et une large ouverture. Réalisé à la demande dans notre atelier, il vous est livré sous deux semaines.',
        category_id: cabas.id,
        price: 230,
        stock_status: 'made_to_order',
        materials: 'Fil ruban de coton recyclé, anses tressées',
        dimensions: '44 × 32 × 14 cm',
        colors: [
          { name: 'Ivoire', hex: '#F3EEE3' },
          { name: 'Sable', hex: '#D8C8B7' },
        ],
        images: [
          img('/images/texture-ivoire.webp', 'Maille du Cabas Riviera', 0),
          img('/images/nuage-profil.webp', 'Cabas Riviera', 1),
        ],
      },
      -8
    ),
    p(
      {
        slug: 'pochette-aurore',
        name: 'Pochette Aurore (brouillon)',
        short_description: 'Pièce en préparation, masquée du site public.',
        description: 'Exemple de produit masqué : il n’apparaît ni dans la boutique, ni dans la recherche, ni dans les catégories.',
        category_id: soir.id,
        price: 210,
        visible: false,
        images: [img('/images/soleil-large.webp', 'Pochette Aurore', 0)],
      },
      -1
    ),
  ];

  // Promotions : -16 % sur la Champagne, l'exemple du cahier des charges sur le Mini Nuage (120 → 95 = -21 %)
  const champagne = products[1];
  const miniNuage = products[4];
  champagne.promotions.push({ id: id(), product_id: champagne.id, promo_price: 159, starts_at: iso(-2), ends_at: iso(20), active: true, created_at: now });
  miniNuage.promotions.push({ id: id(), product_id: miniNuage.id, promo_price: 95, starts_at: null, ends_at: iso(30), active: true, created_at: now });
  // Promotion programmée (pour la démonstration du back-office)
  products[0].promotions.push({ id: id(), product_id: products[0].id, promo_price: 169, starts_at: iso(10), ends_at: iso(17), active: true, created_at: now });

  const coupons: Coupon[] = [
    { id: id(), code: 'BIENVENUE10', type: 'percent', value: 10, starts_at: null, ends_at: iso(180), max_uses: 500, used_count: 2, min_order: 100, active: true, created_at: now },
    { id: id(), code: 'MAILLE20', type: 'fixed', value: 20, starts_at: null, ends_at: null, max_uses: 50, used_count: 0, min_order: 150, active: true, created_at: now },
    { id: id(), code: 'ETE2026', type: 'percent', value: 15, starts_at: iso(-160), ends_at: iso(-70), max_uses: null, used_count: 14, min_order: null, active: true, created_at: now },
  ];

  const item = (pr: Product, qty: number, unit: number) => ({
    id: id(),
    product_id: pr.id,
    product_name: pr.name,
    product_slug: pr.slug,
    image: pr.images[0]?.url ?? null,
    color: pr.colors[0]?.name ?? null,
    unit_price: unit,
    original_price: pr.price,
    quantity: qty,
    line_total: unit * qty,
  });

  const orders: Order[] = [
    {
      id: id(), reference: 'MO-7K2QXA', customer_id: null, first_name: 'Amira', last_name: 'Ben Salah', phone: '22 456 789', phone2: null,
      address: '12 rue de Marseille, Tunis', customer_note: null, items: [item(products[2], 1, 165)], subtotal: 165, coupon_code: 'BIENVENUE10',
      discount: 16.5, delivery_fee: 8, total: 156.5, status: 'new', admin_notes: '', created_at: iso(-0.1), updated_at: now,
    },
    {
      id: id(), reference: 'MO-4HD9WE', customer_id: null, first_name: 'Yasmine', last_name: 'Trabelsi', phone: '98 112 233', phone2: '71 000 111',
      address: 'Les Berges du Lac, Tunis', customer_note: 'Appeler après 17h', items: [item(products[0], 1, 189), item(products[4], 1, 95)], subtotal: 284,
      coupon_code: null, discount: 0, delivery_fee: 8, total: 292, status: 'confirmed', admin_notes: 'Confirmé par téléphone.', created_at: iso(-2), updated_at: now,
    },
    {
      id: id(), reference: 'MO-9PL3TR', customer_id: null, first_name: 'Salma', last_name: 'Haddad', phone: '55 789 001', phone2: null,
      address: 'Sousse', customer_note: null, items: [item(products[5], 1, 340)], subtotal: 340, coupon_code: 'BIENVENUE10',
      discount: 34, delivery_fee: 0, total: 306, status: 'delivered', admin_notes: '', created_at: iso(-9), updated_at: now,
    },
  ];

  const settings: Settings = { ...DEFAULT_SETTINGS, featured_category_ids: [soir.id, epaule.id, mini.id] };
  return { categories, products, coupons, orders, settings };
}
