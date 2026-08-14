# Créer votre simulateur

Un seul fichier à modifier : `scenario.js`. Ce guide le parcourt section par section.

## 1. Copier le gabarit

```bash
cp -r modele/ mon-simulateur/
cd mon-simulateur/
```

## 2. L'identification

```javascript
titre: 'Régler une boucle de régulation',
sousTitre: 'Module 543, objectif spécifique 2.1',
consigne: 'La boucle de température de la cuve est instable. Diagnostiquez ' +
          'la cause, puis proposez un réglage.',
seuilReussite: 70,
```

Formulez la consigne comme une **situation professionnelle**, pas comme un énoncé d'exercice. « La boucle est instable, diagnostiquez » plutôt que « calculez le gain proportionnel ».

## 3. Les variables tirées au sort

C'est le coeur du dispositif : ce qui change à chaque tentative.

```javascript
variables: {
  consigne:    { type: 'nombre', min: 40, max: 90, pas: 5 },
  gainInitial: { type: 'nombre', min: 0.5, max: 4, pas: 0.5 },
  defaut:      { type: 'liste', valeurs: ['capteur dérivé', 'vanne grippée', 'gain trop élevé'] }
}
```

Trois règles pour bien choisir les plages :

- **Toutes les combinaisons doivent avoir un sens métier.** Vérifiez les bornes : si une valeur haute combinée à une valeur basse produit une situation impossible, resserrez les plages ou ajoutez une contrainte dans `calculs`.
- **Le pas doit correspondre à la précision réelle du métier.** Un débit se lit au dixième, pas au millième.
- **Trois à cinq variables suffisent.** Au-delà, l'énoncé devient illisible.

## 4. Les valeurs calculées

```javascript
calculs: function (v) {
  return {
    ecart: Math.round((v.consigne - v.mesure) * 10) / 10,
    gainCorrige: Math.round((v.gainInitial / 2) * 100) / 100
  };
}
```

Placez ici la **réponse attendue** et les valeurs intermédiaires. Arrondissez explicitement, à la précision que vous attendez de l'apprenant.

## 5. Les étapes

Chaque étape est une porte de validation.

```javascript
{
  id: 'diagnostic',
  titre: 'Étape 1 : identifier la cause',
  enonce: function (v) {
    return 'La mesure oscille autour de ' + v.consigne + ' degrés avec une ' +
           'amplitude de ' + v.amplitude + ' degrés.';
  },
  donnees: function (v) {
    return [
      { libelle: 'Consigne', valeur: v.consigne + ' °C' },
      { libelle: 'Amplitude des oscillations', valeur: v.amplitude + ' °C' }
    ];
  },
  champ: { libelle: 'Gain proportionnel corrigé', unite: '', type: 'nombre' },
  aide: 'Une oscillation entretenue signale un gain trop élevé. La règle usuelle ' +
        'consiste à le diviser par deux, puis à observer.',
  verifier: function (reponse, v) { /* voir plus bas */ }
}
```

`donnees` est facultatif : il affiche un encadré de valeurs, utile quand l'énoncé comporte plus de deux grandeurs.

## 6. Les tolérances graduées

C'est ce qui fait la qualité pédagogique du simulateur. Ne renvoyez jamais un simple « faux ».

```javascript
verifier: function (reponse, v) {
  var attendu = v.gainCorrige;
  var ecart = Math.abs(reponse - attendu);

  if (ecart <= attendu * 0.02) {
    return { correct: true, message: 'Correct : ' + attendu + '.' };
  }
  if (Math.abs(reponse - v.gainInitial * 2) <= 0.05) {
    return {
      correct: false,
      message: 'Vous avez multiplié au lieu de diviser. Un gain trop élevé s abaisse.',
      typeErreur: 'sens_de_variation'
    };
  }
  if (ecart <= attendu * 0.15) {
    return {
      correct: false,
      message: 'Vous approchez. Reprenez sans arrondir en cours de calcul.',
      typeErreur: 'precision'
    };
  }
  return {
    correct: false,
    message: 'Ce n est pas la valeur attendue. Reprenez la règle de réglage.',
    typeErreur: 'methode'
  };
}
```

**Anticipez les erreurs typiques de votre matière** et donnez-leur chacune leur message et leur étiquette. C'est ce travail, et lui seul, qui transforme un exercice en outil de diagnostic.

Étiquettes fréquentes, à adapter : `unite`, `precision`, `ordre_de_grandeur`, `sens_de_variation`, `methode`, `confusion_grandeur`.

## 7. Les règles du bilan

Elles lisent les observations accumulées et produisent les constats finaux.

```javascript
reglesBilan: [
  {
    ton: 'attention',
    condition: function (o) { return (o.erreursParType.sens_de_variation || 0) >= 1; },
    texte: 'Vous avez inversé le sens de la correction. Avant d agir sur un ' +
           'paramètre, formulez à voix haute l effet attendu.'
  }
]
```

`ton` vaut `positif`, `attention` ou `neutre`, ce qui détermine la couleur du constat.

`o` contient : `essaisParEtape`, `aidesConsultees`, `erreursParType`, `ordreEtapes`, `debut`.

**Prévoyez au moins une règle par type d'erreur déclaré**, plus une règle positive pour le parcours sans faute. Un apprenant qui ne reçoit aucun constat a l'impression que le simulateur ne l'a pas regardé.

## 8. Ajuster le manifeste

Dans `imsmanifest.xml`, trois valeurs à changer :

- `identifier` du manifeste : une chaîne unique, par exemple `SIM-REGULATION-543-01` ;
- les balises `title` : ce que voit l'apprenant dans la plateforme ;
- `masteryscore` : le même seuil que `seuilReussite` dans `scenario.js`.

Le script d'empaquetage vérifie ces trois points et refuse de produire le paquet en cas d'incohérence.

## 9. Tester avant d'empaqueter

Ouvrez `index.html` directement dans un navigateur. Le simulateur bascule en mode autonome et fonctionne.

Liste de contrôle avant import :

- [ ] Jouer trois missions complètes, valeurs différentes à chaque fois
- [ ] Vérifier que toutes les combinaisons tirées ont un sens métier
- [ ] Déclencher volontairement chaque type d'erreur, vérifier le message
- [ ] Vérifier que chaque règle du bilan se déclenche au moins une fois
- [ ] Tester sur un écran étroit, ou en réduisant la fenêtre à 360 px
- [ ] Naviguer au clavier seul, sans souris

## 10. Empaqueter et importer

```bash
python outils/empaqueter.py mon-simulateur --sortie regulation-543.zip
```

Dans Moodle : **Ajouter une activité > Paquetage SCORM**, déposer le fichier.

Réglages recommandés à l'import :

| Réglage | Valeur | Motif |
|---|---|---|
| Nombre de tentatives | Illimité | Le simulateur est fait pour être rejoué |
| Note calculée | Note la plus élevée | Récompense la progression, pas le premier essai |
| Affichage | Nouvelle fenêtre | Évite les cadres imbriqués qui gênent la détection de l'API |
| Achèvement | Note requise atteinte | Cohérent avec le seuil de réussite |
