/*
 * scorm-api.js
 * Couche d'accès à l'API SCORM 1.2, utilisable telle quelle.
 *
 * Trois principes de conception :
 *  1. Le simulateur fonctionne hors LMS. Si aucune API n'est trouvée, le
 *     module bascule en mode autonome et continue de tourner. C'est ce qui
 *     permet de développer et de tester sans plateforme.
 *  2. Aucune exception ne remonte à l'appelant. Une plateforme capricieuse
 *     ne doit jamais bloquer l'apprenant.
 *  3. Toute écriture est suivie d'un LMSCommit. Certaines plateformes
 *     perdent les données non commitées à la fermeture de l'onglet.
 */

(function (global) {
  'use strict';

  var API = null;
  var connecte = false;
  var autonome = false;
  var journal = [];

  function trace(message) {
    journal.push(new Date().toISOString().substr(11, 8) + ' ' + message);
    if (global.SCORM_DEBUG) { console.log('[SCORM] ' + message); }
  }

  /* Recherche de l'API dans la fenêtre courante, ses parents et l'ouvreur.
     La profondeur est bornée : certaines plateformes imbriquent le contenu
     dans plusieurs cadres, mais au-delà de dix niveaux il s'agit d'une boucle. */
  function chercherDansFenetre(fenetre, profondeurMax) {
    var n = 0;
    while (fenetre && n < profondeurMax) {
      if (fenetre.API) { return fenetre.API; }
      if (!fenetre.parent || fenetre.parent === fenetre) { return null; }
      fenetre = fenetre.parent;
      n++;
    }
    return null;
  }

  function trouverAPI() {
    var trouve = chercherDansFenetre(global, 10);
    if (!trouve && global.opener && !global.opener.closed) {
      trouve = chercherDansFenetre(global.opener, 10);
    }
    if (!trouve && global.top && global.top.opener && !global.top.opener.closed) {
      trouve = chercherDansFenetre(global.top.opener, 10);
    }
    return trouve;
  }

  var SCORM = {

    /* Ouvre la session. Retourne true si une plateforme répond,
       false si le module tourne en autonome. */
    initialiser: function () {
      try {
        API = trouverAPI();
      } catch (e) {
        API = null;
        trace('recherche de l API interrompue : ' + e.message);
      }
      if (!API) {
        autonome = true;
        trace('aucune API trouvée, mode autonome');
        return false;
      }
      try {
        connecte = (API.LMSInitialize('') === 'true');
        trace('LMSInitialize : ' + connecte);
        if (connecte) {
          this.ecrire('cmi.core.lesson_status', 'incomplete');
          this.valider();
        }
      } catch (e) {
        connecte = false;
        autonome = true;
        trace('LMSInitialize a échoué : ' + e.message);
      }
      return connecte;
    },

    estConnecte: function () { return connecte; },
    estAutonome: function () { return autonome; },

    lire: function (cle) {
      if (!connecte) { return ''; }
      try {
        var v = API.LMSGetValue(cle);
        return (v === null || v === undefined) ? '' : String(v);
      } catch (e) {
        trace('lecture de ' + cle + ' impossible : ' + e.message);
        return '';
      }
    },

    ecrire: function (cle, valeur) {
      if (!connecte) { return false; }
      try {
        return API.LMSSetValue(cle, String(valeur)) === 'true';
      } catch (e) {
        trace('écriture de ' + cle + ' impossible : ' + e.message);
        return false;
      }
    },

    valider: function () {
      if (!connecte) { return false; }
      try { return API.LMSCommit('') === 'true'; }
      catch (e) { trace('commit impossible : ' + e.message); return false; }
    },

    /* Nom de l'apprenant tel que la plateforme le fournit, au format
       « NOM, Prénom ». Renvoyé dans l'ordre naturel, ou une valeur neutre. */
    nomApprenant: function () {
      var brut = this.lire('cmi.core.student_name');
      if (!brut) { return 'Apprenant'; }
      var parts = brut.split(',');
      return parts.length === 2 ? (parts[1].trim() + ' ' + parts[0].trim()) : brut;
    },

    /* Score attendu par la plateforme, lorsqu'elle en impose un. */
    seuilReussite: function (parDefaut) {
      var v = parseFloat(this.lire('cmi.student_data.mastery_score'));
      return isNaN(v) ? parDefaut : v;
    },

    /* Enregistre un score sur 100 et positionne l'état de la leçon. */
    enregistrerScore: function (score, seuil) {
      var s = Math.max(0, Math.min(100, Math.round(score)));
      this.ecrire('cmi.core.score.min', 0);
      this.ecrire('cmi.core.score.max', 100);
      this.ecrire('cmi.core.score.raw', s);
      this.ecrire('cmi.core.lesson_status', s >= seuil ? 'passed' : 'failed');
      this.valider();
      trace('score enregistré : ' + s + ' (seuil ' + seuil + ')');
      return s;
    },

    /* Reprise de session : l'état est sérialisé dans suspend_data.
       Attention, la norme limite ce champ à 4096 caractères. On n'y met
       donc que l'indispensable, jamais l'intégralité de l'état. */
    sauvegarderEtat: function (objet) {
      var json = JSON.stringify(objet);
      if (json.length > 3800) {
        trace('état trop volumineux (' + json.length + ' caractères), sauvegarde réduite');
        json = JSON.stringify({ tronque: true, tentatives: objet.tentatives || 0 });
      }
      this.ecrire('cmi.suspend_data', json);
      this.ecrire('cmi.core.exit', 'suspend');
      this.valider();
    },

    restaurerEtat: function () {
      var json = this.lire('cmi.suspend_data');
      if (!json) { return null; }
      try { return JSON.parse(json); }
      catch (e) { trace('état illisible, ignoré'); return null; }
    },

    /* Ferme proprement la session. Appelé sur beforeunload et à la fin
       du parcours. Idempotent. */
    terminer: function (statutFinal) {
      if (!connecte) { return; }
      try {
        if (statutFinal) { this.ecrire('cmi.core.lesson_status', statutFinal); }
        this.ecrire('cmi.core.session_time', this.dureeSession());
        this.valider();
        API.LMSFinish('');
        connecte = false;
        trace('session close');
      } catch (e) {
        trace('fermeture imparfaite : ' + e.message);
      }
    },

    _debut: new Date(),
    dureeSession: function () {
      var s = Math.floor((new Date() - this._debut) / 1000);
      var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
      function d(n) { return (n < 10 ? '0' : '') + n; }
      return d(h) + ':' + d(m) + ':' + d(r);
    },

    journal: function () { return journal.slice(); }
  };

  /* Fermeture de session à la sortie, quel qu'en soit le motif. */
  global.addEventListener('beforeunload', function () {
    if (connecte) { SCORM.terminer(null); }
  });

  global.SCORM = SCORM;

})(window);
