# Pourquoi ce gabarit est fait ainsi

Notes de conception, pour qui voudrait adapter le moteur plutôt que seulement le scénario.

## Le tirage aléatoire n'est pas un gadget

Un exercice à valeurs fixes s'apprend par coeur dès la deuxième tentative. L'apprenant retient le résultat, pas la méthode, et le formateur ne peut plus distinguer celui qui sait de celui qui se souvient.

Le tirage impose de refaire le raisonnement à chaque fois. C'est ce qui autorise les tentatives illimitées : elles deviennent un entraînement plutôt qu'une loterie.

Contrepartie : **toutes les combinaisons doivent avoir un sens métier**. C'est le vrai travail de conception. Une plage mal bornée produit tôt ou tard une situation absurde, et l'apprenant qui la rencontre perd confiance dans l'outil.

## Les portes de validation plutôt que le questionnaire

Dans un questionnaire, l'apprenant répond à tout puis découvre ses erreurs. Dans un simulateur à portes, il ne passe l'étape que lorsqu'il a trouvé.

Ce choix a trois conséquences :

- l'erreur est corrigée immédiatement, avant qu'elle ne contamine les étapes suivantes ;
- la progression suit l'ordre réel du geste professionnel ;
- le nombre d'essais devient une donnée d'observation, ce qui alimente le bilan.

Il impose en revanche des retours utiles à chaque essai. Une porte qui répond « faux » sans expliquer devient un mur.

## Les tolérances graduées

Trois niveaux d'écart, trois réponses différentes :

| Écart | Interprétation | Retour |
|---|---|---|
| Dans la tolérance | La méthode est acquise | Validation |
| Proche | Erreur d'arrondi ou de conversion | Orienter vers la précision |
| Erreur typique identifiée | Confusion connue de la matière | Nommer la confusion |
| Hors d'échelle | Erreur de relation ou d'unité | Renvoyer à l'estimation préalable |

La ligne qui compte est la troisième. **Anticiper les erreurs typiques de sa matière** transforme un exercice en outil de diagnostic. C'est un travail de didacticien, pas de développeur, et c'est pourquoi il est confié au scénario.

## Le score punit l'essai, pas l'échec

Deux principes opposés :

- récompenser la justesse du premier coup, sinon le simulateur n'évalue rien ;
- ne pas décourager celui qui persévère, sinon il abandonne au troisième essai.

D'où le plancher à 40 % par étape validée. Un apprenant qui a lutté sur les trois étapes et fini obtient un score médiocre mais non nul, ce qui reste cohérent avec le message du bilan : vous êtes allé au bout, voici ce qu'il faut travailler.

Le seuil de réussite est distinct du score : à 70, l'apprenant qui a hésité une fois passe, celui qui a tâtonné partout ne passe pas.

## Le bilan comportemental, ou pourquoi ce n'est pas un test

Deux apprenants obtiennent 80 sur 100. Le premier s'est trompé d'unité une fois, le second a tâtonné sur l'ordre de grandeur. Le même score, deux problèmes sans rapport, deux remédiations différentes.

Un test ne peut pas faire cette distinction, parce qu'il n'observe que la réponse finale. Le simulateur observe la trajectoire : combien d'essais, sur quelle étape, avec quel type d'écart, avec ou sans aide.

Le bilan ne répète donc jamais le score. Il dit ce que la manière de faire révèle, et ce qu'il faut travailler.

## Le mode autonome

Le simulateur fonctionne sans plateforme, et le dit à l'apprenant.

Cette décision technique a des effets pédagogiques : le formateur peut tester avant d'importer, l'apprenant peut s'entraîner depuis un fichier local en cas de coupure, et le développement ne dépend pas d'un accès administrateur à la plateforme.

## La reproductibilité

Chaque tentative affiche sa graine. Ce détail règle une situation qui finit toujours par se produire : un apprenant conteste son résultat.

Sans graine, la discussion est insoluble puisque les valeurs ont changé. Avec elle, le formateur rejoue la mission exacte et la conversation porte sur le raisonnement, pas sur la bonne foi.

## Ce que le gabarit ne fait pas, délibérément

**Aucune donnée ne sort de la plateforme.** Pas de service externe, pas de traçage fin, pas d'analyse comportementale conservée ailleurs que dans le carnet de notes. En contexte de formation initiale, avec des apprenants souvent mineurs, c'est la position la plus simple à tenir.

**Pas de séquencement complexe.** SCORM 2004 permettrait d'imposer des parcours conditionnels entre modules. Un simulateur n'en a pas besoin, et la complexité se paierait en incompatibilités.

**Pas de génération automatique de scénarios.** L'anticipation des erreurs typiques d'une matière est le coeur du travail pédagogique. L'automatiser reviendrait à produire des tolérances plausibles mais fausses, ce qui est pire qu'une absence de retour.
