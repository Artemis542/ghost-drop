# Ghost Drop · Feuille de route

Les cases cochées indiquent les capacités existantes. Les autres sont des lots proposés dans leur ordre de dépendance, sans échéance promise. Voir [les preuves](PROGRESS.md) et [la recette](TESTING.md).

## [x] GD-01 · Partage différé

Fichiers, message, mot de passe, QR serveur, expiration, limites et révocation.

**Critère de sortie** — Restituer les octets envoyés. Refuser un accès révoqué et les retraits simultanés au-delà du quota.

## [ ] GD-02 · Ghost Beam — appairage WebRTC

Définir les états attente, proposition, accord, connexion, annulation et expiration. Prototyper une signalisation temporaire entre deux navigateurs avec QR ou code à usage unique. Afficher nom et taille avant acceptation. Garder les fichiers hors de la signalisation.

**Critère de sortie** — Deux sessions fictives se rejoignent après consentement. Un code expiré ou déjà utilisé est refusé. Annuler ferme la session des deux côtés.

## [ ] GD-03 · Ghost Beam — transfert direct

Ouvrir RTCDataChannel, envoyer par blocs avec contrôle du tampon, progression réelle et annulation. Conserver les limites de cinq fichiers et 25 Mo.

**Critère de sortie** — Comparer les octets reçus sur deux appareils, y compris fichiers vides et lot limite. Couper le réseau en cours de transfert et vérifier l’absence de faux succès.

## [ ] GD-04 · Réseaux et reprise

Tester ICE et STUN sur réseaux distincts. Évaluer TURN avec identifiants éphémères, quota et estimation du trafic. Si la connexion échoue, proposer un lien classique sur choix explicite.

**Critère de sortie** — Documenter trajet direct, trajet relayé et échec sans relais. Aucun téléversement automatique ni facturation implicite.

## [ ] GD-05 · Fiabilité et démonstration publique

Tester expiration réelle, stockage partagé et nettoyage, accessibilité, réduction des animations et repli sans WebGL. Encadrer les abus, les journaux, le coût et la taille du bundle.

**Critère de sortie** — Revue de sécurité, essais sur mobile physique, HTTPS et contrôles des limites documentés avant diffusion du service.

## [ ] GD-06 · Options à arbitrer

Étudier délai personnalisé, durée de sept jours, quota élargi et effacement local de tout l’historique.

**Critère de sortie** — Justifier les plafonds de conservation et de coût. Vérifier que retirer un lien local et révoquer un dépôt restent des actions distinctes.

**État intermédiaire GD-05** — Démo HTTPS publiée pour données de test. Le quota global et les retraits concurrents sont vérifiés. L’audit, les tests sur téléphone physique, la purge sans trafic et la gestion des abus restent ouverts.
