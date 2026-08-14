/*
 * application.js
 * Liaison entre le moteur, l'interface et la couche SCORM.
 * Ce fichier n'a normalement pas à être modifié.
 */

(function () {
  'use strict';

  var scenario = window.SCENARIO;
  var moteur = new Moteur(scenario);
  var seuil = scenario.seuilReussite || 70;

  var el = function (id) { return document.getElementById(id); };

  /* ---------- Initialisation ---------- */

  var connecte = SCORM.initialiser();
  if (connecte) {
    seuil = SCORM.seuilReussite(seuil);
    el('etatScorm').textContent = 'Session enregistrée. Seuil de réussite : ' + seuil + ' sur 100.';
    var etat = SCORM.restaurerEtat();
    if (etat && etat.meilleurScore) {
      el('etatScorm').textContent += ' Meilleur score précédent : ' + etat.meilleurScore + '.';
    }
  } else {
    el('etatScorm').textContent = 'Mode autonome : aucun résultat ne sera transmis à la plateforme.';
    el('etatScorm').className = 'etat autonome';
  }

  el('titre').textContent = scenario.titre;
  el('sousTitre').textContent = scenario.sousTitre || '';
  el('consigne').textContent = scenario.consigne;

  /* ---------- Affichage d'une étape ---------- */

  function afficherProgression() {
    var html = '';
    scenario.etapes.forEach(function (e, i) {
      var classe = i < moteur.etapeCourante ? 'faite'
                 : (i === moteur.etapeCourante ? 'courante' : '');
      html += '<span class="' + classe + '"></span>';
    });
    el('progression').innerHTML = html;
  }

  function afficherDonnees() {
    var etape = moteur.etape();
    if (!etape.donnees) { el('donnees').hidden = true; return; }
    el('donnees').hidden = false;
    var lignes = etape.donnees(moteur.valeurs);
    var html = '<dl>';
    lignes.forEach(function (l) {
      html += '<dt>' + l.libelle + '</dt><dd>' + l.valeur + '</dd>';
    });
    el('donnees').innerHTML = html + '</dl>';
  }

  function afficherEtape() {
    var etape = moteur.etape();
    afficherProgression();
    el('titreEtape').textContent = etape.titre;
    el('enonce').textContent = etape.enonce(moteur.valeurs);
    afficherDonnees();

    var champ = etape.champ || {};
    el('libelleChamp').textContent = champ.libelle || 'Votre réponse';
    el('unite').textContent = champ.unite || '';
    var input = el('reponse');
    input.value = '';
    input.type = champ.type === 'texte' ? 'text' : 'number';
    el('retour').innerHTML = '';
    input.focus();
  }

  /* ---------- Validation ---------- */

  function valider() {
    var input = el('reponse');
    var brut = input.value.trim();
    if (brut === '') {
      el('retour').innerHTML = '<div class="retour aide">Saisissez une valeur avant de valider.</div>';
      return;
    }
    var champ = moteur.etape().champ || {};
    var reponse = champ.type === 'texte' ? brut : parseFloat(brut.replace(',', '.'));

    var r = moteur.valider(reponse);

    if (r.correct) {
      el('retour').innerHTML = '<div class="retour juste">' + r.message + '</div>';
      setTimeout(function () {
        if (moteur.avancer()) { afficherEtape(); } else { afficherBilan(); }
      }, 900);
    } else {
      el('retour').innerHTML = '<div class="retour faux">' + r.message + '</div>';
      input.select();
    }
  }

  /* ---------- Bilan ---------- */

  function afficherBilan() {
    var b = moteur.bilan();

    el('ecranEtape').hidden = true;
    el('ecranBilan').hidden = false;

    el('scoreAffiche').textContent = b.score + ' / 100';
    var reussi = b.score >= seuil;
    el('mention').textContent = reussi
      ? 'Mission réussie.'
      : 'Seuil non atteint (' + seuil + ' requis). Recommencez avec de nouvelles valeurs.';
    el('mention').className = 'mention ' + (reussi ? 'reussi' : 'echoue');

    var html = '';
    b.constats.forEach(function (c) {
      html += '<div class="constat ' + c.ton + '">' + c.texte + '</div>';
    });
    el('constats').innerHTML = html;

    var minutes = Math.floor(b.dureeSecondes / 60);
    var secondes = b.dureeSecondes % 60;
    el('recap').innerHTML =
      '<tr><td>Étapes traitées</td><td>' + b.etapesTraitees + ' sur ' + b.etapesTotal + '</td></tr>' +
      '<tr><td>Essais au total</td><td>' + b.essaisTotal + '</td></tr>' +
      '<tr><td>Aides consultées</td><td>' + b.aidesTotal + '</td></tr>' +
      '<tr><td>Durée</td><td>' + minutes + ' min ' + secondes + ' s</td></tr>' +
      '<tr><td>Référence de la tentative</td><td>' + b.graine + '</td></tr>';

    if (SCORM.estConnecte()) {
      SCORM.enregistrerScore(b.score, seuil);
      var precedent = SCORM.restaurerEtat() || {};
      var meilleur = Math.max(b.score, precedent.meilleurScore || 0);
      SCORM.sauvegarderEtat({
        meilleurScore: meilleur,
        tentatives: (precedent.tentatives || 0) + 1,
        derniereGraine: b.graine
      });
      el('etatScorm').textContent = 'Résultat transmis à la plateforme : ' + b.score + ' sur 100.';
    }
  }

  /* ---------- Événements ---------- */

  el('btnDemarrer').addEventListener('click', function () {
    moteur.tirerValeurs();
    el('ecranAccueil').hidden = true;
    el('ecranEtape').hidden = false;
    afficherEtape();
  });

  el('btnValider').addEventListener('click', valider);

  el('reponse').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); valider(); }
  });

  el('btnAide').addEventListener('click', function () {
    moteur.noterAide();
    var aide = moteur.etape().aide || 'Aucune aide disponible pour cette étape.';
    el('retour').innerHTML = '<div class="retour aide">' + aide + '</div>';
  });

  el('btnRecommencer').addEventListener('click', function () {
    moteur.recommencer();
    el('ecranBilan').hidden = true;
    el('ecranEtape').hidden = false;
    afficherEtape();
  });

})();
