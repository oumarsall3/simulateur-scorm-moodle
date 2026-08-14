# Gabarit de simulateur SCORM pour Moodle

Un gabarit prêt à l'emploi pour construire des simulateurs pédagogiques qui **tirent des valeurs différentes à chaque tentative**, **remontent leur note au carnet** de la plateforme et **renvoient à l'apprenant un bilan sur sa manière de faire**, pas seulement sur son résultat.

Aucune dépendance, aucun outil de construction, aucun compte à créer. Six fichiers, un script d'empaquetage, et un paquet SCORM 1.2 importable dans n'importe quelle plateforme Moodle en service.

## Pourquoi un simulateur plutôt qu'un test

Un test auto-corrigé vérifie qu'une réponse est juste. Il s'apprend par coeur dès la deuxième tentative, et il ne dit rien de la démarche suivie.

Un simulateur apporte trois choses qu'un test ne permet pas :

- **des valeurs différentes à chaque tentative**, donc un raisonnement à refaire plutôt qu'un résultat à retenir ;
- **une réponse immédiate au geste**, avec des retours gradués selon la nature de l'écart, et non un simple « faux » ;
- **un bilan comportemental** : l'apprenant qui se trompe d'unité et celui qui se trompe d'ordre de grandeur ne reçoivent pas le même conseil, même à score égal.

## Ce que contient le dépôt

| Dossier | Contenu |
|---|---|
| [`modele/`](modele/) | Le gabarit à copier. Un seul fichier à modifier : `scenario.js` |
| [`exemple/`](exemple/) | Un simulateur complet et fonctionnel, prêt à importer et à étudier |
| [`outils/`](outils/) | Le script d'empaquetage, qui vérifie avant de produire le zip |
| [`docs/`](docs/) | Personnalisation, principes pédagogiques, dépannage Moodle |

## Prise en main en cinq minutes

```bash
# 1. Voir l'exemple fonctionner : ouvrir exemple/index.html dans un navigateur.
#    Le simulateur détecte l'absence de plateforme et bascule en mode autonome.

# 2. Fabriquer le paquet importable
python outils/empaqueter.py exemple

# 3. Dans Moodle : Ajouter une activité > Paquetage SCORM > déposer le zip
```

Pour créer votre propre simulateur : copiez `modele/`, modifiez `scenario.js`, empaquetez.

## L'architecture, en une phrase

Trois fichiers ne changent jamais, un seul se personnalise.

| Fichier | Rôle | À modifier |
|---|---|---|
| `scorm-api.js` | Dialogue avec la plateforme : score, statut, reprise de session | non |
| `moteur.js` | Tirage des valeurs, portes de validation, score, bilan | non |
| `application.js` | Liaison entre le moteur et l'interface | non |
| `styles.css` | Présentation, contrastes AA, lisible à 360 px | rarement |
| **`scenario.js`** | **La situation, les valeurs, les étapes, les règles du bilan** | **oui** |

Cette séparation est ce qui rend le gabarit réutilisable : le moteur ne connaît rien du métier, et le scénario ne connaît rien de SCORM.

## Ce que le gabarit gère pour vous

**La découverte de l'API SCORM** dans les fenêtres parentes et l'ouvreur, avec profondeur bornée, parce que les plateformes imbriquent le contenu différemment.

**Le mode autonome.** Si aucune plateforme ne répond, le simulateur continue de fonctionner et le signale à l'apprenant. C'est ce qui permet de développer et de tester sans rien installer.

**La reprise de session.** Le meilleur score et le nombre de tentatives survivent à la fermeture de l'onglet, dans la limite des 4096 caractères que la norme accorde à `suspend_data`. Le gabarit tronque proprement plutôt que de dépasser.

**La fermeture propre de la session**, y compris quand l'apprenant ferme brutalement son onglet.

**La reproductibilité des tentatives.** Chaque tentative porte une graine affichée dans le bilan. Un apprenant qui conteste son résultat peut voir sa mission rejouée à l'identique.

## Le bilan comportemental

C'est le point qui distingue ce gabarit d'un exercice classique. Le moteur observe, pour chaque étape : le nombre d'essais, les aides consultées et le **type** d'erreur commise, étiqueté par le scénario.

Les règles du bilan lisent ces observations et produisent des constats différenciés. Trois apprenants ayant le même score reçoivent trois messages différents :

> Vous avez commis une erreur d'unité. En préparation de solution, c'est l'erreur la plus lourde de conséquences : un facteur mille sépare le millilitre du litre.

> Un de vos résultats était hors d'échelle. Avant de calculer, estimez.

> Vous avez repris vos calculs plutôt que de tenter des valeurs au hasard, et vous êtes allé au bout. C'est la démarche professionnelle attendue.

## Le calcul du score

Le score ne récompense ni la vitesse ni la chance, mais l'économie de moyens.

- Chaque étape vaut une part égale des 100 points.
- Un essai supplémentaire coûte 15 % de la valeur de l'étape, dans la limite de 50 %.
- Une aide consultée coûte 10 %, dans la limite de 20 %.
- Une étape validée ne descend jamais sous 40 % de sa valeur : l'apprenant qui persévère et termine ne repart pas avec zéro.

Ces coefficients se modifient dans `moteur.js`, fonction `score()`.

## Accessibilité et contexte de connexion limitée

Le gabarit a été conçu pour des salles de formation professionnelle, pas pour des postes de démonstration.

- Aucune ressource externe, aucun CDN : fonctionne hors connexion une fois le paquet chargé.
- Police système, poids total inférieur à 40 Ko.
- Contrastes conformes au niveau AA des WCAG 2.1.
- Lisible et utilisable à 360 px de large.
- Navigation au clavier, validation à la touche Entrée, focus visible.

## Limites assumées

**SCORM 1.2 et non 2004.** La version 1.2 est acceptée par toutes les plateformes Moodle en service et suffit à un simulateur : score, statut, reprise. La version 2004 apporte le séquencement, dont un simulateur n'a pas besoin.

**Une seule activité par paquet.** Pour plusieurs simulateurs, produire plusieurs paquets. C'est plus simple à maintenir et à réimporter.

**Les données ne quittent pas la plateforme.** Le gabarit n'envoie rien à un service externe, ce qui est un choix délibéré. Il ne fournit donc pas d'analyse fine des parcours au-delà de ce que le carnet de notes enregistre.

## Licence

Publié sous licence [MIT](LICENSE) : reprenez, modifiez et redistribuez librement, y compris dans un cadre institutionnel ou commercial.

## Auteur

Oumar SALL, technopédagogue, ingénieur pédagogique.
ORCID : [0009-0007-1605-4854](https://orcid.org/0009-0007-1605-4854)

Gabarit issu du développement de simulateurs sur mesure pour des filières de formation professionnelle et technique (régulation, comptabilité, maintenance). Le dépôt ne contient aucun contenu disciplinaire : l'exemple fourni est générique.
