# 🛵 Firas Délivry — PWA de livraison locale

Application de livraison pour le gouvernorat de Sousse, Tunisie.

## Stack technique
- **Frontend** : React 18 + Vite + TypeScript + Tailwind CSS
- **Backend** : Supabase (PostgreSQL + Auth + Storage + Realtime)
- **PWA** : vite-plugin-pwa + Service Workers
- **State** : Zustand (auth + panier)

## Configuration Supabase

- **Projet** : FirasDelivry
- **URL** : `https://gkzrfpnrrplkhavrizbi.supabase.co`
- **Région** : eu-west-1 (Irlande)

## Installation

```bash
# 1. Installer les dépendances
npm install

# 2. Lancer en développement
npm run dev

# 3. Build production
npm run build
```

## Variables d'environnement (.env)

```env
VITE_SUPABASE_URL=https://gkzrfpnrrplkhavrizbi.supabase.co
VITE_SUPABASE_ANON_KEY=<anon_key>
```

## 👥 Créer le Super Admin (Firas)

1. Allez sur [Supabase Auth Dashboard](https://supabase.com/dashboard/project/gkzrfpnrrplkhavrizbi/auth/users)
2. Créez un utilisateur avec votre email
3. Dans **Table Editor → profiles**, trouvez votre ligne
4. Changez `role` de `client` à `super_admin`
5. Connectez-vous → vous aurez accès au `/admin`

## 🍽️ Créer un Restaurateur

1. L'utilisateur s'inscrit normalement sur l'app
2. Dans `/admin/users`, changez son rôle en `restaurateur`
3. Dans `/admin/restaurants`, assignez-le comme manager d'un restaurant
4. Il peut maintenant accéder à `/restaurant-dashboard`

## Structure des pages

| Route | Accès | Description |
|-------|-------|-------------|
| `/` | Client | Catalogue restaurants |
| `/restaurant/:id` | Client | Menu + commande |
| `/cart` | Client | Panier + checkout |
| `/orders` | Client | Mes commandes + tracking temps réel |
| `/orders/:id` | Client | Détail commande + live tracking |
| `/profile` | Client | Profil utilisateur |
| `/restaurant-dashboard` | Restaurateur | Vue d'ensemble |
| `/restaurant-dashboard/menu` | Restaurateur | Gestion menu |
| `/restaurant-dashboard/orders` | Restaurateur | Gestion commandes temps réel |
| `/admin` | Super Admin | KPIs globaux |
| `/admin/restaurants` | Super Admin | CRUD restaurants |
| `/admin/users` | Super Admin | Gestion utilisateurs + rôles |
| `/admin/orders` | Super Admin | Toutes les commandes |

## Déploiement

```bash
npm run build
# Déployer le dossier /dist sur Vercel, Netlify, ou un VPS
```

### Vercel (recommandé)
```bash
npm i -g vercel
vercel --prod
```

## Fonctionnalités Realtime

Les commandes sont suivies en temps réel via Supabase Realtime (PostgreSQL CDC) :
- Le client voit le statut se mettre à jour instantanément
- Le restaurateur voit les nouvelles commandes arriver en direct
- Aucun rechargement de page nécessaire
