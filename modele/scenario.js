/*
 * scenario.js
 * LE SEUL FICHIER À MODIFIER pour créer un nouveau simulateur.
 *
 * Tout ce qui relève du métier se déclare ici : la situation, les valeurs
 * tirées au sort, les étapes, les tolérances, les aides et les règles du
 * bilan. Le moteur et la couche SCORM ne changent pas.
 *
 * Ce fichier est un gabarit vide commenté. Un exemple complet et
 * fonctionnel se trouve dans le dossier exemple/.
 */

window.SCENARIO = {

  /* ---------- Identification ---------- */

  titre: '[Titre de la mission, formulé du point de vue de l apprenant]',
  sousTitre: '[Module ou objectif spécifique de rattachement]',
  consigne: '[Ce que l apprenant doit accomplir, en deux ou trois phrases. ' +
            'Formuler une situation professionnelle, pas un énoncé d exercice.]',

  seuilReussite: 70,   // score minimal, sur 100, si la plateforme n en impose pas

  /* ---------- Valeurs tirées au sort ----------
     Elles changent à chaque tentative. C est ce qui rend le simulateur
     rejouable : l apprenant ne peut pas mémoriser un résultat, il doit
     refaire le raisonnement.

     type 'nombre' : min, max, pas
     type 'liste'  : valeurs (le tirage en choisit une)                     */

  variables: {
    valeurA: { type: 'nombre', min: 10, max: 90, pas: 5 },
    valeurB: { type: 'nombre', min: 1, max: 9, pas: 0.5 },
    contexte: { type: 'liste', valeurs: ['[cas 1]', '[cas 2]', '[cas 3]'] }
  },

  /* ---------- Valeurs calculées (facultatif) ----------
     Pour les grandeurs dérivées des valeurs tirées : la réponse attendue,
     une valeur intermédiaire, un seuil dépendant du contexte.              */

  calculs: function (v) {
    return {
      resultatAttendu: Math.round(v.valeurA * v.valeurB * 100) / 100
    };
  },

  /* ---------- Étapes ----------
     Chaque étape est une porte : l apprenant ne passe à la suivante que
     lorsque sa réponse entre dans la tolérance. Le nombre d essais est
     libre, mais chaque essai pèse sur le score.

     verifier() renvoie :
       correct    : booléen
       message    : retour affiché à l apprenant
       typeErreur : étiquette libre, utilisée par les règles du bilan       */

  etapes: [
    {
      id: 'etape1',
      titre: '[Titre court de l étape]',
      enonce: function (v) {
        return '[Énoncé utilisant les valeurs tirées, par exemple : ' +
               'la valeur relevée est de ' + v.valeurA + ' unités.]';
      },
      champ: { libelle: '[Ce qui est demandé]', unite: '[unité]', type: 'nombre' },
      aide: '[Indice qui oriente sans donner la réponse. Rappeler une méthode, ' +
            'pas un résultat.]',
      verifier: function (reponse, v) {
        var attendu = v.resultatAttendu;
        var tolerance = attendu * 0.05;        // 5 pour cent
        var ecart = Math.abs(reponse - attendu);

        if (ecart <= tolerance) {
          return { correct: true, message: 'Valeur correcte.' };
        }
        if (ecart <= tolerance * 3) {
          return {
            correct: false,
            message: 'Vous approchez. Vérifiez votre arrondi ou vos unités.',
            typeErreur: 'precision'
          };
        }
        if (reponse > attendu * 5 || reponse < attendu / 5) {
          return {
            correct: false,
            message: 'L ordre de grandeur ne correspond pas. Reprenez la relation entre les grandeurs.',
            typeErreur: 'ordre_de_grandeur'
          };
        }
        return {
          correct: false,
          message: 'Ce n est pas la valeur attendue. Reprenez le calcul pas à pas.',
          typeErreur: 'methode'
        };
      }
    }

    /* Dupliquer le bloc ci-dessus pour chaque étape.
       Trois à six étapes constituent un bon format : en deçà, le simulateur
       ne se distingue pas d une question de test ; au-delà, l apprenant
       décroche avant la fin.                                                */
  ],

  /* ---------- Règles du bilan ----------
     Elles observent la MANIÈRE de faire, pas seulement le résultat. C est
     ce qui distingue un simulateur d un test auto-corrigé.

     condition(observations, valeurs) renvoie un booléen.
     observations contient :
       essaisParEtape    { idEtape: nombre }
       aidesConsultees   { idEtape: nombre }
       erreursParType    { typeErreur: nombre }
       ordreEtapes       [ idEtape, ... ]
       debut             Date                                               */

  reglesBilan: [
    {
      ton: 'positif',
      condition: function (o) {
        var etapes = Object.keys(o.essaisParEtape);
        return etapes.length > 0 && etapes.every(function (k) {
          return o.essaisParEtape[k] === 1;
        });
      },
      texte: 'Vous avez validé chaque étape du premier coup. La méthode est acquise, ' +
             'refaites la mission avec d autres valeurs pour confirmer.'
    },
    {
      ton: 'attention',
      condition: function (o) {
        return (o.erreursParType.ordre_de_grandeur || 0) >= 2;
      },
      texte: 'Vos écarts portent sur l ordre de grandeur, pas sur le calcul. ' +
             'Avant de calculer, estimez le résultat attendu : cela vous alertera ' +
             'sur une erreur de conversion ou de relation.'
    },
    {
      ton: 'attention',
      condition: function (o) {
        return (o.erreursParType.precision || 0) >= 2;
      },
      texte: 'Votre raisonnement est juste, vos valeurs sont approximatives. ' +
             'Conservez les décimales intermédiaires et n arrondissez qu au résultat final.'
    },
    {
      ton: 'attention',
      condition: function (o) {
        return (o.erreursParType.methode || 0) >= 1;
      },
      texte: '[Constat sur une erreur de méthode : rappeler la distinction entre les ' +
             'grandeurs ou les étapes que l apprenant a confondues.]'
    },
    {
      ton: 'neutre',
      condition: function (o) {
        var aides = Object.keys(o.aidesConsultees).length;
        return aides >= 2;
      },
      texte: 'Vous avez consulté plusieurs aides. C est un usage légitime, ' +
             'mais tentez la prochaine mission sans y recourir pour mesurer ' +
             'ce qui est réellement acquis.'
    },
    {
      ton: 'positif',
      condition: function (o) {
        var duree = (new Date() - o.debut) / 1000;
        var essais = Object.keys(o.essaisParEtape)
          .reduce(function (s, k) { return s + o.essaisParEtape[k]; }, 0);
        return duree > 180 && essais > 4;
      },
      texte: 'Vous avez pris le temps de reprendre vos calculs plutôt que de tenter ' +
             'des valeurs au hasard. C est la bonne démarche professionnelle.'
    }
  ]
};
