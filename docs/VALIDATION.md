# Validation du simulateur V2

Version contrôlée le 30 novembre 2026. **43 contrôles réussis** répartis entre 21 tests du moteur financier, 5 tests de persistance et de partage et 17 parcours de navigateur. Les vérifications portent sur des données simulées.

## Contrôles réalisés

| Domaine | Vérification |
| --- | --- |
| Cohortes | Aucun abonnement encaissé pendant le mois gratuit. Durées testées de 0, 1, 30, 31, 60 et 365 jours. Vente directe avec encaissement immédiat. Campagnes ponctuelles et récurrentes. |
| Calculs | Cas manuel sur trois mois, coûts techniques et humains, commission unique, installation, remises, options, dépassements, marge, support, attribution publicitaire, seuils et trésorerie. |
| Bornes | 0 prospect, 0 abonné, 0 % de conversion, coût d’essai de 100 €, 0 et 100 % de churn, croissance de −100 à +100 %. Bornes numériques minimales et maximales combinées en funnel et en saisie directe, sur 1 et 60 mois. |
| Invariants | 400 configurations pseudoaléatoires reproductibles. À chaque mois, contrôle de la somme des cohortes survivantes, du mouvement de MRR, des soldes de trésorerie et du rapprochement entre recettes, dépenses et résultat. |
| Scénarios | Paramètres des canaux indépendants, CRUD complet, cinq scénarios superposés, sixième sélection refusée, changement d’indicateur, neuf stratégies comparées. |
| Sensibilité | Cinq matrices × cinq indicateurs. Vérification des 49 cellules par matrice, de la sélection d’une combinaison et de l’affichage des résultats. |
| Tarification | Mix exact 40/30/20/10 accepté. Mix totalisant 95 % refusé avant application. Vérification de la substitution entre marge saisie et calcul détaillé. |
| Stockage et partage | Rechargement d’une hypothèse modifiée, export et import JSON, copie indépendante, URL sans nom libre, restitution des valeurs par canal, contenus invalides rejetés, échec de stockage signalé, écritures sur deux scénarios depuis deux onglets. |
| Exports | CSV, JSON et PDF téléchargés depuis l’interface. Lecture du CSV témoin de 12 mois et 40 colonnes, relecture du JSON des trois scénarios. PDF A4 vérifié sur 12 mois (3 pages) et sur 60 mois (4 pages). Contrôle du texte, des totaux et de l’inscription des blocs dans la page pour le PDF témoin. |
| Interface | Les huit vues ont été parcourues à 320, 390, 768 et 1 440 px sans débordement horizontal de la page. Les grandes tables disposent de leur propre défilement. Thèmes, navigation repliable, copie des métriques, copie de lien, rapport imprimable, remise à zéro et absence d’exception JavaScript dans les parcours testés. |
| Déploiement | Application servie depuis un dossier statique avec chemins relatifs. ZIP vérifié par extraction et exécution des tests Node depuis le dossier extrait. Aucun compte Netlify n’a été utilisé pour publier cette livraison. |

## Cas témoin recalculable

100 essais s’ouvrent chaque mois. Coût technique unitaire de 10 €, onboarding gratuit, prix unique de 100 €, conversion de 25 %, churn de 10 %, technique payante de 20 € et support de 5 € par client et par mois. L’entreprise dispose de 2 000 € au départ et supporte 500 € de charges fixes mensuelles. L’essai dure 30 jours. Les autres postes sont nuls.

| | M1 | M2 | M3 |
| --- | ---: | ---: | ---: |
| Nouveaux payants | 0 | 25 | 25 |
| Actifs | 0 | 25 | 47,5 |
| MRR | 0 € | 2 500 € | 4 750 € |
| Résultat mensuel | −1 500 € | 375 € | 2 062,50 € |
| Trésorerie | 500 € | 875 € | 2 937,50 € |

CAC de cohorte = 1 000 ÷ 25 = **40 €**. LTV simplifiée = (100 − 20) ÷ 0,10 = **800 €**. Délai de récupération = 40 ÷ (100 − 20 − 5) = **0,53 mois après conversion**. Le résultat cumulé repasse au-dessus de zéro en M3.

## Limites à prendre en compte

- La granularité mensuelle décale la première facture au prochain mois de facturation admissible. Elle ne représente pas les jours précis d’encaissement.
- Les clients sont des espérances statistiques. Les résultats n’estiment ni la variance ni la probabilité réelle d’atteindre une cible.
- Les hypothèses de churn, de conversion, de coûts et d’attribution publicitaire demandent une mesure sur les cohortes réelles d’Auralis.
- Le simulateur suppose un paiement et un décaissement immédiats et n’intègre pas la fiscalité, les investissements, le financement externe ou les mouvements intramensuels de trésorerie.
- Les tests de navigateur ont été exécutés dans Chrome. Les tailles de fenêtre mobiles ont été testées dans le moteur de bureau. Les appareils iOS et Android physiques et les moteurs Safari et Firefox n’ont pas fait l’objet d’une validation séparée.
- La sauvegarde du navigateur reste propre à l’adresse du site et à l’appareil. Le JSON permet l’archivage. Un fragment de partage est lisible par les personnes qui en disposent.

## Reproduire

Exécuter `node --test tests/model.test.cjs tests/state.test.cjs` depuis la racine du projet avec Node.js récent. Servir le dossier sur HTTP(S), ouvrir `tests/browser.html` et lancer les contrôles. Les tests n’utilisent pas les scénarios personnels du navigateur.
