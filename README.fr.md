# Ghost Drop
Share it. Let it vanish.

**[Essayer Ghost Drop en ligne →](https://ghost-drop-artemis542.curlybison8.chatgpt.site/)**

Sans installation ni inscription. Utilise uniquement des données fictives. Crée un dépôt et ouvre le lien dans un autre navigateur ou scanne son QR code sur ton téléphone. Un lien à usage unique est consommé dès son ouverture.

![Ghost Drop running in Chromium](docs/desktop.png)

## Démarrage local

Avec Node.js 22 ou 24, décompresser le dossier, lancer `node server.mjs` à sa racine, puis ouvrir http://127.0.0.1:3180 dans deux navigateurs. La compilation fournie dans dist suffit, sans module à installer. Garder le terminal ouvert. Arrêter avec Ctrl+C.

1. Choisir Files ou Message. Déposer jusqu’à cinq fichiers (25 Mo au total) ou saisir un texte.
2. Régler le délai et le nombre d’ouvertures. Si besoin, choisir une phrase secrète longue et la transmettre séparément.
3. Cliquer sur Create Drop, copier le lien et l’ouvrir dans le deuxième navigateur. Open drop consomme un accès pour l’ensemble du lot. Télécharger chaque fichier voulu avant de fermer l’onglet.
4. My Drops permet de retrouver ou révoquer les liens de ce navigateur. Ses données contiennent les clés. Éviter les postes partagés.

L’adresse locale et son QR code pointent vers la machine du visiteur. Pour deux appareils distincts, il faudrait héberger le serveur derrière HTTPS sur une adresse commune. La [démo publique](hosted/README.md) utilise un serveur distinct et ses QR codes fonctionnent entre appareils. Le fichier dist/index.html ouvert depuis le disque utilise uniquement IndexedDB dans le navigateur courant si le navigateur autorise le stockage local sur file://. Utiliser le serveur en cas de restriction.

## Mascotte
Cliquer pour la faire bondir, déplacer le pointeur pour guider son regard et glisser horizontalement pour la faire tourner. Les modèles GLB du kit sont éclairés par un shader Three.js. Les plis, les yeux et les mains réagissent en temps réel. Si WebGL 2 est indisponible, l’illustration du kit remplace la 3D. Le mode de réduction des animations du système coupe les mouvements de repos.

## Portée et limites du serveur local
Prototype local, à tester avec des données fictives. Ghost Beam est une présentation de la future fonction, sans échange WebRTC. Le serveur conserve en mémoire les blobs chiffrés et les limites. Il perd tous les transferts au redémarrage. Les liens expirés sont refusés à la demande et les entrées sont purgées toutes les 15 secondes. Aucun effacement physique garanti. Un accès consommé au départ du transfert ne peut pas être rendu si le réseau coupe.

Web Crypto chiffre les noms et contenus avec AES-256-GCM et une clé aléatoire par envoi. Le fragment du lien contient la clé, éventuellement enveloppée par AES-KW avec PBKDF2-SHA256 (600 000 itérations, sel de 16 octets). Les fragments et QR codes sont confidentiels. Le serveur voit la taille et les réglages. L’identifiant seul permet de consommer une ouverture du contenu chiffré. Les copies déjà effectuées ne sont pas révocables. Le navigateur, ses extensions et le code livré doivent être fiables. Aucune analyse antivirus. Ne pas exposer directement ce serveur de développement sur Internet. Avant publication, prévoir notamment un audit indépendant, la gestion des abus, des quotas et un hébergement HTTPS adapté.

## Sources
React, Vite, Three.js et Node. Pour reconstruire depuis les sources avec Node 22.12+ et Python 3.10+, exécuter successivement `npm ci`, `npm run build`, `python3 notices.py` et `npm start`. Les modèles, polices, styles et scripts sont intégrés au HTML. Relancer le serveur après compilation.

Tests du serveur avec `npm test`. Avec le serveur lancé, Chromium et le module Python Playwright installés, utiliser `python3 tests/browser.py`. Les variables CHROMIUM et BASE adaptent le chemin et l’adresse de test.

Voir LICENSE, BRANDING.md, NOTICE et les licences des composants tiers.

[Documentation](docs/README.md) · [Feuille de route](docs/ROADMAP.md) · [English](README.md)
