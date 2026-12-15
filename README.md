# Protoc&rsquo; by Interalgo

Application web des protocoles et cours du **centre d&rsquo;algologie interventionnelle Interalgo**
(Hôpital privé Saint-Martin, Pessac).

Site statique, sans dépendance ni serveur : il s&rsquo;héberge tel quel sur GitHub Pages,
s&rsquo;installe sur iPhone et sur Mac comme une application, et reste consultable hors ligne.

## Documents

| Document | Chapitres | Mise à jour |
| --- | --- | --- |
| La TENS en pratique | 11 | 1 décembre 2026 |
| Protocole médicamenteux — douleur chronique, transitionnelle et neuropathique | 7 | 23 novembre 2026 |
| Récepteurs opioïdes — pharmacodynamie et applications périopératoires | 9 | 30 novembre 2026 |
| Neurophysiologie de la douleur | 10 | 3 novembre 2026 |
| Lombalgie chronique de l&rsquo;adulte (revue AFP 2024 et recommandations récentes) | 13 | 14 décembre 2026 |
| Rachis interventionnel (facettes, nerf basivertébral, intradiscal, sacro-iliaque) | 8 | 14 décembre 2026 |
| Examen de l&rsquo;épaule appliqué à l&rsquo;interventionnel | 12 | 15 décembre 2026 |
| Examen sémiologique du rachis appliqué à l&rsquo;interventionnel | 14 | 15 décembre 2026 |
| Semaine type d&rsquo;Interalgo (organisation) | 2 | 9 décembre 2026 |

## Mise en ligne

1. Créer un dépôt GitHub et y pousser ce dossier.
2. Dans **Settings → Pages**, choisir la source **Deploy from a branch**, branche `main`, dossier `/ (root)`.
3. L&rsquo;application est publiée sur `https://<compte>.github.io/<dépôt>/`.

Le fichier `.nojekyll` est nécessaire : il empêche GitHub de retraiter le dossier `assets`.

### Installer sur un appareil

- **iPhone, iPad** : ouvrir le site dans Safari, bouton Partager, « Sur l&rsquo;écran d&rsquo;accueil ».
- **Mac** : dans Safari, menu Fichier, « Ajouter au Dock ». Dans Chrome, icône d&rsquo;installation de la barre d&rsquo;adresse.

### Mises à jour

Le service worker relit chaque fichier sur le serveur dès que l&rsquo;appareil est en ligne
(stratégie « réseau d&rsquo;abord ») et l&rsquo;application relit l&rsquo;index à chaque retour au premier plan.
Une modification poussée sur GitHub apparaît donc chez tous les utilisateurs à la prochaine ouverture,
une à deux minutes après la publication. Rien à réinstaller.

Le site porte une balise `noindex` : les moteurs de recherche ne l&rsquo;indexent pas,
mais toute personne qui a l&rsquo;adresse peut le lire (dépôt public).

## Modifier un document

Les contenus sont écrits en Markdown dans `content/` :

```
content/
  _protocole.md        protocole médicamenteux
  opioides.md          récepteurs opioïdes
  neurophysio.md       neurophysiologie
  tens.raw.html        cours TENS (fragment HTML, schémas inclus)
  lombalgie.raw.html   cours lombalgie chronique (fragment HTML)
  rachis.raw.html      cours rachis interventionnel (fragment HTML, schémas inclus)
  epaule.raw.html      cours examen de l'épaule (fragment HTML, schémas inclus)
  semiologie.raw.html  cours examen sémiologique du rachis (fragment HTML, planches de Gray)
  semaine.raw.html     semaine type (grille et tableau à modifier ensemble)
  figures/*.svg        schémas de la neurophysiologie
```

Après modification :

```bash
python3 build.py
```

La commande régénère les partiels HTML de `content/` et l&rsquo;index de recherche `assets/index.json`.
Elle ne demande aucune dépendance (Python 3 seul).

### Syntaxe disponible

En plus du Markdown courant (titres `##` et `###`, listes, tableaux, gras, liens) :

```
::: info Titre de l'encart
Texte de l'encart.
:::
```

Types d&rsquo;encarts : `info`, `warn`, `ok`, `key`, `danger`.

Pour insérer un schéma de `content/figures/` :

```
::: figure nocicepteur | Figure 1 · légende affichée sous le schéma
```

### Ajouter un document

Déposer le fichier Markdown dans `content/`, puis ajouter une entrée dans la liste `DOCS`
en tête de `build.py` (slug, titre, sous-titre, étiquettes, icône, date). Ajouter enfin le
partiel généré à la liste `ASSETS` de `sw.js` pour qu&rsquo;il soit disponible hors ligne.

## Identité

L&rsquo;application applique le design system Interalgo : crème `#FFF8F4`, sauge `#50716D`,
marine `#0D466A`, Point pêche `#CA7049`, trame `#87ABC1` ; Inter Tight et JetBrains Mono.
Le logo figure dans l&rsquo;en-tête de toutes les pages et sur l&rsquo;icône d&rsquo;application.

## Avertissement

Document interne destiné aux professionnels de santé. Il ne remplace ni l&rsquo;évaluation clinique
individuelle, ni les résumés des caractéristiques du produit, ni les recommandations en vigueur.
Aucune donnée patient ne doit y être ajoutée.
