/*
 * scenario.js  -  EXEMPLE COMPLET ET FONCTIONNEL
 *
 * Mission : préparer une solution désinfectante à la bonne concentration.
 *
 * Le contexte est volontairement générique et transversal : il se rencontre
 * en restauration, en soins, en maintenance et en agroalimentaire. L'objet
 * de cet exemple n'est pas le contenu mais la démonstration du gabarit :
 * tirage des valeurs, portes de validation, tolérances graduées, typologie
 * d'erreurs et bilan comportemental.
 */

window.SCENARIO = {

  titre: 'Préparer une solution désinfectante',
  sousTitre: 'Exemple générique de simulateur',
  consigne: 'Le protocole d hygiène impose une concentration précise. Vous disposez ' +
            'd un produit concentré et d un volume de solution à préparer. Calculez ' +
            'les volumes, puis vérifiez votre préparation avant utilisation.',

  seuilReussite: 70,

  variables: {
    volumeFinal:   { type: 'nombre', min: 2,   max: 20, pas: 0.5 },
    concentration: { type: 'nombre', min: 0.5, max: 5,  pas: 0.5 },
    titreProduit:  { type: 'liste',  valeurs: [10, 20, 25] },
    surface:       { type: 'liste',  valeurs: ['plan de travail', 'sol de local technique', 'matériel démontable'] }
  },

  calculs: function (v) {
    var volumeProduitL = (v.volumeFinal * v.concentration) / v.titreProduit;
    return {
      volumeProduitML: Math.round(volumeProduitL * 1000 * 10) / 10,
      volumeEauL: Math.round((v.volumeFinal - volumeProduitL) * 100) / 100,
      dilution: Math.round((v.titreProduit / v.concentration) * 10) / 10
    };
  },

  etapes: [

    {
      id: 'produit',
      titre: 'Étape 1 : le volume de produit concentré',
      enonce: function (v) {
        return 'Vous devez préparer ' + v.volumeFinal + ' L de solution à ' +
               v.concentration + ' % pour désinfecter un ' + v.surface +
               '. Le bidon disponible titre ' + v.titreProduit + ' %.';
      },
      donnees: function (v) {
        return [
          { libelle: 'Volume de solution à préparer', valeur: v.volumeFinal + ' L' },
          { libelle: 'Concentration visée', valeur: v.concentration + ' %' },
          { libelle: 'Titre du produit concentré', valeur: v.titreProduit + ' %' }
        ];
      },
      champ: { libelle: 'Volume de produit concentré à prélever', unite: 'mL', type: 'nombre' },
      aide: 'La quantité de matière active se conserve : le volume de produit multiplié ' +
            'par son titre égale le volume final multiplié par la concentration visée. ' +
            'Attention à convertir le résultat en millilitres.',
      verifier: function (reponse, v) {
        var attendu = v.volumeProduitML;
        var ecart = Math.abs(reponse - attendu);

        if (ecart <= attendu * 0.02) {
          return { correct: true, message: 'Correct : ' + attendu + ' mL de produit concentré.' };
        }
        if (Math.abs(reponse - attendu / 1000) <= (attendu / 1000) * 0.05 ||
            Math.abs(reponse - attendu * 1000) <= (attendu * 1000) * 0.05) {
          return {
            correct: false,
            message: 'Votre calcul est juste mais l unité ne l est pas. La réponse est attendue en millilitres.',
            typeErreur: 'unite'
          };
        }
        if (ecart <= attendu * 0.15) {
          return {
            correct: false,
            message: 'Vous approchez. Reprenez sans arrondir les valeurs intermédiaires.',
            typeErreur: 'precision'
          };
        }
        if (reponse > attendu * 5 || reponse < attendu / 5) {
          return {
            correct: false,
            message: 'L ordre de grandeur ne convient pas. Estimez d abord : à ' +
                     v.concentration + ' % dans ' + v.volumeFinal + ' L, le volume de produit ' +
                     'reste faible devant le volume total.',
            typeErreur: 'ordre_de_grandeur'
          };
        }
        return {
          correct: false,
          message: 'Ce n est pas la valeur attendue. Vérifiez quelle grandeur multiplie quelle autre.',
          typeErreur: 'methode'
        };
      }
    },

    {
      id: 'eau',
      titre: 'Étape 2 : le volume d eau',
      enonce: function (v) {
        return 'Vous avez prélevé ' + v.volumeProduitML + ' mL de produit concentré. ' +
               'Quel volume d eau complète la préparation ?';
      },
      donnees: function (v) {
        return [
          { libelle: 'Volume final visé', valeur: v.volumeFinal + ' L' },
          { libelle: 'Produit concentré prélevé', valeur: v.volumeProduitML + ' mL' }
        ];
      },
      champ: { libelle: 'Volume d eau à ajouter', unite: 'L', type: 'nombre' },
      aide: 'Le volume final comprend le produit et l eau. L eau ne s ajoute pas ' +
            'au volume visé, elle le complète.',
      verifier: function (reponse, v) {
        var attendu = v.volumeEauL;
        var ecart = Math.abs(reponse - attendu);

        if (ecart <= 0.05) {
          return { correct: true, message: 'Correct : ' + attendu + ' L d eau.' };
        }
        if (Math.abs(reponse - v.volumeFinal) <= 0.05) {
          return {
            correct: false,
            message: 'Vous avez repris le volume final. L eau complète le produit déjà présent, ' +
                     'elle ne s ajoute pas au volume visé.',
            typeErreur: 'methode'
          };
        }
        if (ecart <= 0.3) {
          return {
            correct: false,
            message: 'Vous approchez. Convertissez le volume de produit en litres avant de soustraire.',
            typeErreur: 'precision'
          };
        }
        return {
          correct: false,
          message: 'Ce n est pas la valeur attendue. Le volume d eau est la différence entre ' +
                   'le volume final et le volume de produit.',
          typeErreur: 'methode'
        };
      }
    },

    {
      id: 'verification',
      titre: 'Étape 3 : la vérification',
      enonce: function () {
        return 'Avant utilisation, un contrôle rapide s impose. Quel est le rapport ' +
               'de dilution de votre préparation, autrement dit une part de produit ' +
               'pour combien de parts de solution ?';
      },
      donnees: function (v) {
        return [
          { libelle: 'Titre du produit', valeur: v.titreProduit + ' %' },
          { libelle: 'Concentration obtenue', valeur: v.concentration + ' %' }
        ];
      },
      champ: { libelle: 'Une part de produit pour', unite: 'parts de solution', type: 'nombre' },
      aide: 'Le rapport de dilution se lit directement sur les concentrations : ' +
            'divisez le titre du produit par la concentration visée.',
      verifier: function (reponse, v) {
        var attendu = v.dilution;
        if (Math.abs(reponse - attendu) <= 0.2) {
          return {
            correct: true,
            message: 'Correct : une part de produit pour ' + attendu + ' parts de solution. ' +
                     'Ce repère permet de contrôler une préparation sans recalculer.'
          };
        }
        if (Math.abs(reponse - (attendu - 1)) <= 0.2) {
          return {
            correct: false,
            message: 'Attention à ce que compte le rapport : ici les parts de solution ' +
                     'totale, non les parts d eau ajoutée.',
            typeErreur: 'methode'
          };
        }
        return {
          correct: false,
          message: 'Ce n est pas le rapport attendu. Comparez les deux concentrations.',
          typeErreur: 'methode'
        };
      }
    }

  ],

  reglesBilan: [
    {
      ton: 'positif',
      condition: function (o) {
        var k = Object.keys(o.essaisParEtape);
        return k.length === 3 && k.every(function (id) { return o.essaisParEtape[id] === 1; })
               && Object.keys(o.aidesConsultees).length === 0;
      },
      texte: 'Trois étapes validées du premier coup, sans aide. La méthode de dilution ' +
             'est acquise. Refaites la mission avec d autres valeurs pour la consolider.'
    },
    {
      ton: 'attention',
      condition: function (o) { return (o.erreursParType.unite || 0) >= 1; },
      texte: 'Vous avez commis une erreur d unité. En préparation de solution, c est ' +
             'l erreur la plus lourde de conséquences : un facteur mille sépare le millilitre ' +
             'du litre. Prenez l habitude d écrire l unité à côté de chaque valeur pendant le calcul.'
    },
    {
      ton: 'attention',
      condition: function (o) { return (o.erreursParType.ordre_de_grandeur || 0) >= 1; },
      texte: 'Un de vos résultats était hors d échelle. Avant de calculer, estimez : ' +
             'pour une solution à quelques pour cent, le produit concentré représente ' +
             'toujours une petite fraction du volume total.'
    },
    {
      ton: 'attention',
      condition: function (o) { return (o.erreursParType.precision || 0) >= 2; },
      texte: 'Votre raisonnement est juste mais vos valeurs sont approximatives. ' +
             'Conservez les décimales intermédiaires et n arrondissez qu au résultat final.'
    },
    {
      ton: 'attention',
      condition: function (o) { return (o.erreursParType.methode || 0) >= 1; },
      texte: 'Une de vos réponses portait sur la mauvaise grandeur. Avant de calculer, ' +
             'reformulez ce qui est demandé : le volume de produit, le volume d eau qui ' +
             'le complète et le rapport de dilution sont trois grandeurs distinctes.'
    },
    {
      ton: 'neutre',
      condition: function (o) { return Object.keys(o.aidesConsultees).length >= 2; },
      texte: 'Vous avez consulté au moins deux aides. C est un usage légitime en phase ' +
             'd apprentissage. Tentez la prochaine mission sans y recourir pour mesurer ' +
             'ce qui est réellement acquis.'
    },
    {
      ton: 'positif',
      condition: function (o) {
        var duree = (new Date() - o.debut) / 1000;
        var essais = Object.keys(o.essaisParEtape)
          .reduce(function (s, k) { return s + o.essaisParEtape[k]; }, 0);
        return duree > 150 && essais >= 5 && Object.keys(o.essaisParEtape).length === 3;
      },
      texte: 'Vous avez repris vos calculs plutôt que de tenter des valeurs au hasard, ' +
             'et vous êtes allé au bout. C est la démarche professionnelle attendue.'
    }
  ]
};
