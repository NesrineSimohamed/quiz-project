<<<<<<< HEAD
# RévisIA

> **L'IA propose, l'enseignant décide.**
> RévisIA transforme un cours (PDF) en quiz généré par une IA. L'enseignant relit, corrige et publie.
> Les étudiants s'entraînent, reçoivent leur note immédiatement et peuvent demander une explication à l'IA.

Projet individuel du module **Ingénierie Web** (sujet 1 : RévisIA), 2026.

## Fonctionnalités

**Enseignant**
- Dépôt d'un cours (PDF, DOCX ou TXT), choix de la difficulté et du nombre de questions (5 à 20).
- Génération **en arrière-plan** : la demande est acceptée tout de suite, une notification apparaît quand le brouillon est prêt.
- Relecture : modification ou suppression de chaque question, réponse et explication.
- Publication : le quiz devient visible des étudiants et n'est plus modifiable.
- Tableau de bord : tentatives, moyenne, répartition des notes, questions les plus ratées.

**Étudiant**
- Liste des quiz publiés (recherche et filtre par difficulté).
- Passage du quiz, note et détail immédiats.
- Sur une question ratée : explication de l'IA affichée **mot après mot** (streaming).
- Historique des tentatives.

Règle centrale : aucun contenu généré par l'IA n'atteint les étudiants sans validation explicite de l'enseignant
(un quiz en brouillon n'est jamais renvoyé aux étudiants par le serveur).

## Architecture

```mermaid
flowchart LR
    subgraph FRONT["Frontend"]
        NG["Angular 22 (port 4200)<br/>pages étudiant et enseignant<br/>intercepteur JWT, guards, signals"]
    end

    subgraph TECH["Services techniques"]
        GW["API Gateway (8080)<br/>routage, validation du JWT, CORS"]
        EU["Eureka Server (8761)<br/>annuaire des services"]
        CF["Config Server (8888)<br/>configuration centralisée"]
    end

    subgraph METIER["Services métier"]
        AU["auth-service (8081)<br/>comptes, rôles, JWT"]
        DO["document-service (8082)<br/>cours, extraction du texte"]
        QU["quiz-service (8083, gRPC 9083)<br/>génération IA, relecture, publication"]
        AT["attempt-service (8084)<br/>tentatives, correction, dashboard"]
    end

    subgraph DATA["PostgreSQL (Docker, port 5433)"]
        D1[("authdb")]
        D2[("base documents")]
        D3[("quizdb")]
        D4[("base tentatives")]
    end

    AI["Gemini API (IA)"]

    NG -->|"REST, GraphQL, SSE"| GW
    GW -->|"lb://"| AU
    GW -->|"lb://"| DO
    GW -->|"lb://"| QU
    GW -->|"lb://"| AT

    QU -->|"REST (texte du cours)"| DO
    AT -->|"gRPC (clé de correction)"| QU
    QU -->|"génération du quiz"| AI
    AT -->|"explication en streaming"| AI

    AU --- D1
    DO --- D2
    QU --- D3
    AT --- D4

    METIER -.->|"enregistrement"| EU
    GW -.->|"découverte"| EU
    METIER -.->|"configuration"| CF
    GW -.->|"configuration"| CF
```

### Services

| Service | Type | Port | Rôle |
|---|---|---|---|
| `api-gateway` | technique | 8080 | Point d'entrée unique : valide le JWT, transmet l'identité aux services (`X-User-Id`, `X-User-Role`), CORS, routes `lb://` |
| `eureka-server` | technique | 8761 | Annuaire : les services s'y enregistrent et se trouvent par leur nom |
| `config-server` | technique | 8888 | Configuration centralisée (profil `native`, dossier `config-repo`) |
| `auth-service` | métier | 8081 | Inscription, connexion, rôles `STUDENT` / `TEACHER`, jetons JWT |
| `document-service` | métier | 8082 | Dépôt des cours, extraction du texte (Apache Tika) |
| `quiz-service` | métier | 8083 / 9083 | Génération par l'IA en arrière-plan, relecture, publication, serveur gRPC |
| `attempt-service` | métier | 8084 | Tentatives, correction, explication en streaming, dashboard GraphQL, client gRPC |

## Exigences du sujet

| Exigence | Réalisation |
|---|---|
| ≥ 3 services techniques | API Gateway, Eureka Server, Config Server |
| ≥ 4 services métier | auth, document, quiz, attempt |
| Backend Spring | Spring Boot 4.2, Spring Cloud, Spring Data JPA, Spring Security (mots de passe hachés en BCrypt) |
| Base de données avec données de test aléatoires (≥ 30 étudiants) | PostgreSQL, script `seed.ps1` : 35 étudiants, 2 enseignants, cours, quiz et tentatives |
| REST | API principale, via la passerelle |
| GraphQL | `POST /graphql` : tableau de bord enseignant (`myQuizStats`, `quizDashboard`) |
| gRPC | `attempt-service` (client) appelle `quiz-service` (serveur, port 9083) pour récupérer la clé de correction |
| Angular, ≥ 4 composants | `navbar`, `toast`, `quiz-card`, `score-ring`, `confirm-dialog`, `auth-brand`, `icon` |
| Modèle d'IA | Google Gemini (génération de quiz et explications en streaming), avec modèle de secours en cas de surcharge |
| Images et vidéos | Logo et illustrations SVG, vidéo d'illustration sur la page d'accueil |
| Docker (facultatif) | Utilisé pour PostgreSQL (`docker-compose.yml`) |

### Points techniques notables

- **Génération en arrière-plan** : le quiz passe par les statuts `GENERATING`, `DRAFT`, `PUBLISHED` (ou `FAILED`). Le frontend interroge le serveur tant qu'une génération est en cours et notifie l'enseignant quand le brouillon est prêt.
- **Sécurité** : la passerelle valide le jeton signé et transmet l'identité de l'utilisateur ; les contrôles de rôle et de propriété sont refaits dans chaque service.
- **Streaming** : l'explication est envoyée au navigateur en Server-Sent Events, lue côté Angular avec `fetch` (pour pouvoir envoyer l'en-tête `Authorization`).
- **Robustesse de l'IA** : modèle de secours configurable, échec géré proprement (statut `FAILED`) et génération relançable.
- **Découverte de services** : la passerelle route vers `lb://nom-du-service` ; un service redémarré est retrouvé par Eureka sans changer aucune adresse.

## Démarrage

### Prérequis
JDK 21, Node.js 22, Angular CLI 22, Docker Desktop, PowerShell (Windows). Maven est fourni (`mvnw`).
Les versions « snapshot » de Spring Cloud sont téléchargées depuis les dépôts Spring déclarés dans chaque `pom.xml`.

### 1. Base de données
```powershell
docker compose up -d
```
PostgreSQL est exposé sur le port **5433** (utilisateur `admin`, mot de passe `admin`).
Les bases (`authdb`, `quizdb`, etc.) doivent exister avant le premier démarrage des services.

### 2. Clé de l'IA (jamais dans le code)
Créer une clé gratuite sur Google AI Studio, puis :
```powershell
setx GEMINI_API_KEY "votre-clé"
```
Fermer et rouvrir le terminal ensuite.

### 3. Lancer les services
```powershell
.\start-all.ps1          # tous les services, dans le bon ordre
.\stop-all.ps1           # tout arrêter
```
Pour économiser la mémoire : `.\start-all.ps1 -Services eureka-server,auth-service,quiz-service,attempt-service,api-gateway`

Attendre environ 2 minutes. L'annuaire Eureka est visible sur http://localhost:8761.

### 4. Données de test (après le premier démarrage, qui crée les tables)
```powershell
.\seed.ps1
```

### 5. Frontend
```powershell
cd quiz-frontend
npm install
ng serve
```
Application : http://localhost:4200

### Comptes de test (mot de passe : `123456`)

| Rôle | Comptes |
|---|---|
| Enseignant | `prof1@revisia.test`, `prof2@revisia.test` |
| Étudiant | `etudiant01@revisia.test` à `etudiant35@revisia.test` |

## Scénario de démonstration
1. Connexion en `prof1` : dépôt d'un PDF, génération en arrière-plan, notification, relecture, publication.
2. Connexion en `etudiant01` : passage du quiz, résultat, explication de l'IA sur une question ratée.
3. Retour en `prof1` : tableau de bord (moyenne, répartition, questions les plus ratées).
4. Arrêt puis redémarrage d'un service : Eureka le retrouve sans aucune modification d'adresse.

## Structure du dépôt
```
quiz-project/
├── api-gateway/        passerelle (JWT, routage, CORS)
├── eureka-server/      annuaire des services
├── config-server/      configuration centralisée (config-repo/)
├── auth-service/       comptes et jetons
├── document-service/   cours et extraction du texte
├── quiz-service/       génération, relecture, publication, serveur gRPC
├── attempt-service/    tentatives, GraphQL, explication en streaming
├── quiz-frontend/      application Angular
├── docker-compose.yml
├── start-all.ps1  stop-all.ps1  seed.ps1
└── README.md
```

## Limites connues
- L'inscription permet de choisir le rôle enseignant (simplification) : un vrai système utiliserait une invitation ou une validation par un administrateur.
- Le secret JWT de développement figure dans `config-repo` : en production, il viendrait d'une variable d'environnement ou serait chiffré.
- L'adresse gRPC entre `attempt-service` et `quiz-service` est fixe (seules les routes REST de la passerelle passent par Eureka).
- La version gratuite de l'API Gemini est limitée et parfois surchargée : la génération échoue alors proprement et peut être relancée.
=======
# quiz-project
>>>>>>> origin/main
