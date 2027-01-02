# SeaTemp

Site statique (Astro) de température de l'eau de mer en Europe : ~3 500 villes côtières et ~1 300 plages, en 19 langues.

## Données
- **Lieux** : `scripts/build-spots.ts` → `data/spots.json`. Localités GeoNames proches de la côte (2 km, jusqu'à 10 km pour les grandes villes),
  noms et régions en français, cellule océanique NOAA la plus proche, mer d'après les polygones Natural Earth.
  Sources téléchargées dans `data/raw/` (non versionné).
- **Température de l'eau heure par heure, prévisions 7 jours, vagues** : modèle Copernicus Marine GLO12 (1/12°),
  `scripts/fetch-model.py` → `data/model.json` (non versionné, refait à chaque build). Compte Copernicus Marine gratuit :
  secrets `COPERNICUSMARINE_SERVICE_USERNAME` / `COPERNICUSMARINE_SERVICE_PASSWORD`.
- **Mesure satellite + historique** : NOAA Coral Reef Watch CoralTemp (0,05°), `scripts/fetch-sst.ts` → `data/sst.json`.
  Nouvelle donnée NOAA 1 fois par jour.
- **Normales mensuelles (10 ans)** : `scripts/aggregate-climate.ts` → `data/climate.json`. À relancer une fois par an.

- **Plages avec leur page** : `scripts/build-beaches.ts` ajoute à `data/spots.json` les plages de Wikidata (`kind: "beach"`) dont le pixel
  satellite n'est utilisé par aucune ville ni aucune autre plage : une page = ses propres mesures. Une plage par pixel, la plus connue
  (au moins un article Wikipédia). Puis `fetch-sst.ts` (70 jours) et `seed-history.ts` (25 mois).
- **Noms dans les autres langues** : `scripts/build-names.ts` → `data/names.json` (`towns` par lieu, `regions` par région). Anglais, allemand,
  italien : noms GeoNames (Neapel, Napoli…). Les 15 autres : libellés Wikidata (`scripts/fetch-names.ts`), régions retouchées dans
  `scripts/region-names.ts`. Les villes françaises de moins de 100 000 habitants gardent leur nom français.

Après modification des spots : `build-spots` → `crw-cells` → `build-beaches` → `build-names` → `aggregate-climate` → `fetch-sst`.

## Langues
19 langues (`src/i18n/langs.ts`), chacune sous son code (`/fr/`, `/es/`, `/pl/`…) avec des URL traduites (`/de/italien/kampanien/neapel/`).
`/` renvoie vers la langue du navigateur (`functions/[[path]].ts`, Cloudflare Pages Function), ou vers celle choisie dans le sélecteur
(cookie `tempeau_lang`). Les anciennes URL sans langue redirigent vers `/fr/` (`public/_redirects`).
- Français, anglais, allemand, italien : textes dans `src/i18n/<langue>.ts` et `src/i18n/prose/<langue>.ts`, guides dans `src/content/guides/<langue>/`.
- Les 15 autres : un seul fichier de texte par langue, `src/i18n/more/<langue>.ts`, assemblé par `engine.ts`. Guides dans `src/content/guides/<langue>/`, comme les quatre premières.
  Une clé manquante arrête la construction (l'espagnol sert de référence).
- Ajouter une langue : son fichier dans `more/`, une ligne dans `more/defs.ts` et `langs.ts`, une colonne dans `scripts/region-names.ts`,
  puis `fetch-names` et `build-names`. Au plus 23 langues avec les règles actuelles de `_routes.json` (100 permises, 5 par langue).
- Pages : route `src/pages/[lang]/[...path].astro`, liste dans `src/lib/routes.ts`, vues dans `src/views/`.

## Pages en paquets
Cloudflare Pages gratuit s'arrête à 20 000 fichiers. Les ~117 000 pages ne sont donc pas écrites une par une :
- `npm run build` (`scripts/build.mjs`) lance Astro, puis `scripts/pack-pages.ts` rend chaque page (4 processus en parallèle) et en range
  environ 25 par fichier dans `dist/client/_pages/<langue>-<n>.bin` (format : `functions/_lib/pack.ts`). Les morceaux communs (styles,
  menus, pied de page) n'y sont stockés qu'une fois : une page prend ~9 Ko au lieu de ~23.
- En ligne, `functions/[[path]].ts` met bout à bout les morceaux de la page demandée. Rien n'est recompressé : 10 ms de calcul permises.
- Accueils, pages 404 et fichiers de données restent des fichiers. Total : ~5 100.
- Offre gratuite : 100 000 appels de la fonction par jour, robots compris. `robots.txt` écarte les robots des outils SEO pour cette raison.
  `_routes.json` (écrit par `pack-pages.ts`) liste les adresses qui passent par elle.
- **Cache** : la règle Cloudflare « Cache pages until the next hourly update » (Caching > Cache Rules) garde chaque page jusqu'à la
  minute 20, heure de la mise à jour suivante (durée calculée dans `functions/[[path]].ts`). Une page servie par ce cache n'appelle pas
  la fonction. Le workflow vide le cache après chaque publication (droit « Zone > Cache Purge » sur la clé, variable `CLOUDFLARE_ZONE_ID`).
- Au-delà de 1 Mo par paquet, augmenter `PACKS`.
- `public/_redirects` : règles fixes d'abord, jokers à la fin (Cloudflare ignore les règles après la 100e suivant le premier joker).

## Commandes
```sh
nvm use 24
npm install
npx tsx scripts/fetch-sst.ts   # met à jour les températures
npm run dev                    # http://localhost:4321
npm run build && npm run preview
```

## Déploiement (GitHub Actions → Cloudflare Pages)
`.github/workflows/build.yml`, lancé toutes les heures par le Worker Cloudflare de `cron/` :
fetch-model → fetch-sst → commit de `data/sst.json` → build → `wrangler pages deploy dist/client`.

À configurer une fois :
1. Cloudflare : projet Pages `tempeau` (Direct Upload) + API token « Cloudflare Pages: Edit ».
2. Secrets GitHub : `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, identifiants Copernicus Marine. Variable : `SITE_URL`.
3. Worker : `npx wrangler@4 deploy --config cron/wrangler.toml`, puis son secret `GITHUB_TOKEN`
   (token fine-grained limité au dépôt, « Actions: Read and write »).

Limite Cloudflare Pages gratuit : 20 000 fichiers (aujourd'hui ~5 100, voir « Pages en paquets »).

## Référencement
- **Sitemaps** : `src/lib/sitemap.ts`. Un fichier par langue et par type de page (`/sitemap-fr-places.xml`, `-areas`, `-months`, `-guides`),
  listés dans `/sitemap-index.xml`. `<lastmod>` = jour du dernier vrai changement de contenu (jour du build pour les villes,
  1er du mois pour les pages mois). Google ne s'en sert que si la date est toujours juste : ne pas la gonfler.
- **IndexNow** (Bing, Yandex, Seznam, Naver ; pas Google) : `scripts/indexnow.ts`, lancé par le workflow une fois par jour
  et après un push de code. Clé publique dans `public/<clé>.txt`.
- **Titres** : pas de chiffre du jour dans `<title>` (Google l'affiche avec des semaines de retard). Le chiffre reste dans la meta description.
- **Bulletin du jour** : `/fr/bulletin/` est recalculé à chaque construction (`src/lib/bulletin-stats.ts`), adresse et titre fixes, sans archive par jour.
- **Bulletin hebdomadaire** : `scripts/build-bulletin.ts` fige chaque jeudi les chiffres de la semaine dans `data/bulletins/<date>.json`
  (mesures satellite du jour, celles de 7 jours avant, écart à la normale). Les pages (`src/views/BulletinPages.astro`, textes dans
  `src/i18n/bulletin.ts`) sont construites à partir de ce fichier et ne changent plus ensuite. Flux RSS : `/<langue>/feed.xml`.
  Pour en forcer un : `npx tsx scripts/build-bulletin.ts --force`.
- Règles complètes : skill `.claude/skills/seo-tempeau`.
