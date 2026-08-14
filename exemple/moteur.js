/*
 * moteur.js
 * Moteur générique de simulateur : tirage des valeurs, portes de validation,
 * observation du comportement, bilan personnalisé, score.
 *
 * Ce fichier ne connaît rien du métier. Tout ce qui est disciplinaire se
 * déclare dans scenario.js. C'est cette séparation qui rend le gabarit
 * réutilisable d'une filière à l'autre.
 */

(function (global) {
  'use strict';

  /* ---------- Tirage reproductible ---------------------------------------
     Un générateur à graine permet de rejouer exactement une tentative, ce
     qui est indispensable pour reproduire le cas d'un apprenant qui
     conteste son résultat. La graine est conservée dans le bilan. */

  function Aleatoire(graine) {
    this.etat = graine >>> 0 || (Date.now() >>> 0);
  }
  Aleatoire.prototype.suivant = function () {
    this.etat ^= this.etat << 13; this.etat >>>= 0;
    this.etat ^= this.etat >>> 17;
    this.etat ^= this.etat << 5;  this.etat >>>= 0;
    return this.etat / 4294967296;
  };
  Aleatoire.prototype.entre = function (min, max, pas) {
    var p = pas || 1;
    var n = Math.floor(this.suivant() * ((max - min) / p + 1));
    return Math.round((min + n * p) * 1e6) / 1e6;
  };
  Aleatoire.prototype.parmi = function (liste) {
    return liste[Math.floor(this.suivant() * liste.length)];
  };

  /* ---------- Moteur ------------------------------------------------------ */

  function Moteur(scenario) {
    this.scenario = scenario;
    this.etapeCourante = 0;
    this.graine = Date.now() >>> 0;
    this.alea = new Aleatoire(this.graine);
    this.valeurs = {};
    this.observations = {
      debut: new Date(),
      essaisParEtape: {},
      aidesConsultees: {},
      erreursParType: {},
      ordreEtapes: []
    };
    this.termine = false;
  }

  /* Tire les valeurs de la mission. Appelé à chaque nouvelle tentative :
     c'est ce qui empêche l'apprentissage par coeur du résultat. */
  Moteur.prototype.tirerValeurs = function () {
    var self = this;
    this.valeurs = {};
    Object.keys(this.scenario.variables).forEach(function (nom) {
      var d = self.scenario.variables[nom];
      if (d.type === 'liste') {
        self.valeurs[nom] = self.alea.parmi(d.valeurs);
      } else {
        self.valeurs[nom] = self.alea.entre(d.min, d.max, d.pas);
      }
    });
    if (typeof this.scenario.calculs === 'function') {
      var derives = this.scenario.calculs(this.valeurs);
      Object.keys(derives).forEach(function (k) { self.valeurs[k] = derives[k]; });
    }
    return this.valeurs;
  };

  Moteur.prototype.etape = function () {
    return this.scenario.etapes[this.etapeCourante];
  };

  /* Porte de validation : l'apprenant ne passe à l'étape suivante que si sa
     réponse est dans la tolérance. Le nombre d'essais est libre, mais chaque
     essai est compté et pèse sur le score final. */
  Moteur.prototype.valider = function (reponse) {
    var etape = this.etape();
    var id = etape.id;

    this.observations.essaisParEtape[id] = (this.observations.essaisParEtape[id] || 0) + 1;
    if (this.observations.ordreEtapes.indexOf(id) === -1) {
      this.observations.ordreEtapes.push(id);
    }

    var resultat = etape.verifier(reponse, this.valeurs);

    if (!resultat.correct && resultat.typeErreur) {
      var t = resultat.typeErreur;
      this.observations.erreursParType[t] = (this.observations.erreursParType[t] || 0) + 1;
    }

    return resultat;
  };

  Moteur.prototype.avancer = function () {
    if (this.etapeCourante < this.scenario.etapes.length - 1) {
      this.etapeCourante++;
      return true;
    }
    this.termine = true;
    return false;
  };

  Moteur.prototype.noterAide = function () {
    var id = this.etape().id;
    this.observations.aidesConsultees[id] = (this.observations.aidesConsultees[id] || 0) + 1;
  };

  /* ---------- Score -------------------------------------------------------
     Le score ne récompense pas la vitesse mais l'économie de moyens : un
     apprenant qui trouve du premier coup sans aide obtient le maximum ; les
     essais supplémentaires et les aides coûtent, sans jamais faire chuter
     sous un plancher. Un apprenant qui persévère et termine ne repart pas
     avec zéro. */

  Moteur.prototype.score = function () {
    var self = this;
    var etapes = this.scenario.etapes;
    var pointsParEtape = 100 / etapes.length;
    var total = 0;

    etapes.forEach(function (e) {
      var essais = self.observations.essaisParEtape[e.id] || 0;
      var aides = self.observations.aidesConsultees[e.id] || 0;
      if (essais === 0) { return; }
      var part = 1;
      if (essais > 1) { part -= Math.min(0.5, (essais - 1) * 0.15); }
      if (aides > 0) { part -= Math.min(0.2, aides * 0.1); }
      total += pointsParEtape * Math.max(0.4, part);
    });

    return Math.round(total);
  };

  /* ---------- Bilan comportemental ---------------------------------------
     Le bilan ne répète pas le score : il dit à l'apprenant ce que sa manière
     de faire révèle. C'est la partie qui distingue un simulateur d'un test.
     Les règles sont déclarées dans le scénario, le moteur les évalue. */

  Moteur.prototype.bilan = function () {
    var self = this;
    var constats = [];

    (this.scenario.reglesBilan || []).forEach(function (regle) {
      if (regle.condition(self.observations, self.valeurs)) {
        constats.push({ ton: regle.ton || 'neutre', texte: regle.texte });
      }
    });

    var essaisTotal = Object.keys(this.observations.essaisParEtape)
      .reduce(function (s, k) { return s + self.observations.essaisParEtape[k]; }, 0);
    var aidesTotal = Object.keys(this.observations.aidesConsultees)
      .reduce(function (s, k) { return s + self.observations.aidesConsultees[k]; }, 0);

    return {
      score: this.score(),
      graine: this.graine,
      etapesTraitees: this.observations.ordreEtapes.length,
      etapesTotal: this.scenario.etapes.length,
      essaisTotal: essaisTotal,
      aidesTotal: aidesTotal,
      dureeSecondes: Math.round((new Date() - this.observations.debut) / 1000),
      constats: constats
    };
  };

  /* Nouvelle tentative : nouvelle graine, nouvelles valeurs, observations
     remises à zéro. La meilleure tentative est retenue côté plateforme. */
  Moteur.prototype.recommencer = function () {
    this.graine = (Date.now() ^ (Math.random() * 4294967296)) >>> 0;
    this.alea = new Aleatoire(this.graine);
    this.etapeCourante = 0;
    this.termine = false;
    this.observations = {
      debut: new Date(),
      essaisParEtape: {},
      aidesConsultees: {},
      erreursParType: {},
      ordreEtapes: []
    };
    this.tirerValeurs();
  };

  global.Moteur = Moteur;
  global.Aleatoire = Aleatoire;

})(window);
