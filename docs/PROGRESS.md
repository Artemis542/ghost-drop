# Ghost Drop · Journal de vérification

## Initialisation de la continuité

v0.1.0 · npm test réussi, un seul retrait sur six demandes concurrentes et révocation contrôlée. BASE=http://127.0.0.1:3181 python3 tests/browser.py réussi sur Chromium, fichiers multiples, mauvais puis bon mot de passe et lecture unique. Tests WebRTC, expiration chronométrée et audit externe non exécutés. Le parcours WebRTC reste à construire.

Les sept skills, les documents de continuité et le contrôle documentaire ont été intégrés. Aucun changement fonctionnel dans ce lot documentaire.

## Format des prochaines entrées

Révision et lot | objectif | changements | commandes et résultats | contrôles non exécutés | risques | décision et prochaine action. Ajouter une entrée par lot, sans effacer les échecs précédents.
Contrôle documentaire local réussi avec python3 scripts/check_docs.py.

## Démo publique · Sites v1
Base GitHub 2c11c00. Activation du Worker avec D1 et R2, avertissement pour données fictives, liens dans les deux README. Publication distincte de Ghost Beam. Tests serveur local et Worker réussis. La page HTTPS anonyme est identique au build. Essai public sur trois retraits simultanés, une réponse 200 et deux 410. Révocation puis refus vérifiés. Deux profils Chromium avec transport HTTPS validé par le magasin système (certificat du réseau Cloud non reconnu directement par Chromium) ont vérifié deux fichiers, le mot de passe et la lecture unique. Aucun test sur téléphone physique ni audit indépendant. Voir GD-05 et le guide de retour arrière.
