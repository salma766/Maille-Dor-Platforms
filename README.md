# MAILLE D’OR · Maison de crochet

Boutique en ligne et back-office de la marque MAILLE D’OR : sacs en crochet faits main, prix en dinars tunisiens, commandes confirmées par téléphone et payées à la livraison.

**Stack** : Next.js 16 (App Router), TypeScript, Tailwind CSS 4, Supabase (base de données, authentification, stockage des images).

---

## Démarrer en 2 minutes (mode démonstration)

Sans aucune configuration, le site fonctionne avec un stockage local (`.data/db.json`) déjà rempli de produits, catégories, coupons et commandes de démonstration.

```bash
npm install
npm run dev
```

- Boutique : http://localhost:3000
- Back-office : http://localhost:3000/admin
  - identifiants de démonstration : `admin@mailledor.tn` / `MailleDor2026!` (modifiables via `ADMIN_EMAIL` et `ADMIN_PASSWORD`)

Pour repartir de zéro, supprimez le dossier `.data/`.

> Le mode démonstration n’est pas fait pour la production : en ligne, configurez Supabase.

## Mise en production avec Supabase

1. Créez un projet sur [supabase.com](https://supabase.com).
2. Dans **SQL Editor**, exécutez le fichier `supabase/migrations/0001_init.sql` (tables, règles de sécurité RLS, fonctions de coupon, espace de stockage `media`).
3. Copiez `.env.example` en `.env.local` et renseignez :
   - `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (Project Settings > API)
   - `ADMIN_SESSION_SECRET` : 32 caractères aléatoires minimum (`openssl rand -base64 48`)
   - `NEXT_PUBLIC_SITE_URL` : l’adresse du site
4. Au premier lancement, le site importe automatiquement la démo (produits, catégories, coupons, contenu) si la base est vide. Pour vous connecter au back-office, le plus simple est de définir `ADMIN_EMAIL` et `ADMIN_PASSWORD` (8 caractères minimum) dans les variables d’environnement. Vous pouvez aussi importer la démo et créer des comptes Supabase en ligne de commande :

   ```bash
   npm run seed:supabase
   npm run admin:create -- vous@exemple.com "UnMotDePasseSolide" admin
   ```

   Rôles : `admin` (accès complet) ou `editor` (commandes uniquement). Les comptes se gèrent aussi depuis le back-office, page **Utilisateurs**.
5. Déployez (Vercel recommandé) en ajoutant les mêmes variables d’environnement.

### Déploiement sur Vercel

1. Sur [vercel.com/new](https://vercel.com/new), importez le dépôt GitHub `Maille-Dor-Platforms` (framework détecté : Next.js, aucun réglage de build à changer).
2. Dans **Environment Variables**, ajoutez au minimum `ADMIN_SESSION_SECRET`, puis soit les variables Supabase, soit `ADMIN_EMAIL` et `ADMIN_PASSWORD` pour un aperçu en mode démonstration.
3. Cliquez sur **Deploy**. Chaque envoi sur `main` redéploie automatiquement le site.

Sans Supabase, le site en ligne est un **aperçu** : le catalogue de démonstration s’affiche et le parcours d’achat fonctionne, mais les commandes et modifications ne sont pas conservées durablement et l’envoi d’images est désactivé.

Dès que `SUPABASE_URL` et `SUPABASE_SERVICE_ROLE_KEY` sont présents, le site utilise Supabase automatiquement.

### Notification des nouvelles commandes

### E-mails (mot de passe oublié, invitations, nouvelles commandes)

Les e-mails partent via [resend.com](https://resend.com) (gratuit jusqu’à 3 000 e-mails par mois). Ajoutez sur Vercel `RESEND_API_KEY` et `RESEND_FROM` (ex. `MAILLE D'OR <contact@votre-domaine.tn>`, domaine vérifié dans Resend). Sans domaine vérifié, Resend n’envoie qu’à l’adresse du compte Resend. `NEXT_PUBLIC_SITE_URL` (ex. `https://mailledor.vercel.app`) fixe l’adresse des liens envoyés.

- **Mot de passe oublié** : lien valable 30 minutes, à usage unique.
- **Utilisateurs** : un administrateur ajoute un administrateur ou un éditeur (commandes uniquement), avec un mot de passe provisoire ou une invitation par e-mail (lien valable 7 jours).

Chaque commande apparaît en « Nouvelle » dans le tableau de bord (avec un compteur dans le menu). Pour recevoir aussi un e-mail, créez une clé sur [resend.com](https://resend.com), ajoutez `RESEND_API_KEY` (et `RESEND_FROM` avec un domaine vérifié), puis indiquez l’adresse de réception dans **Contenu du site > Livraison et notifications**.

---

## Ce que contient le site

**Boutique** : accueil éditorial, boutique avec filtres (catégorie, nouveautés, meilleures ventes, promotions), tri (prix, nouveautés) et recherche, collections, fiche produit (galerie, coloris, dimensions, matières, quantité, produits associés), panier persistant avec coupons, commande en deux étapes avec vérification, page de confirmation avec référence unique, pages Notre histoire, Contact, Livraison, Confidentialité, Conditions générales.

**Back-office** (`/admin`) : tableau de bord (commandes par statut, ventes, meilleures ventes), commandes (statuts, notes internes, appel et WhatsApp en un clic), produits (création, images multiples, coloris, visibilité, nouveautés, best-sellers, promotions), catégories (ordre, image, activation, affichage), coupons et promotions (programmées, en cours, terminées, statistiques d’utilisation), contenu du site (bandeau, accueil, histoire, coordonnées, Instagram, livraison, pages légales), inscrites à la lettre.

## Règles métier et sécurité

- Tous les prix, promotions, coupons et frais de livraison sont **recalculés côté serveur** à chaque devis et à la commande ; le total affiché doit correspondre au total recalculé, sinon la cliente est invitée à vérifier.
- Un seul coupon par commande ; les codes expirés, pas encore actifs, épuisés ou sous le montant minimum sont refusés. L’utilisation est réservée de façon atomique (fonction SQL `redeem_coupon`).
- Les produits masqués, épuisés ou rattachés à une catégorie inactive ne sont ni affichés ni commandables (boutique, recherche, catégories, panier, API).
- Les lignes de commande sont des **copies figées** (nom, prix, remise, image) : modifier ou supprimer un produit ne change pas les commandes passées.
- Back-office protégé par session signée (cookie `httpOnly`), vérification du rôle sur chaque page et chaque action, limitation des tentatives de connexion.
- La clé Supabase secrète n’est utilisée que côté serveur (`server-only`). RLS activé sur toutes les tables : une clé publique ne peut lire que le catalogue visible.
- Images vérifiées à l’envoi : JPEG, PNG, WebP ou AVIF détectés sur les octets réels, 5 Mo maximum.

## Identité visuelle

Les logos vectoriels sont dans `public/brand/` :

| Fichier | Usage |
| --- | --- |
| `logo-principal-light.svg` / `-dark.svg` | Logo principal (monogramme, mot-symbole, signature) |
| `logo-secondaire-light.svg` / `-dark.svg` | Version horizontale |
| `mot-symbole-light.svg` / `-dark.svg` | Mot-symbole seul (en-tête) |
| `monogramme-light.svg` / `-dark.svg` | Monogramme M·O entrelacé |
| `icone-light.svg` / `-dark.svg` | Icône carrée (favicon, réseaux sociaux) |

Le monogramme entrelace un M en Cormorant Garamond et un fil ovale qui passe devant puis derrière la lettre, refermé par une petite boucle nouée, comme une maille. Les fichiers sont régénérés par `npm run brand`.

Palette : ivoire `#F8F5EF`, champagne `#E9DFD2`, sable `#D8C8B7`, taupe `#A99583`, brun `#756052`, espresso `#332820`, rose poudré `#D9C3BC`, or mat `#A8916E`.
Typographies : Cormorant Garamond (titres, italiques) et DM Sans (texte, navigation, prix).

## Photos

Les photos de démonstration (`public/images/`) sont des recadrages des deux photos fournies, générés par `scripts/prepare-images.mjs`. Remplacez-les depuis le back-office (produits, catégories, contenu du site) par vos propres photos.

## Scripts

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Développement |
| `npm run build` / `npm start` | Production |
| `npm run lint` / `npm run typecheck` | Qualité du code |
| `npm run seed:supabase` | Importer la démo dans Supabase |
| `npm run admin:create -- email motdepasse [admin\|editor]` | Créer un compte du back-office |
| `npm run brand` | Régénérer les logos |
