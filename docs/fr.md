# Vattenfall Deutschland

Contrat d'électricité dynamique pour Gladys Assistant : les prix spot allemands en direct convertis en votre prix TTC par kWh, le calcul du coût de votre contrat d'énergie, des déclencheurs et actions de scène, et un widget de tableau de bord.

## Fonctionnement

Vattenfall ne publie pas d'API de prix ouverte. L'intégration lit donc les prix spot day-ahead publics du marché allemand (via l'[API aWATTar](https://www.awattar.de/services/api) gratuite, sans compte ni clé, accès cloud) et ajoute les frais fixes et la TVA de votre contrat : `(prix spot + frais) x (1 + TVA)`. Vérifiez le résultat avec votre propre contrat Vattenfall. Le service ne couvre que l'Allemagne.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **Vattenfall Deutschland** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur, puis ajoutez l'appareil **Vattenfall dynamic tariff** trouvé par la recherche.

## Configuration

- **Frais fixes (ct/kWh, HT)** : marge du fournisseur, réseau, taxes et redevances par kWh, avant TVA.
- **TVA (%)** : 19 % en Allemagne.
- **Seuil de prix bas (ct/kWh)** : prix TTC à partir duquel le déclencheur de prix bas part.

Le bouton **Tester le fournisseur de prix** vérifie que les prix peuvent être chargés.

## Utilisation

L'appareil a deux capteurs, **Prix actuel** et **Prix suivant** (EUR/kWh, TVA comprise), mis à jour toutes les 15 minutes et gardés en historique.

### Contrat d'énergie

Dans les réglages énergie de Gladys, créez un contrat depuis le modèle **Vattenfall contrat dynamique** et saisissez vos frais et la TVA. Gladys calcule alors le coût de chaque demi-heure de consommation avec le prix spot de cette demi-heure et affiche le prix actuel. Si des prix manquent pour une période, le calcul est retenté plus tard, jamais compté à zéro. Un prix spot négatif est ramené à un coût nul.

## Scènes et tableaux de bord

- Déclencheur **Prix bas atteint** : le prix TTC passe sous votre seuil. Variables : `price`, `threshold`, `until` (ct/kWh, fin de la période basse).
- Déclencheur **Nouveaux prix disponibles** : les prix du lendemain sont publiés (vers 13 h). Variables : `slots`, `min_price`, `max_price`.
- Action **Actualiser les prix** : recharge les prix. Sorties : `prices_until`, `current_price`.
- Action **Trouver les heures les moins chères** : champs `hours` (1 à 12) et `within_hours` (1 à 48). Sorties : `found`, `starts_at`, `ends_at`, `average_price`. Pratique pour lancer un lave-vaisselle au meilleur moment.
- Widget **Contrat dynamique** : prix actuel, prix suivant, minimum et maximum des 24 prochaines heures, 2 heures les moins chères, et un bouton d'actualisation.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-vattenfall-deutschland/issues).
