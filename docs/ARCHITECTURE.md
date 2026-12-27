# Ghost Drop · Architecture actuelle

- [Interface](../src/main.jsx) — formulaire, My Drops, QR, ouverture et états. [Mascotte](../src/Ghost.jsx) — trois GLB, shader Three.js et image de repli.
- [Partage](../src/share.js) — fichiers et métadonnées assemblés, AES-GCM par envoi. Clé dans le fragment, éventuellement enveloppée par AES-KW avec PBKDF2. IndexedDB pour file:// ou requêtes vers le serveur.
- [Serveur](../server.mjs) — création, état, ouverture et révocation. Une Map en mémoire par processus. Décrément synchrone au retrait du lot. Purge périodique et contrôle de la date à chaque accès.

Le HTML distribué inclut les modèles. Après changement, reconstruire, intégrer les notices puis redémarrer le serveur. Ne modifier ni le bundle ni les GLB pour masquer un défaut du code source.

## Démo publique
Le [Worker](../hosted/worker.js) sert le HTML compilé en mode demo. D1 coordonne le quota et les retraits par mise à jour conditionnelle. R2 conserve les objets chiffrés. Le [guide de publication](../hosted/README.md) décrit la préparation, les limites et le retour arrière. Une mise à jour GitHub seule ne modifie pas la démo.
