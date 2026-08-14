# Dépannage

## Le simulateur affiche « Mode autonome » dans la plateforme

Le module n'a pas trouvé l'API SCORM. Causes par ordre de fréquence :

1. **Le paquet a été importé comme fichier ou comme ressource**, non comme activité SCORM. Réimporter via *Ajouter une activité > Paquetage SCORM*.
2. **L'affichage est réglé sur un cadre imbriqué** au-delà de dix niveaux. Régler l'affichage sur « Nouvelle fenêtre ».
3. **Le manifeste n'est pas à la racine du zip.** Si vous avez compressé le dossier parent, le fichier `imsmanifest.xml` se retrouve dans un sous-dossier et la plateforme ne le trouve pas. Utiliser `outils/empaqueter.py`, qui produit une arborescence correcte.

Pour diagnostiquer, ouvrir la console du navigateur après avoir ajouté `window.SCORM_DEBUG = true;` en tête de `application.js` : le journal détaille la recherche de l'API.

## La note ne remonte pas au carnet

- Vérifier que l'apprenant est bien **allé jusqu'au bilan** : le score n'est transmis qu'à la fin de la mission.
- Vérifier dans les réglages de l'activité que la **note est calculée** et non désactivée.
- Certaines plateformes perdent les données non commitées à la fermeture brutale de l'onglet. Le gabarit valide après chaque écriture, mais un onglet fermé pendant la transmission peut encore poser problème.

## La plateforme signale un paquet invalide à l'import

- Vérifier que `imsmanifest.xml` est **à la racine** du zip, pas dans un sous-dossier.
- Vérifier que **tous les fichiers déclarés au manifeste existent** et que tous les fichiers présents sont déclarés. Un fichier non déclaré n'est pas servi.
- Relancer `python outils/empaqueter.py`, qui contrôle ces deux points.

## Le score obtenu ne correspond pas à ce que j'attendais

Le score pénalise les essais et les aides, avec un plancher à 40 % par étape validée. Les coefficients se modifient dans `moteur.js`, fonction `score()`.

Si vous souhaitez un score binaire, remplacer le corps de la fonction par un simple `return this.termine ? 100 : 0;`.

## Un apprenant conteste son résultat

Le bilan affiche une **référence de tentative**, qui est la graine du tirage. Reprendre cette valeur dans le code permet de rejouer exactement la même mission :

```javascript
moteur.graine = 1873420915;
moteur.alea = new Aleatoire(moteur.graine);
moteur.tirerValeurs();
```

## Les caractères accentués s'affichent mal

Vérifier que tous les fichiers sont enregistrés en **UTF-8 sans BOM**, et que `index.html` conserve la balise `<meta charset="UTF-8">`.

## L'affichage est cassé sur les téléphones des apprenants

Vérifier que `styles.css` a bien été inclus dans le paquet et déclaré au manifeste. Le gabarit est testé à 360 px ; en dessous, réduire la taille de police de base dans la règle `@media (max-width: 420px)`.
