# Mpichi

**Mpichi** est un site éditorial dédié à la cuisine de la République démocratique du Congo. Il documente recettes, gestes, régions et traditions culinaires dans une expérience visuelle soignée, pensée comme un répertoire vivant plutôt qu’un simple catalogue.

> *Un répertoire vivant des recettes de la RDC, de leurs gestes et de leurs territoires.*

**Site en production :** [https://mpichi.likeur.xyz](https://mpichi.likeur.xyz)  
**Dépôt :** [github.com/Likeur/mpichi](https://github.com/Likeur/mpichi)  
**Dataset open source :** [`mpichi-dataset/`](mpichi-dataset/) — recettes bilingues JSONL / instruction pairs (CC BY 4.0), destiné à la recherche et au fine-tuning d’IA locales ([README du dataset](mpichi-dataset/README.md))

## Fonctionnalités

- **Trois langues : français, anglais, lingala** — interface, recettes et guides, choix de la langue dans la navigation, `hreflang`
- **Application installable (PWA)** — présentation d’application sur téléphone et tablette, pages consultées disponibles hors connexion
- **Dataset open** — export machine-readable (`mpichi-dataset`) pour recherche & LLM locaux
- **Accueil éditorial** avec carrousel héro, sections patrimoine et recettes mises en avant
- **Catalogue** avec recherche locale, filtres (catégorie, difficulté, région) et pagination
- **Favoris locaux** (localStorage, sans compte) — page `/favoris`
- **Pages taxonomiques** : index et fiches par `/regions` et `/categories`
- **Guides éditoriaux** : `/guides` (pondu, moambe, fufu, marché, diaspora)
- **Vidéos** : miniature vers un tutoriel YouTube sur une partie des fiches
- **Photos hébergées sur le site**, en WebP et en plusieurs tailles
- **Fiches détail** : temps, portions ajustables (+/− personnes), partager, imprimer, recettes liées, note sources/transmission, crédit photo
- **SEO** : canonical, Open Graph / Twitter, sitemap XML, `robots.txt`, JSON-LD (`WebSite` + SearchAction, `Recipe`, FAQ), page 404 bilingue
- **Découverte IA / GEO** : `llms.txt`, `llms-full.txt`, `humans.txt`
- **Navigation flottante**, View Transitions Astro, Locomotive Scroll
- **Pages légales** : FAQ, mentions légales, confidentialité
- **Analytics** : Google Analytics (`G-WLFG0GGT90`)
- **Site statique** prêt à déployer

## Stack technique

| Technologie | Rôle |
| --- | --- |
| [Astro 7](https://astro.build) | SSG, content collections, i18n routing |
| [@astrojs/sitemap](https://docs.astro.build/en/guides/integrations-guide/sitemap/) | Sitemap multilingue |
| [@vite-pwa/astro](https://unplugin-pwa.netlify.app/frameworks/astro) | Application installable et mode hors connexion |
| [sharp](https://sharp.pixelplumbing.com) | Préparation des photos |
| [Tailwind CSS 4](https://tailwindcss.com) | Styles (plugin Vite) |
| [Locomotive Scroll 5](https://scroll.locomotive.ca) | Smooth scroll et reveals |
| Markdown + Zod | Recettes typées / validées |
| TypeScript | Config, i18n, helpers SEO |

## Prérequis

- Node.js **22.23.4** ou plus récent
- npm

## Démarrage

```bash
git clone https://github.com/Likeur/mpichi.git
cd mpichi
npm install
npm run dev
```

Dev : [http://localhost:4321](http://localhost:4321)  
Version anglaise : [http://localhost:4321/en](http://localhost:4321/en)  
Version lingala : [http://localhost:4321/ln](http://localhost:4321/ln)

### Scripts npm

| Commande | Description |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` | Build statique dans `dist/` |
| `npm run preview` | Prévisualisation du build |
| `npm run check` | `astro check` (types / lint Astro) |
| `npm run ci` | `check` puis `build` (équivalent CI) |
| `npm run photos` | Télécharge les nouvelles photos et prépare leurs versions WebP |
| `npm run validate:ln` | Vérifie que les traductions en lingala sont complètes (demande `mpichi-dataset/`) |
| `npm run generate:ln` | Génère les traductions en lingala |
| `npm run astro` | CLI Astro |
| `npm run export-dataset` | Régénère [`mpichi-dataset/data`](mpichi-dataset/data) (JSONL, splits, instruction pairs) |

### Variables d’environnement

Toutes sont optionnelles. Copier `.env.example` en `.env` pour les définir.

| Variable | Rôle |
| --- | --- |
| `SITE` | Origine canonique du sitemap et des URLs absolues (défaut dans `astro.config.mjs`) |
| `PUBLIC_FORMSPREE_ENDPOINT` | Adresse Formspree du formulaire `/proposer` |
| `PUBLIC_GOOGLE_SITE_VERIFICATION` | Jeton de validation Google Search Console |

## Structure du projet

```
mpichi/
├── mpichi-dataset/               # Dataset open (CC BY 4.0) — JSONL + SFT pairs
├── public/
│   ├── images/photos/            # Photos WebP créées par `npm run photos`
│   ├── images/recettes/          # Photos locales d’origine
│   ├── screenshots/              # Captures pour l’installation
│   ├── offline.html              # Page de secours hors connexion
│   └── …                         # Icônes, robots.txt, humans.txt
├── scripts/                      # Photos, génération et contrôle du lingala
├── src/
│   ├── components/               # Hero, cartes, nav, AppShell (application)…
│   ├── content/
│   │   ├── recettes/             # Markdown FR (source)
│   │   └── guides/               # Guides éditoriaux FR
│   ├── data/                     # Alias de recherche, correspondance des photos
│   ├── i18n/
│   │   ├── ui.ts                 # Chaînes d’interface FR / EN / LN
│   │   ├── recipes-en.ts, recipes-ln.ts
│   │   └── guides-en.ts, guides-ln.ts
│   ├── layouts/BaseLayout.astro  # Meta, SEO, mesure d’audience, pied de page
│   ├── lib/                      # SEO, photos, favoris, taxonomie…
│   ├── pages/                    # Pages FR, miroirs dans en/ et ln/
│   ├── styles/
│   │   ├── global.css            # Tokens et styles du site
│   │   └── app.css               # Présentation de l’application installée
│   ├── app-shell.ts              # Navigation et gestes de l’application
│   ├── pwa.ts                    # Enregistrement du service worker
│   └── content.config.ts
├── astro.config.mjs              # Dont manifeste et mode hors connexion
├── vercel.json
├── LICENSE                       # MIT
└── README.md
```

## Internationalisation

- Locale par défaut : **`fr`** (sans préfixe d’URL)
- Autres locales : **`en`** sous `/en/...`, **`ln`** (lingala) sous `/ln/...`
- UI : clés dans `src/i18n/ui.ts`
- Recettes et guides : contenu source en FR (`src/content/`), traductions dans `src/i18n/recipes-*.ts` et `src/i18n/guides-*.ts`
- Lingala : textes générés en partie par `npm run generate:ln`. Beaucoup de recettes mêlent encore lingala et français ; les relectures par des locuteurs sont les bienvenues

## Application installée

Installé sur un téléphone ou une tablette, Mpichi affiche une barre de titre et des onglets à la place de l’habillage du site. Ces règles sont réunies dans `src/styles/app.css`, `src/app-shell.ts` et `src/components/AppShell.astro`, et ne touchent pas le site ouvert dans un navigateur.

Hors connexion, les pages déjà consultées restent lisibles ; les autres affichent `public/offline.html`. Le service worker n’est actif que sur une version construite : `npm run build && npm run preview`.

## Contenu : ajouter une recette

1. Créer `src/content/recettes/ma-recette.md` (frontmatter FR)
2. Ajouter l’entrée correspondante dans `src/i18n/recipes-en.ts` (même slug)
3. Faire de même dans `src/i18n/recipes-ln.ts` pour le lingala
4. Lancer `npm run photos` et ajouter au commit les fichiers créés

### Schéma du frontmatter (FR)

| Champ | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `title` | string | oui | Nom du plat |
| `description` | string | oui | Résumé |
| `region` | string | non | Région / territoire |
| `image` | URL ou `/chemin` | oui | Photo |
| `imageAlt` | string | oui | Texte alternatif |
| `imagePosition` | string | non | `object-position` (défaut : `center`) |
| `imageCredit` | string | oui | Crédit |
| `imageCreditUrl` | URL | oui | Lien source |
| `category` | enum | oui | `plat` \| `accompagnement` \| `boisson` \| `dessert` |
| `prepTime` | string | oui | Ex. `25 min` |
| `cookTime` | string | oui | Ex. `1 h 30` |
| `servings` | number | oui | Portions |
| `difficulty` | enum | oui | `facile` \| `moyen` \| `avancé` |
| `ingredients` | string[] | oui | Ingrédients |
| `steps` | string[] | oui | Étapes |
| `tags` | string[] | non | Mots-clés |
| `featured` | boolean | non | Mise en avant accueil |

### Images

- Wikimedia Commons : URL `Special:Redirect/file/…` + crédit + lien fichier
- Local : `public/images/recettes/…` puis `image: /images/recettes/nom.png`
- Toujours renseigner `imageCredit` et `imageCreditUrl`
- `npm run photos` télécharge les nouvelles photos, les convertit en WebP (480, 960 et 1600 px au plus) et met à jour `src/data/photos.json`. Sans cette étape, la photo s’affiche depuis son adresse d’origine
- L’adresse du frontmatter reste la source : ne pas y écrire un chemin `/images/photos/…`

## SEO & crawl

- Origin canonique : `https://mpichi.likeur.xyz` (`src/lib/site.ts`)
- Sitemap : `/sitemap-index.xml`
- Robots : `public/robots.txt`
- Structured data : WebSite + SearchAction (layout) + Recipe / Breadcrumb (fiches) + FAQ
- Recherche catalogue partageable via `?q=`
- Page 404 bilingue (`src/pages/404.astro`, `noindex`)
- LLM : `/llms.txt` et `/llms-full.txt`

## Design

Typographie `Newsreader` + `DM Sans`, palette terre / crème / mousse, motion mesurée avec respect de `prefers-reduced-motion`. Tokens dans `src/styles/global.css`.

## Déploiement

```bash
npm run build
```

Servir le dossier `dist/` (Netlify, Vercel, Cloudflare Pages, nginx, etc.).

## Licence

[MIT](./LICENSE).

Les **photos** restent sous la licence de leurs auteurs. Voir le crédit de chaque fiche. Elles sont redimensionnées et converties en WebP.

## Crédits

- Contenu et site : [Likeur](https://github.com/Likeur) · [likeur.xyz](https://likeur.xyz)
- Images : Wikimedia Commons et sources citées sur chaque recette

## CI

Chaque push / PR sur `main` exécute GitHub Actions (`.github/workflows/ci.yml`) : `npm ci`, `astro check`, `astro build`.

En local : `npm run ci`.

## Contribuer

Voir **[CONTRIBUTING.md](./CONTRIBUTING.md)** pour le guide détaillé (recettes, code, dataset, PR) et le **[code de conduite](./CODE_OF_CONDUCT.md)**.

En résumé :

1. Fork
2. Branche (`git checkout -b feature/ma-recette`)
3. `npm run ci`
4. Pull request

Sans Git, proposez une fiche via [mpichi.likeur.xyz/proposer](https://mpichi.likeur.xyz/proposer). Issues bienvenues pour bugs, recettes ou idées produit.
