# Ocarina Studio

Site perso pour apprendre et pratiquer l'ocarina STL 12 trous en Do.

En ligne : https://naomao.github.io/ocarina-studio

## Organisation

- `index.html`, `style.css` : la page et son style.
- `js/app.js` : navigation entre les pages (Bibliothèque, Ajouter, Doigtés, page d'une chanson).
- `js/notes.js` : la table des 21 doigtés, vérifiée à l'accordeur.
- `js/notation.js` : conversions vers le solfège, les lettres et les chiffres STL.
- `js/partition.js` : lecture des partitions ABC (avec abcjs).
- `js/lecteur.js` : écoute et métronome.
- `js/stockage.js` : bibliothèque gardée dans le navigateur, export / import.
- `js/chansons-domaine-public.js` : chansons de départ (domaine public uniquement : le dépôt est public).
- `vendor/` : abcjs (licence MIT).

## Mettre à jour la version

Après chaque modification, lancer `python3 outils/version.py <numéro>` (numéro suivant)
pour que les navigateurs rechargent les nouveaux fichiers.
