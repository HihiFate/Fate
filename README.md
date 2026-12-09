# Fate · Carnet de musculation

Fate V1 permet de noter ses séries pendant l’entraînement, de gérer le repos et de suivre ses performances d’une séance à l’autre. L’interface est en français et s’adapte aux écrans de téléphone et d’ordinateur.

## Essayer la V1

Depuis GitHub, choisis **Code → Download ZIP**, décompresse le dossier et ouvre `index.html` dans ton navigateur. Garde les fichiers du projet ensemble. Aucune installation de dépendances n’est nécessaire.

Pour une première séance, sélectionne **Squat**, saisis **20 kg** et **8 répétitions**, puis appuie sur **Valider la série**. Le repos démarre automatiquement. Après ta dernière série, choisis **Terminer la séance** pour ouvrir ton bilan.

## Préparer ma séance

Dans **Séance**, ouvre **Préparer ma séance**, indique ton matériel et choisis 15, 30 ou 45 minutes. Fate propose une liste de mouvements et un nombre indicatif de séries. **Choisir** ouvre le mouvement dans le formulaire. Ajuste tes valeurs, puis appuie sur **Valider la série** pour l’enregistrer.

## Options de séance

| Option | Fonctionnement |
|---|---|
| Exercice | Huit mouvements disponibles : squat, développé couché, rowing haltère, pompes, soulevé de terre, développé épaules, fentes et gainage. |
| Charge | Saisie en kilogrammes, par pas de 0,25 kg. Utilise 0 kg pour un exercice au poids du corps sans charge ajoutée. |
| Mesure | Choisis les répétitions ou la durée de travail en secondes. Le gainage utilise les secondes par défaut. |
| Dernière série | Lorsque tu sélectionnes un exercice déjà pratiqué, Fate reprend sa dernière charge et son nombre de répétitions ou sa durée. Tu peux modifier ces valeurs avant de valider. |
| Repos | Choisis 30, 60, 90 ou 120 secondes. Le minuteur démarre après chaque série et peut aussi être lancé, arrêté ou relancé manuellement. |
| Correction | Utilise **Retirer** pour enlever une série de la séance en cours. Tu peux ensuite la saisir à nouveau. |

## Lire la courbe de progression

Dans **Progression**, choisis une performance. Chaque point représente la meilleure série correspondante d’une séance terminée.

- **Répétitions** — Pour un squat de 8 répétitions, la courbe affiche la charge la plus élevée soulevée sur 8 répétitions à chaque séance. Les séries de 5 répétitions ont leur propre courbe.
- **Durée** — Pour le gainage à 0 kg de charge ajoutée, la courbe affiche la plus longue durée tenue à cette charge lors de chaque séance.

Le carnet compte les séances terminées et affiche un jalon après la première, puis à la dixième. **Partager le bilan** transmet un résumé texte de la dernière séance (date, nombre de séries et d’exercices) via le menu de partage du système ou le copie dans le presse-papiers selon le navigateur.

## Où sont enregistrées les séances ?

Le carnet utilise le stockage local du navigateur sur l’appareil utilisé. Reviens avec le même navigateur et à la même adresse pour retrouver ta séance en cours et ton historique. Effacer les données du site peut supprimer le carnet.

## Refaire une séance

Dans **Progression**, **Refaire cette séance** affiche les séries du dernier bilan dans leur ordre d’origine. **Reprendre** remplit le formulaire. Chaque nouvelle série compte après validation.

## Fae · carnet personnel

Appuie sur la bulle **Fae** en bas de l’écran pour écrire une note privée ou poser une question sur les repas, le sommeil, l’entraînement ou la santé en général. Fais glisser la bulle pour la déplacer. Sa position est mémorisée sur cet appareil. Ferme le carnet pour retrouver ta séance. Les notes et les réponses sont enregistrées dans le navigateur. Tu peux supprimer chaque entrée. Les notes privées fonctionnent hors ligne et ne sont jamais incluses dans les demandes au modèle.

Pour activer les réponses GPT, définis `OPENAI_API_KEY` dans ton environnement et lance `node server.mjs` (Node.js 20+), puis ouvre http://127.0.0.1:8787. **Demander à Fae** transmet à OpenAI la question et jusqu’à deux échanges récents. Les appels utilisent ton quota API. Le modèle par défaut est `gpt-4.1-mini`, configurable via `OPENAI_MODEL`. Le carnet d’entraînement reste indépendant.

## Suite envisagée

Les comptes avec synchronisation entre appareils, les groupes privés et les publications photo font partie des pistes pour les prochaines versions.
