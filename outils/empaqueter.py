#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
empaqueter.py
Fabrique le paquet SCORM (.zip) importable dans une plateforme Moodle,
après vérification du dossier source.

Usage :
    python empaqueter.py exemple
    python empaqueter.py modele --sortie mon-simulateur.zip

Le script refuse d'empaqueter un dossier incomplet. C'est volontaire :
un paquet SCORM invalide produit sur la plateforme un message d'erreur
laconique qui fait perdre plus de temps que ce contrôle.
"""

import argparse
import os
import sys
import zipfile
import xml.etree.ElementTree as ET

FICHIERS_REQUIS = [
    'imsmanifest.xml',
    'index.html',
    'styles.css',
    'scorm-api.js',
    'moteur.js',
    'scenario.js',
    'application.js',
]

NS = {'ims': 'http://www.imsproject.org/xsd/imscp_rootv1p1p2'}


def erreur(message):
    print('ERREUR : ' + message, file=sys.stderr)
    sys.exit(1)


def verifier(dossier):
    """Contrôle la présence des fichiers et la cohérence du manifeste."""
    problemes = []

    for nom in FICHIERS_REQUIS:
        if not os.path.isfile(os.path.join(dossier, nom)):
            problemes.append('fichier manquant : ' + nom)

    manifeste = os.path.join(dossier, 'imsmanifest.xml')
    if os.path.isfile(manifeste):
        try:
            arbre = ET.parse(manifeste)
        except ET.ParseError as e:
            problemes.append('imsmanifest.xml illisible : %s' % e)
            arbre = None

        if arbre is not None:
            racine = arbre.getroot()

            # Chaque fichier déclaré doit exister
            declares = [f.get('href') for f in racine.iter('{%s}file' % NS['ims'])]
            if not declares:
                declares = [f.get('href') for f in racine.iter('file')]
            for href in declares:
                if href and not os.path.isfile(os.path.join(dossier, href)):
                    problemes.append('déclaré au manifeste mais absent : ' + href)

            # Chaque fichier présent doit être déclaré, sinon il ne sera pas servi
            for nom in FICHIERS_REQUIS:
                if nom != 'imsmanifest.xml' and nom not in declares:
                    problemes.append('présent mais non déclaré au manifeste : ' + nom)

            # Un identifiant laissé au gabarit passe inaperçu jusqu'au conflit
            if racine.get('identifier', '').endswith('MODELE-001'):
                problemes.append(
                    "l'identifiant du manifeste est resté celui du gabarit "
                    "(SIM-MODELE-001). Donnez-lui une valeur unique.")

            # Cohérence entre le seuil du manifeste et celui du scénario
            seuils = [e.text for e in racine.iter() if e.tag.endswith('masteryscore')]
            if seuils:
                try:
                    seuil_manifeste = int(seuils[0])
                except (TypeError, ValueError):
                    seuil_manifeste = None
                if seuil_manifeste is not None:
                    chemin = os.path.join(dossier, 'scenario.js')
                    if os.path.isfile(chemin):
                        with open(chemin, encoding='utf-8') as f:
                            contenu = f.read()
                        import re
                        m = re.search(r'seuilReussite\s*:\s*(\d+)', contenu)
                        if m and int(m.group(1)) != seuil_manifeste:
                            problemes.append(
                                'seuil incohérent : %s dans le manifeste, %s dans scenario.js'
                                % (seuil_manifeste, m.group(1)))

    # Un gabarit non personnalisé produit un simulateur inutilisable
    chemin = os.path.join(dossier, 'scenario.js')
    if os.path.isfile(chemin):
        with open(chemin, encoding='utf-8') as f:
            contenu = f.read()
        if '[Titre de la mission' in contenu:
            problemes.append(
                'scenario.js est encore le gabarit vide : les libellés entre '
                'crochets doivent être remplacés.')

    return problemes


def empaqueter(dossier, sortie):
    with zipfile.ZipFile(sortie, 'w', zipfile.ZIP_DEFLATED) as zf:
        for racine, _, fichiers in os.walk(dossier):
            for nom in fichiers:
                if nom.startswith('.'):
                    continue
                chemin = os.path.join(racine, nom)
                # Les chemins sont relatifs à la racine du paquet : le
                # manifeste doit se trouver à la racine du zip, jamais
                # dans un sous-dossier.
                interne = os.path.relpath(chemin, dossier).replace(os.sep, '/')
                zf.write(chemin, interne)
    return sortie


def main():
    ap = argparse.ArgumentParser(description='Fabrique un paquet SCORM 1.2.')
    ap.add_argument('dossier', help='dossier source (modele ou exemple)')
    ap.add_argument('--sortie', help='nom du fichier zip produit')
    ap.add_argument('--forcer', action='store_true',
                    help='empaqueter malgré les avertissements')
    args = ap.parse_args()

    if not os.path.isdir(args.dossier):
        erreur('dossier introuvable : ' + args.dossier)

    problemes = verifier(args.dossier)
    if problemes:
        print('Contrôle du dossier %s :' % args.dossier)
        for p in problemes:
            print('  - ' + p)
        if not args.forcer:
            erreur('empaquetage interrompu. Corrigez, ou relancez avec --forcer.')
        print('Avertissements ignorés (--forcer).')
    else:
        print('Contrôle du dossier %s : conforme.' % args.dossier)

    sortie = args.sortie or (os.path.basename(os.path.normpath(args.dossier)) + '-scorm.zip')
    empaqueter(args.dossier, sortie)

    taille = os.path.getsize(sortie) / 1024
    print('Paquet produit : %s (%.1f Ko)' % (sortie, taille))
    print('Import : Ajouter une activité > Paquetage SCORM > déposer ce fichier.')


if __name__ == '__main__':
    main()
