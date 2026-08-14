# Le gabarit

Copiez ce dossier, modifiez **`scenario.js`** uniquement, empaquetez.

| Fichier | À modifier |
|---|---|
| `scenario.js` | **Oui, c'est le seul** |
| `imsmanifest.xml` | Identifiant, titres, seuil de réussite |
| `styles.css` | Rarement, si vos couleurs institutionnelles diffèrent |
| `scorm-api.js`, `moteur.js`, `application.js` | Non |

Le guide complet : [`../docs/personnaliser.md`](../docs/personnaliser.md)

Un exemple fonctionnel à étudier : [`../exemple/`](../exemple/)

Le script d'empaquetage refusera de produire un paquet tant que les libellés entre crochets de `scenario.js` n'auront pas été remplacés, et tant que l'identifiant du manifeste sera resté celui du gabarit.
