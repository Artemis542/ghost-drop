# Ghost Drop · Architecture actuelle

- [Interface](../src/main.jsx) — formulaire, My Drops, QR, ouverture et états. [Mascotte](../src/Ghost.jsx) — trois GLB, shader Three.js et image de repli.
- [Partage](../src/share.js) — fichiers et métadonnées assemblés, AES-GCM par envoi. Clé dans le fragment, éventuellement enveloppée par AES-KW avec PBKDF2. IndexedDB pour file:// ou requêtes vers le serveur.
- [Serveur](../server.mjs) — création, état, ouverture et révocation. Une Map en mémoire par processus. Décrément synchrone au retrait du lot. Purge périodique et contrôle de la date à chaque accès.

Le HTML distribué inclut les modèles. Après changement, reconstruire, intégrer les notices puis redémarrer le serveur. Ne modifier ni le bundle ni les GLB pour masquer un défaut du code source.
