# Exemple : préparer une solution désinfectante

Un simulateur complet et fonctionnel, à ouvrir, à jouer et à disséquer avant de créer le vôtre.

**Pour l'essayer** : ouvrir `index.html` dans un navigateur. Le module détecte l'absence de plateforme et bascule en mode autonome.

**Pour l'importer** : `python ../outils/empaqueter.py .` puis déposer le zip dans Moodle.

## La situation

Préparer un volume donné de solution désinfectante à une concentration imposée, à partir d'un produit concentré dont le titre varie. Trois étapes : le volume de produit, le volume d'eau, la vérification par le rapport de dilution.

Le contexte est volontairement transversal : il se rencontre en restauration, en soins, en maintenance et en agroalimentaire. L'objet de cet exemple n'est pas son contenu mais la démonstration du gabarit.

## Ce qu'il illustre

| Point du gabarit | Où le voir dans `scenario.js` |
|---|---|
| Tirage de valeurs numériques et de listes | `variables` |
| Valeurs dérivées et réponse attendue | `calculs` |
| Énoncé qui se reformule à chaque tirage | `etapes[].enonce` |
| Encadré de données | `etapes[].donnees` |
| Tolérance à 2 % | étape `produit` |
| Détection d'une erreur d'unité au facteur mille | étape `produit`, `typeErreur: 'unite'` |
| Détection d'une confusion de grandeur | étape `eau`, réponse égale au volume final |
| Détection d'un ordre de grandeur aberrant | étape `produit` |
| Cinq règles de bilan différenciées | `reglesBilan` |

## À essayer pour comprendre le dispositif

1. Jouer une mission parfaite : score 100, un seul constat, positif.
2. Répondre en litres à l'étape 1 alors que des millilitres sont demandés : le simulateur reconnaît que le calcul est juste et que seule l'unité est fausse.
3. Répondre le volume final à l'étape 2 : il identifie la confusion entre le volume total et le volume d'eau qui le complète.
4. Recommencer : les valeurs changent, le raisonnement est à refaire.
