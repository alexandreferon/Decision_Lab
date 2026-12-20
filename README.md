# Decision Lab

**Testez avant de décider.**

Decision Lab est une application web qui aide les petites boutiques en ligne à **simuler l'effet d'une décision commerciale** (changer ses prix, lancer une promotion, une campagne marketing…) sur leurs propres données de ventes, avant de la prendre.

> **Projet en cours de développement.** Il a été réalisé dans le cadre de l'AI Hackathon Bachelor 2 (Skills4Mind · ECE Paris). Certaines fonctionnalités prévues ne sont pas encore implémentées : voir la section [État d'avancement](#état-davancement).

---

## Le problème

Karim, 35 ans, gère une petite boutique de vêtements en ligne. Il suit ses ventes dans Excel ou dans un export de sa plateforme.

- Il hésite à changer ses prix : c'est trop risqué sans pouvoir tester.
- Les outils d'analyse (Power BI, Zoho Analytics…) montrent le passé, pas l'effet d'une décision.
- Il n'a ni le temps ni les compétences pour construire un modèle.

> Karim est un persona fictif, à valider par au moins 3 interviews.

## La solution

Decision Lab simule l'effet d'une décision avec des **hypothèses visibles et modifiables**. L'outil ne prédit jamais : il **simule** des scénarios possibles et en montre la dispersion.

## Comment ça marche

| # | Étape | Description |
|---|-------|-------------|
| 1 | **Importer** | Import d'un CSV de ventes (ou utilisation d'un jeu de données d'exemple) |
| 2 | **Calibrer** | Calcul de statistiques sur l'historique (volumes, prix moyen, coût, volatilité, croissance) |
| 3 | **Décrire** | Choix et description de la décision à tester |
| 4 | **Simuler** | Simulation Monte-Carlo sur les paramètres incertains |
| 5 | **Décider** | Résultats : moyenne, pire cas, probabilité de gain, sensibilité |

L'utilisateur vérifie et modifie les hypothèses avant chaque calcul.

## État d'avancement

Priorisation MoSCoW définie pendant le hackathon.

### Must

| Fonctionnalité | État |
|----------------|------|
| Import CSV | ✅ Disponible |
| Calibration | ✅ Disponible (validation manuelle par l'utilisateur) |
| Décision → modèle structuré | 🟡 Partiel : modèles de décisions préremplis et champs modifiables. L'interprétation d'une phrase libre par un LLM n'est **pas encore branchée** |
| Simulation Monte-Carlo | ✅ Disponible (distributions triangulaires) |
| Dashboard + analyse de sensibilité | ✅ Disponible |

### Should

| Fonctionnalité | État |
|----------------|------|
| Comparer 2 décisions | 🟡 Les simulations sont enregistrées dans l'historique, mais la comparaison côte à côte reste à faire |
| Explication des résultats par le LLM | ⏳ À faire |

### Could

- Détection d'anomalies
- Prévision des ventes
- Domaine « révisions »

### Won't (hors périmètre)

- Comptes utilisateurs
- Connexion aux caisses
- Application mobile
- Déploiement

## Fonctionnalités actuelles

- **Import CSV** avec reconnaissance automatique des colonnes (FR/EN : `date`, `produit`, `categorie`, `quantite`, `prix_unitaire`, `cout_unitaire`, `canal`). Les colonnes obligatoires sont `date`, `quantite` et `prix_unitaire`.
- **Jeu de données d'exemple** pour tester l'application sans fichier.
- **Calibration** de la boutique à partir de l'historique.
- **Modèles de décisions** : changement de prix, promotion, campagne marketing, nouvelle collection, décision personnalisée.
- **Paramètres incertains** (élasticité-prix, effet de demande, variation du coût unitaire) définis par des intervalles min / plus probable / max.
- **Simulation Monte-Carlo** calculée dans le navigateur.
- **Résultats** : distribution des profits, probabilité de gain, intervalle de confiance, impact cumulé mois par mois, facteurs les plus influents, export CSV.
- **Historique** des simulations et **réglages** (nom de la boutique, devise, nombre d'itérations).

## Garde-fous

- Les hypothèses sont toujours visibles et modifiables avant le calcul.
- Les paramètres sont contrôlés (bornes et cohérence) avant le lancement de la simulation.
- Les résultats sont présentés comme **simulés**, jamais comme **prédits**.
- Prévu : en l'absence de variation de prix dans l'historique, l'élasticité devra venir d'une source citée et être marquée comme hypothèse.

## Stack technique

- [Next.js](https://nextjs.org/) 16 (App Router) · React 19 · TypeScript
- Tailwind CSS 4 · shadcn/ui · Base UI · Lucide
- [Recharts](https://recharts.org/) pour les graphiques
- [PapaParse](https://www.papaparse.com/) pour la lecture des CSV
- Données stockées **localement dans le navigateur** (`localStorage`) : aucun serveur, aucun compte

## Installation

Prérequis : Node.js et [pnpm](https://pnpm.io/).

```bash
git clone https://github.com/alexandreferon/Decision_Lab/
cd Decision_Lab/decision-lab-web-app-build
winget install Schniz.fnm
fnm install 26
pnpm dev
```

L'application est ensuite disponible sur [http://localhost:3000](http://localhost:3000).

Si ca ne marche pas ou plus :

```bash
fnm env --use-on-cd --shell powershell | Out-String | Invoke-Expression
fnm use 26
npm -v
```

puis

```bash
npm install
npm run dev
```

## Structure du projet

```
decision-lab-web-app-build/
├── app/                 # Pages (import, calibration, decision, parametres, resultats, historique, reglages)
├── components/          # Vues, graphiques, layout et composants UI
└── lib/
    ├── csv.ts           # Lecture et validation des CSV
    ├── analytics.ts     # Agrégations de l'historique
    ├── simulation.ts    # Moteur Monte-Carlo et analyse de sensibilité
    ├── templates.ts     # Modèles de décisions et hypothèses par défaut
    ├── store.tsx        # État global et persistance locale
    └── types.ts         # Types partagés
```

## Limites connues

- Le modèle repose sur des hypothèses simplifiées (élasticité-prix, croissance, coûts) : les résultats dépendent directement de celles-ci.
- Le LLM n'est pas encore intégré : la décision se configure via des modèles et des champs.
- L'application n'a pas encore été validée par des tests avec de vrais utilisateurs.
- Aucun test automatisé pour l'instant.

## Équipe

| | |
|---|---|
| LECHHAB Anouar | KEDDACHE Yanis |
| FERON Alexandre | HOCINE Aimadedine |

Skills4Mind · ECE Paris, AI Hackathon Bachelor 2.
