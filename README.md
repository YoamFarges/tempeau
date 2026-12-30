# SeaTemp

Site statique (Astro) de température de l'eau de mer en Europe : ~3 500 villes et plages côtières.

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

- **Noms en anglais, allemand, italien** : `scripts/build-names.ts` → `data/names.json` (noms alternatifs GeoNames ; Neapel, Napoli…).

Après modification des spots : `build-spots` → `build-names` → `aggregate-climate` → `fetch-sst`.

## Langues
Français, anglais, allemand, italien, chacun sous `/fr/`, `/en/`, `/de/`, `/it/` avec des URL traduites
(`/de/italien/kampanien/neapel/`). `/` renvoie vers la langue du navigateur (`functions/[[path]].ts`, Cloudflare Pages Function),
ou vers celle choisie dans le sélecteur (cookie `lang`). Les anciennes URL sans langue redirigent vers `/fr/` (`public/_redirects`).
- Textes : `src/i18n/<langue>.ts` (interface), `src/i18n/prose/<langue>.ts` (phrases générées), `src/content/guides/<langue>/`.
- Pages : route `src/pages/[lang]/[...path].astro` (tout sauf les villes) et `[country]/[region]/[spot].astro` (villes), liste dans `src/lib/routes.ts`, vues dans `src/views/`.

## Pages de villes en paquets
Cloudflare Pages gratuit s'arrête à 20 000 fichiers. Les 14 172 pages de villes ne sont donc pas écrites une par une :
- `npm run build` (`scripts/build.mjs`) lance Astro, puis `scripts/pack-towns.ts` rend chaque ville (2 à 3 ms), la compresse et en range
  une quinzaine par fichier dans `dist/client/_towns/<n>.bin` (format : `functions/_lib/pack.ts`).
- En ligne, `functions/[[path]].ts` sort la page demandée de son paquet : environ 1 ms de calcul, pour 10 ms permises.
- Tout le reste (accueil, pays, régions, mers, mois, guides) reste en fichiers. Total : 6 429 fichiers pour 19 482 pages.
- Offre gratuite : 100 000 appels de la fonction par jour. `public/_routes.json` liste les adresses qui passent par elle.
- Nouvelle famille de pages en nombre (plages, mois × ville, 5e langue) : la mettre aussi en paquets. Au-delà de 1 Mo par paquet, augmenter `PACKS`.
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

Limite Cloudflare Pages gratuit : 20 000 fichiers (aujourd'hui 6 429, voir « Pages de villes en paquets »).

## Référencement
- **Sitemaps** : `src/lib/sitemap.ts`. Un fichier par langue et par type de page (`/sitemap-fr-places.xml`, `-areas`, `-months`, `-guides`),
  listés dans `/sitemap-index.xml`. `<lastmod>` = jour du dernier vrai changement de contenu (jour du build pour les villes,
  1er du mois pour les pages mois). Google ne s'en sert que si la date est toujours juste : ne pas la gonfler.
- **IndexNow** (Bing, Yandex, Seznam, Naver ; pas Google) : `scripts/indexnow.ts`, lancé par le workflow une fois par jour
  et après un push de code. Clé publique dans `public/<clé>.txt`.
- **Titres** : pas de chiffre du jour dans `<title>` (Google l'affiche avec des semaines de retard). Le chiffre reste dans la meta description.
- **Bulletin hebdomadaire** : `scripts/build-bulletin.ts` fige chaque jeudi les chiffres de la semaine dans `data/bulletins/<date>.json`
  (mesures satellite du jour, celles de 7 jours avant, écart à la normale). Les pages (`src/views/BulletinPages.astro`, textes dans
  `src/i18n/bulletin.ts`) sont construites à partir de ce fichier et ne changent plus ensuite. Flux RSS : `/<langue>/feed.xml`.
  Un bulletin = 4 fichiers par semaine. Pour en forcer un : `npx tsx scripts/build-bulletin.ts --force`.
- Règles complètes : skill `.claude/skills/seo-tempeau`.
