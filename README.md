# Auralis Technologies · Simulateur d’acquisition V2

Application web statique en français pour comparer le coût de l’essai gratuit, le rendement des canaux commerciaux et leurs besoins de trésorerie. Les menus latéraux conservent les intitulés anglais du cahier des charges. Les calculs, graphiques, sauvegardes et exports s’exécutent dans le navigateur.

## Démarrer

1. Décompresser entièrement `Auralis-Acquisition-Simulator-V2.zip`.
2. Ouvrir `index.html` pour une utilisation locale immédiate. Les fichiers voisins et le dossier `assets` doivent rester en place.
3. Pour obtenir une adresse publique, déposer le dossier **contenant directement `index.html`** dans [Netlify Drop](https://app.netlify.com/drop). Il n’y a aucune commande de compilation et aucune variable d’environnement à déclarer.
4. Ouvrir l’adresse fournie par Netlify et utiliser **Partager** pour transmettre une copie paramétrée d’un scénario.

Référence de déploiement : [documentation officielle de Netlify](https://docs.netlify.com/deploy/create-deploys/#drag-and-drop).

## Première lecture

Le scénario intermédiaire s’ouvre avec 100 essais par campagne mensuelle, 25 % de conversion, 12,50 € de consommation technique moyenne et 4 % de churn mensuel. Le plafond technique communiqué par Auralis est de 25 € par essai. Les courbes représentent des hypothèses à confronter aux premières cohortes.

Un essai mobilise ici 10 minutes d’onboarding à 30 €/h, soit 5 €. Une campagne engage 1 250 € de consommation et 500 € de travail. Sur 25 conversions attendues, le CAC complet de la première cohorte est de 70 €. Si la campagne s’arrête à la fin du premier mois, les 25 conversions attendues restent futures. Le CAC calculé sur les dépenses et conversions effectivement intervenues durant ce premier mois est indéfini.

## Parcours de travail

| Vue | Utilisation |
| --- | --- |
| Overview | Faire varier quatre hypothèses, examiner le MRR, le portefeuille, la trésorerie et les observations locales. Les onglets du graphique basculent entre MRR et clients actifs. |
| Acquisition | Choisir l’un des neuf canaux, le mode direct ou funnel, la fréquence, les coûts et la rétention. Les volumes, coûts, conversions et paramètres de rétention restent propres à chaque canal. |
| Unit Economics | Examiner CAC de cohorte et CAC à l’horizon, LTV, payback, conversion minimale, marges, ROI, ROAS et coûts cumulés. |
| Revenue Forecast | Examiner MRR, ARR, ARPU, effets du churn, revenus par offre et survie de chaque cohorte. |
| Scenario Comparison | Créer, dupliquer, renommer ou supprimer un scénario. Cocher jusqu’à cinq modèles, choisir une courbe et comparer les écarts à la première référence cochée. Le sélecteur supérieur désigne le scénario édité. Les neuf stratégies ont aussi leur tableau à 3, 12 et 36 mois. |
| Sensitivity Analysis | Choisir un couple de variables et un indicateur. Cliquer sur une case pour lire le détail et consulter le tableau des hypothèses compatibles avec l’équilibre. |
| Cash Flow | Lire le journal mensuel, les découverts, le financement minimal et les dates d’équilibre. |
| Settings | Régler les tarifs, le mix exact, les coûts, les marges, le calendrier et l’horizon de 1 à 60 mois. Exporter, importer, imprimer ou réinitialiser le scénario actif. |

Les champs numériques permettent une saisie précise. Les curseurs de la vue d’ensemble privilégient une plage de travail courante. Les champs numériques et les paramètres détaillés acceptent toute la plage indiquée. Un scénario modifié se conserve automatiquement. Le bouton de thème et la navigation réduite se trouvent dans la barre latérale. Les définitions et les points de courbe sont accessibles au survol et au clavier, avec les flèches gauche et droite sur une courbe.

## Sauvegarder, échanger, présenter

- **JSON** exporte les paramètres et les noms de tous les scénarios. L’import valide le fichier complet avant de créer des copies indépendantes. Réaliser cet export pour transférer les scénarios d’un appareil ou d’une adresse de site à une autre.
- **CSV** exporte la projection mensuelle du scénario actif avec les indicateurs unitaires et de trésorerie. Encodage UTF-8 avec BOM, séparateur point-virgule, virgule décimale. Les unités figurent dans les en-têtes.
- **Télécharger le rapport PDF** génère directement un document A4 avec la courbe du MRR, les hypothèses, les indicateurs, les observations et le journal mensuel. **Imprimer le rapport** ouvre aussi une version texte dans la boîte d’impression du navigateur. Le bouton **Copier les métriques** prépare une synthèse textuelle.
- **Partager** encode les hypothèses de modélisation dans le fragment de l’URL. Le destinataire obtient une copie locale modifiable. Les liens excluent les noms libres et les identifiants. Toute personne disposant du lien peut décoder les hypothèses, y compris la trésorerie initiale et les paramètres de canaux. Utiliser des valeurs destinées au partage. Depuis un fichier local, renseigner d’abord l’adresse du site déployé.
- **Sauvegarde locale** dépend du navigateur, de l’adresse du site et du mode de navigation. Si l’écriture échoue, un message en pied de page invite à exporter le JSON. Sur plusieurs onglets, les scénarios distincts sont conservés. Deux éditions simultanées du même scénario utilisent la dernière version enregistrée.

## Code et validation

| Fichier | Rôle |
| --- | --- |
| `index.html`, `styles.css`, `assets/auralis.png` | Structure, thèmes, impression et pictogramme Auralis. |
| `model.js` | Hypothèses, validation, cohortes et calculs financiers. Aucune dépendance au navigateur. |
| `view.js` | Formatage français, graphiques SVG, icônes et définitions. |
| `state.js` | Validation des imports, persistance et encodage des liens. |
| `app.js` | Vues, contrôles, comparaisons, matrices et exports. |
| `report.js`, `assets/vendor/` | Composition du PDF et bibliothèque pdf-lib distribuée localement sous licence MIT. Elle se charge uniquement lors du premier export PDF. |
| `docs/FORMULES.html` | Documentation financière consultable hors ligne. |
| `docs/VALIDATION.md` | Résultats des contrôles et limites. |
| `tests/` | Tests reproductibles du moteur et de l’interface. |

L’utilisateur final n’a rien à installer. Pour rejouer les tests du moteur dans un environnement de développement disposant de Node.js récent, exécuter `node --test tests/model.test.cjs tests/state.test.cjs`. Pour les tests d’interface, servir le dossier sur HTTP(S), ouvrir `tests/browser.html`, puis choisir **Lancer les contrôles**. La suite utilise son propre espace de sauvegarde temporaire.
