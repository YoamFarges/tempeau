# tempeau (seatemp.eu)

Site Astro : température de la mer pour ~3 500 villes côtières et ~1 300 plages d'Europe, en 19 langues (guides compris).
Déployé sur Cloudflare Pages par `.github/workflows/build.yml` (toutes les heures et à chaque push sur `main`).
Un push sur `main` met donc le site en production : ne pousser que sur demande.

Avant d'écrire du texte, de toucher au SEO ou à une page, charger les skills du projet :
`ecriture-humaine`, `seo-tempeau`, `ux-tempeau` (dans `.claude/skills/`).

## Plafond de fichiers Cloudflare : toutes les pages en paquets

Sans offre payante (consigne du propriétaire : **ne rien payer chez Cloudflare**). Fonctionnement : README, « Pages en paquets ».
~117 000 pages dans ~5 100 fichiers. L'autre limite gratuite est de 100 000 pages servies par jour, robots compris : à surveiller
dans le tableau de bord Cloudflare (Workers & Pages) maintenant que le site a 6 fois plus de pages.

Ce qui a été essayé et écarté : le rendu à la demande dans un Worker. Mesuré sur un Worker de test : 6 à 8 ms de calcul en
médiane mais une page sur cinq au-dessus des 10 ms de l'offre gratuite, et jusqu'à 996 ms de démarrage pour 1 s permise.
Ne pas y revenir sans offre payante.

Repères vérifiés dans la doc Cloudflare ce jour-là : un Worker peut peser 64 Mo ; une page servie par « Workers Cache » compte
quand même comme une requête ; `s-maxage` désactive `stale-while-revalidate` et `stale-if-error`.
À ne pas confondre avec une règle de cache de la zone (Caching > Cache Rules) : elle répond avant la fonction. C'est ce qui est en place
depuis le 2 janvier 2027, voir README, « Pages en paquets ».

Avant de toucher à ce mécanisme : publier sur une préversion (`wrangler pages deploy dist/client --project-name=tempeau
--branch=<nom>`), jamais directement sur `main`.

## Points en attente (session du 30 décembre 2026)

- **Bing Webmaster Tools** : le site n'y est pas inscrit (connexion Microsoft ou Google à faire par le propriétaire,
  puis import depuis Google Search Console).
- **IndexNow** : Bing refuse les envois (« Site Verification is not completed »). À recontrôler après l'inscription
  ci-dessus, dans les journaux de l'étape « Notify search engines » du déploiement.
- **Bulletin hebdomadaire** : le premier bulletin automatique est attendu le jeudi 7 janvier 2027 ; vérifier qu'il
  apparaît dans `data/bulletins/` et sur `/fr/bulletin/`.
- **Search Console** : revoir vers le 6 janvier 2027 la position de Ramatuelle, l'indexation du bulletin et des
  pages « mois × région ».
- **Étang de Berre** (Rognac, Istres, Saint-Chamas) : décision du propriétaire, non prise, sur leur retrait.
- **Nouvelles langues et plages** (31 décembre 2026) : textes et guides des 15 nouvelles langues écrits par Claude, pas relus par des natifs.
  Vers le 1er février 2027, regarder dans Search Console l'indexation par langue (un sitemap par langue) avant d'en ajouter.
  Écartées pour l'instant : sl, lt, lv, et, is, sq, mt, tr, uk. Les plages qui partagent le pixel satellite d'une ville n'ont pas de page.
- **Mois × ville** : pas fait. Attendre l'indexation de ce qui existe et une étude de volumes de recherche.
