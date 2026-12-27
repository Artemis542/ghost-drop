# Ghost Drop · Recette

Node 22.12+ et Python 3.10+. Le bundle fourni suffit pour lancer le serveur. Pour reconstruire, exécuter npm ci, npm run build puis python3 notices.py.

1. `npm test` lance [le test serveur](../tests/server.test.mjs) dans un processus isolé.
2. `npm start` puis, dans un autre terminal, `python3 tests/browser.py` avec Playwright et Chromium. Le test désactive WebGL. [Scénarios](../tests/browser.py).
3. Contrôler séparément le rendu 3D et les thèmes, le blocage du sixième fichier et le refus après expiration. En local, utiliser uniquement des fichiers de test. Les tests de lien classique ne couvrent pas WebRTC.

Pour chaque scénario, noter environnement, révision, entrée fictive, résultat attendu, observation et statut. Distinguer réussi, échoué, bloqué et non exécuté. Conserver les preuves non sensibles. Vérifier aussi les [risques](SECURITY.md).

Exécuter `node --test tests/hosted.test.mjs` avec Node 24 pour tester le Worker sur SQLite en mémoire avec stockage objet simulé. Vérifier séparément les transferts synthétiques et la révocation sur la version publiée. Ne pas archiver les liens de test.
