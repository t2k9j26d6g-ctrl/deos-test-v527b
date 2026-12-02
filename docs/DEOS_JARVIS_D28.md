# DEOS–Jarvis : première livraison D28 TEST

## Utilisation

Ouvrir **CODIR & Jarvis** dans la barre latérale de DEOS TEST.

1. **Préparer le CODIR** : choisir les décisions à prendre, actions en retard ou projets rouges, ajouter si besoin un sujet libre, renseigner la date et créer la préparation. La réunion est enregistrée dans l’Agenda existant ; son dossier peut être téléchargé au format texte.
2. **Arbitrages** : renseigner la question, les faits et sources, les hypothèses, les options et effets attendus. Rattacher le sujet à un dossier et à un projet. Examiner les questions proposées sous les angles exploitation, finance, RH/prévention, qualité et contradiction. Enregistrer la préparation ne prend aucune décision. La validation explicite enregistre le choix dans la rubrique Décisions.
3. **Notes et décisions** : conserver les notes, puis utiliser une ligne par décision ou action. Les notes libres restent dans le compte rendu. Prévisualiser, vérifier et cocher la validation avant intégration. Le compte rendu reste un brouillon modifiable dans Documents.
4. **Brief Jarvis** : lire les retards, décisions à arbitrer et rendez-vous présents dans DEOS. Une lecture vocale française est proposée uniquement si le navigateur la prend en charge et sur clic de l’utilisateur.

### Format des notes

```text
Décision : [titre] | Responsable : [nom] | Revoir le : AAAA-MM-JJ
Action : [travail] | Responsable : [nom] | Échéance : AAAA-MM-JJ | Décision : [titre exact facultatif]
```

Les champs non convenus peuvent être omis : ils restent vides et sont signalés à la prévisualisation. Aucune personne ni échéance n’est déduite. Si une décision sélectionnée à l’ordre du jour porte exactement le titre saisi, sa fiche est mise à jour plutôt que dupliquée. Les actions peuvent lui être reliées explicitement. Les liens sont également inscrits dans les dossiers et projets concernés.

## Périmètre et conservation

- Ajout dans le dépôt TEST uniquement. Aucun changement dans le dépôt PROD.
- Collections existantes : agenda, meetingPreparations, decisions, actions, documents, projets et dossiers. Pas de base parallèle Jarvis.
- Les écritures du parcours sont atomiques dans la copie IndexedDB TEST. L’état applicatif ne change qu’après confirmation de l’enregistrement.
- La sauvegarde DEOS reprend les réunions, arbitrages, décisions et actions.
- Comme la version TEST précédente, cette copie reste propre au navigateur. Les nouvelles saisies TEST ne sont pas synchronisées entre appareils.
- Les dates sont validées, les lignes ambiguës restent signalées, les titres de décisions en double sont refusés et une réunion déjà intégrée ne peut pas être intégrée une seconde fois.

## État du projet complet

Cette livraison réalise le circuit **dossier → arbitrage → réunion → décision → actions → suivi**, avec préparation guidée et briefing déterministe. Elle ne contient pas encore d’analyse générative, de compréhension libre des notes, de lecture Gmail, de micro ou d’écoute permanente. La lecture vocale dépend du navigateur et n’est pas garantie sur chaque appareil.

### Suite prévue

1. Connexion IA côté serveur, sans clé secrète dans le navigateur : analyse contradictoire sourcée, synthèse et propositions à valider.
2. Alimentation contrôlée à partir des sources autorisées et du briefing existant, avec dates de mise à jour et indication des accès manquants.
3. Commande au micro selon le support du navigateur ; étude séparée du déclenchement permanent sur iPhone.
4. Synchronisation des nouveaux parcours avant tout passage en PROD, puis validation sur PC et iPad.

## Validation

`npm ci --ignore-scripts && npm test`

Les tests existants de migration, démarrage, conservation des archives et isolation sont conservés. Les tests Jarvis couvrent les calculs de briefing, dates impossibles, validation humaine, absence d’invention, références réciproques, sauvegarde native, absence de doublons et absence de mutation de la source en cas d’erreur. Le parcours de création d’une réunion, extraction structurée, intégration et ouverture du compte rendu a également été parcouru dans un navigateur sur des données de test.

## D28.1 — Rappel COMDIR MED dans DEOS ouvert

Le cockpit et l’espace CODIR & Jarvis affichent le prochain COMDIR MED de l’agenda chargé. La veille à 10 h Europe/Paris, le rappel devient « À remplir » et reste présent après la réunion jusqu’au clic « Tableau rempli · marquer comme traité ». Vérification toutes les 30 secondes et au retour dans l’application. Aucun service d’arrière-plan, tâche ChatGPT, notification système ou écriture dans Google Sheets.

La carte donne le lien régional, les bornes de la semaine ISO S-1 et les instances sociales repérées dans l’agenda (programmation seule, sans déduire leur tenue ou leurs conclusions). L’IPO bench reste explicitement à compléter ; aucun accès Gmail n’est ajouté. Le traitement est enregistré dans meetingPreparations et les sauvegardes TEST existantes. Un report de date/heure déclenche un nouveau rappel. Une annulation ou suppression n’est prise en compte qu’après actualisation des données d’agenda. La dernière synchronisation connue est affichée ; ce module ne crée pas une nouvelle connexion Google.

### Correctif présentation et commandes Jarvis

La carte COMDIR privilégie la prochaine réunion et conserve les rappels passés dans un historique replié, du plus récent au plus ancien. Les dates sont lisibles en français, les données sociales et l’IPO sont séparées en deux panneaux. Aucun rappel ancien n’est supprimé ou marqué traité automatiquement.

Les commandes Jarvis sont liées directement aux boutons après chaque rendu, y compris les boutons créés dans la prévisualisation des notes. Elles ne dépendent plus de la propagation des clics jusqu’au document. Le test d’interface inclut désormais un conteneur qui arrête cette propagation et vérifie le parcours complet, la validation obligatoire et l’enregistrement des liens. Le traitement COMDIR intercepte le clic avant les gestionnaires de conteneur.

## D28.2 — Copie TEST non préparée et navigation Jarvis

Cause reproduite : le démarrage laisse volontairement `#app` en `inert` lorsque la copie isolée n’est pas encore prête (appareil sans cache source, import non réalisé ou non terminé). Les boutons dessinés dans cette zone ne reçoivent aucun clic. Les tests précédents amorçaient une source complète et passaient à côté du cas.

Jarvis est désormais consultable dans ce cas, avec un bandeau explicite de lecture seule. Les commandes d’écriture et le traitement des rappels sont désactivés ; le pont de sauvegarde refuse toujours les écritures si `DeosTest.ready()` est faux. Une commande permet de relancer la préparation de la source avec la connexion DEOS existante ; sans connexion/source exploitable, elle affiche l’information manquante sans fabriquer une copie vide. Les autres vues conservent le verrou de démarrage tant que la copie n’est pas prête. Une copie prête conserve le parcours d’enregistrement existant.

Le test `jarvis-pending.test.cjs` démarre l’application sans source, reproduit le verrou, vérifie les quatre onglets, les boutons d’écriture désactivés, le verrou des autres vues et le refus de créer une fausse copie vide. Le diagnostic optionnel `?jarvisDiagnostic=1` ne fonctionne qu’en TEST et n’enregistre/transmet aucune donnée ; il permet de voir les cibles de clic et erreurs JavaScript.

### Visibilité du changement d’onglet

Dans l’espace Jarvis, le bloc COMDIR commun est désormais replié au-dessus de la navigation. Le panneau de l’onglet suit immédiatement les quatre boutons ; le clic replace la navigation en haut de la zone visible. Le cockpit conserve la carte COMDIR détaillée. Cette correction évite qu’un changement de vue soit masqué sous des blocs identiques et hors écran. Elle ne modifie ni les données ni les conditions d’enregistrement.
