# 🏥 RiskHospital — Hôpital de Fann, Dakar

Application de **Cartographie des Risques & Audit Interne** dockerisée, prête à déployer.

---

## 📦 Architecture

```
riskhospital/
├── frontend/          # Application HTML/CSS/JS (Nginx)
│   └── index.html     # Interface RiskHospital complète
├── backend/           # API REST (Node.js/Express)
│   ├── server.js      # Serveur principal
│   ├── data/
│   │   └── seed.json  # Données initiales
│   ├── Dockerfile
│   └── package.json
├── nginx/
│   └── nginx.conf     # Proxy reverse + frontend
├── Dockerfile.frontend
├── docker-compose.yml
├── .env.example
└── README.md
```

## 🚀 Démarrage rapide

### Prérequis
- Docker ≥ 24.0
- Docker Compose ≥ 2.20

### 1. Cloner et configurer
```bash
git clone <votre-repo>
cd riskhospital

# Copier le fichier d'environnement
cp .env.example .env
```

### 2. Lancer l'application
```bash
docker compose up -d --build
```

### 3. Accéder à l'application
| Service    | URL                        |
|------------|----------------------------|
| Frontend   | http://localhost:80        |
| API        | http://localhost:3001/api  |
| Health     | http://localhost:3001/health |

---

## 🔌 API REST — Endpoints

### Ressources disponibles
| Méthode | Endpoint              | Description                  |
|---------|-----------------------|------------------------------|
| GET     | `/api/risks`          | Liste des risques            |
| POST    | `/api/risks`          | Créer un risque              |
| PUT     | `/api/risks/:id`      | Modifier un risque           |
| DELETE  | `/api/risks/:id`      | Supprimer un risque          |
| GET     | `/api/actions`        | Plans d'actions              |
| GET     | `/api/constats`       | Constats d'audit             |
| GET     | `/api/missions`       | Missions d'audit             |
| GET     | `/api/tests`          | Tests d'audit                |
| GET     | `/api/programmes`     | Programmes de travail        |
| GET     | `/api/tffas`          | Tableau des fonctions & risques |

### Synchronisation globale
| Méthode | Endpoint      | Description                            |
|---------|---------------|----------------------------------------|
| GET     | `/api/sync`   | Charger toutes les données             |
| POST    | `/api/sync`   | Sauvegarder toutes les données         |
| GET     | `/api/stats`  | Statistiques du tableau de bord        |
| GET     | `/api/export` | Export JSON (téléchargement)           |
| POST    | `/api/import` | Import JSON (restauration)             |

### Santé
| Méthode | Endpoint  | Description   |
|---------|-----------|---------------|
| GET     | `/health` | Status API    |

---

## 💾 Persistance des données

Les données sont stockées dans un **volume Docker nommé** `riskhospital-data`.

```bash
# Voir le volume
docker volume inspect riskhospital-data

# Backup manuel
docker run --rm -v riskhospital-data:/data -v $(pwd):/backup alpine \
  tar czf /backup/backup-$(date +%Y%m%d).tar.gz -C /data .

# Restaurer un backup
docker run --rm -v riskhospital-data:/data -v $(pwd):/backup alpine \
  tar xzf /backup/backup-20250101.tar.gz -C /data
```

---

## ⚙️ Configuration

### Variables d'environnement (`.env`)
```env
FRONTEND_PORT=80          # Port du frontend
BACKEND_PORT=3001         # Port de l'API
FRONTEND_URL=*            # CORS origin (remplacer par votre domaine en prod)
NODE_ENV=production
```

### Déploiement sur un serveur avec un domaine
```env
FRONTEND_URL=https://riskhospital.hopital-fann.sn
```

---

## 🔧 Commandes utiles

```bash
# Démarrer
docker compose up -d

# Arrêter
docker compose down

# Voir les logs
docker compose logs -f

# Voir les logs d'un service
docker compose logs -f backend
docker compose logs -f frontend

# Redémarrer un service
docker compose restart backend

# Rebuild complet
docker compose down && docker compose up -d --build

# Supprimer TOUT (y compris les données !)
docker compose down -v
```

---

## 🏗️ Fonctionnalités de l'application

- 📊 **Dashboard Direction** — Vue d'ensemble des risques et KPIs
- 🗺️ **Cartographie des risques** — Matrice probabilité × impact
- 🔍 **Audit interne** — Missions, constats, recommandations
- 🛠️ **Plans d'actions** — Suivi des actions correctives
- 📈 **KRI / KPI** — Indicateurs de risque clés
- 🔒 **Contrôle interne** — TFfA, tests, programmes de travail
- 📑 **Rapports** — Génération de rapports PDF et exports

---

## 📝 Développement

```bash
# Mode développement (avec rechargement automatique)
cd backend
npm install
npm run dev
```

---

*Développé pour l'Hôpital de Fann, Dakar · Confidentiel*
