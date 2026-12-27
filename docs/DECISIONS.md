# Ghost Drop · Décisions

**Retenu** — Conserver le transfert différé tant que le destinataire peut ouvrir le lien plus tard. Une ouverture consomme le lot entier. Le mot de passe est vérifié avant la récupération.

**Prévu** — Ghost Beam aura un canal direct distinct pour deux appareils présents en même temps. Le relais TURN, ses quotas et son fournisseur restent à décider. La démonstration publique est distincte du serveur local. Elle reste réservée aux données de test.

## Politique commune
La visibilité publique du code ne donne pas de droit général de réutilisation. Conserver [LICENSE](../LICENSE) et [BRANDING.md](../BRANDING.md). Documenter chaque nouvelle décision avec son statut, sa raison, les alternatives écartées, ses conséquences et la condition de réexamen.

**Hébergement retenu** — Une page statique seule ne partage pas les données entre navigateurs. Utiliser un Worker avec D1 et R2 pour la démo, sans exposer le serveur de développement. Réévaluer avant tout usage avec des données sensibles.
