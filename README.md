# KUZAN STORE — Plateforme E-Commerce & Réseau de Partenaires (Tunisie)

> **KUZAN STORE** est une plateforme tunisienne intelligente de **Social Commerce & E-Commerce (Paiement à la livraison / COD)** combinant une boutique centrale, un réseau de partenaires indépendants sans stock (**KUZAN PARTNERS**), et un centre de contrôle complet (**KUZAN ADMIN**).

---

## Table des matières

1. [Vision & Fonctionnalités complètes](#1-vision--fonctionnalités-complètes)
2. [Architecture technique & Structure du projet](#2-architecture-technique--structure-du-projet)
3. [Démarrage rapide en local (5 minutes)](#3-démarrage-rapide-en-local-5-minutes)
4. [Comptes de démonstration inclus](#4-comptes-de-démonstration-inclus)
5. [Comment connecter la base de données Supabase (PostgreSQL + RLS)](#5-comment-connecter-la-base-de-données-supabase-postgresql--rls)
6. [Comment déployer sur Vercel et lier le domaine kuzan.tn](#6-comment-déployer-sur-vercel-et-lier-le-domaine-kuzantn)
7. [Sécurité, Isolation des données & Sauvegardes](#7-sécurité-isolation-des-données--sauvegardes)
8. [Feuille de route (Évolutions futures)](#8-feuille-de-route-évolutions-futures)

---

## 1. Vision & Fonctionnalités complètes

### A. KUZAN STORE — Boutique Principale (`/`, `/product/[slug]`, `/track`)
- **Bilingue Français (LTR) & العربية (RTL)** avec bouton de bascule instantané et design **Mobile-First**.
- **Catalogue complet** : catégories, recherche instantanée, badges stock disponible / stock limité / rupture automatique.
- **Commande rapide COD (Paiement à la livraison)** :
  - Calcul automatique des frais de livraison sur les **24 gouvernorats tunisiens** (`Tunis` à `Tataouine`).
  - Application automatique des offres **Achetez 2 / 3**, **Ventes Flash**, et **Codes Promo** (ex: `KUZAN10`).
  - Bouton de commande / confirmation directe via **WhatsApp**.
- **Suivi de commande (`/track`)** : recherche par numéro de commande (`KZN-YYYYMMDD-XXXX`) ou numéro de téléphone, avec affichage visuel des étapes.

### B. KUZAN PARTNERS — Réseau de Bailleurs / Partenaires (`/[slug]`, `/partners/register`, `/partner`)
- **Boutique personnelle sans stock** : après validation de l'administration, chaque partenaire obtient son lien unique :
  - `kuzan.tn/mohamed`
  - `kuzan.tn/sara`
  - `kuzan.tn/ahmed`
- **Attribution fiable (Cookie 14 jours)** : toute commande issue du lien du partenaire (ou d'un lien produit `?ref=slug`) est automatiquement attribuée à son compte.
- **Tableau de bord Partenaire (`/partner`)** :
  - Lien boutique personnel + partage 1-clic WhatsApp / réseaux sociaux.
  - Catalogue des produits avec **commission par produit** et **créatifs publicitaires prêts à poster** (visuels + textes/captions avec lien intégré).
  - Suivi des commandes apportées (**numéro du client masqué** `** *** 902` pour protéger la base client KUZAN).
  - **Grand Livre automatique des commissions** :
    - `En attente (Pending)` : commande en cours.
    - `Éligible / Acquise (Eligible)` : validée automatiquement dès que la commande passe à **Paiement reçu**.
    - `Annulée (Voided)` : annulée automatiquement si la commande est annulée ou retournée.
    - `Déjà payé (Paid)` & `Reste à retirer (Remaining)` + historique complet des retraits (`D17`, `Virement bancaire`, `Espèces`).
- **Confidentialité stricte** : le partenaire ne voit **jamais** les prix d'achat (`cost_price`), les fournisseurs, les marges de KUZAN, ni les données des autres partenaires.

### C. KUZAN ADMIN — Centre de Contrôle (`/admin`)
- **Cycle de vie complet des commandes** :
  `Nouvelle commande → À confirmer → Confirmée → Transmise au fournisseur → En livraison → Livrée → Paiement reçu`
  + états d'exception : `Pas de réponse`, `Annulée`, `Retournée` (avec motif obligatoire et restitution automatique du stock).
- **Bouclier Anti-Commandes Fictives (Anti-Fake COD)** :
  - Normalisation des numéros tunisiens (8 chiffres sans `+216`).
  - Alerte automatique en cas de **numéro dupliqué dans les dernières 48h**.
  - Alerte rouge en cas de **commande précédente annulée ou retournée** sur le même numéro.
  - Alerte sur les commandes COD à montant élevé.
  - **Bouton WhatsApp 1-clic** générant le message de confirmation pré-rempli avec les infos du client et le total COD.
- **Gestion des Partenaires & Paiements** : approbation / suspension des demandes, vue complète des soldes, enregistrement des paiements (`D17` / `Virement` / `Espèces`) avec calcul automatique du solde restant.
- **Gestion Produits, Multi-Fournisseurs & Stock** : prix d'achat, prix de vente, commission fixe (DT) ou pourcentage (%), stock disponible et stock réservé.
- **Offres, Packs & Codes Promo** : création de codes promo et d'offres avec commission spéciale partenaire.
- **Finances, Classements & Export Excel** :
  - Chiffre d'affaires encaissé, profit net réel (après coûts produits, commissions et dépenses).
  - Gestion des dépenses (Publicité, retours transporteur, emballage, salaires...).
  - Classement Top Produits & Top Partenaires.
  - **Permissions par rôle** (`super_admin`, `admin`, `confirmateur`, `stock_manager`, `finance`).
  - **Export Excel réel (`.xlsx`)** en 3 onglets : *Commandes*, *Partenaires*, *Produits*.

---

## 2. Architecture technique & Structure du projet

| Couche | Technologie |
| :--- | :--- |
| **Framework Full-Stack** | Next.js 15 (App Router) + React 19 + TypeScript |
| **Design & i18n** | Tailwind CSS v4 + Lucide Icons + Bilingue FR (LTR) / AR (RTL) |
| **Base de données (Production)** | PostgreSQL via **Supabase** + Row Level Security (RLS) |
| **Base de données (Démo Locale)** | Persistence JSON atomique (`data/kuzan-db.json`, auto-créée au 1er lancement) |
| **Export Excel** | SheetJS (`xlsx`) |
| **Hébergement recommandé** | Vercel + Cloudflare DNS/WAF + Domaine `.tn` |

### Arborescence des fichiers clés

```text
kuzan-store/
├── supabase/
│   └── migrations/
│       └── 001_initial_schema.sql   # Schéma PostgreSQL complet (13 tables) + RLS + Index
├── src/
│   ├── lib/
│   │   ├── types.ts                 # Types TypeScript (Orders, Partners, Ledger, Offers...)
│   │   ├── tunisian-data.ts         # 24 gouvernorats, frais livraison, statuts, normalisation tél.
│   │   ├── i18n.ts                  # Dictionnaire Français / العربية
│   │   ├── auth.ts                  # Cookies signés HMAC-SHA256 + contrôle des rôles (RBAC)
│   │   └── db.ts                    # Moteur métier : commandes, stock, ledger, anti-fraude, analytics
│   ├── components/
│   │   ├── KuzanLogo.tsx            # Logo vectoriel KUZAN STORE
│   │   ├── LanguageContext.tsx      # Gestion FR/AR + bascule automatique dir="rtl"/"ltr"
│   │   ├── Navbar.tsx               # Barre de navigation responsive par rôle
│   │   ├── OrderModal.tsx           # Formulaire COD rapide avec calcul gouvernorat + promo
│   │   ├── StorefrontView.tsx       # Vue réutilisable pour Boutique principale & Boutiques Partenaires
│   │   └── ProductDetailView.tsx    # Page produit détaillée avec checkout intégré
│   └── app/
│       ├── page.tsx                 # Boutique principale (/)
│       ├── [partnerSlug]/page.tsx   # Boutique partenaire dynamique (/mohamed, /sara...)
│       ├── product/[slug]/page.tsx  # Page produit (/product/...)
│       ├── track/page.tsx           # Suivi commande (/track)
│       ├── login/page.tsx           # Connexion + accès démo 1-clic (/login)
│       ├── partners/register/       # Inscription partenaire (/partners/register)
│       ├── partner/page.tsx         # Dashboard Partenaire (/partner)
│       ├── admin/page.tsx           # Dashboard Admin (/admin)
│       └── api/
│           ├── auth/                # login, logout, me
│           ├── catalog/             # Catalogue public sécurisé (sans prix d'achat)
│           ├── orders/              # Création COD, suivi public
│           ├── partner-ref/         # Pose du cookie d'attribution partenaire (14 jours)
│           ├── partners/            # register, me (données strictement isolées)
│           └── admin/               # overview, orders/[id], partners, products, resources, export (.xlsx)
├── .env.example                     # Modèle des variables d'environnement
└── package.json
```

---

## 3. Démarrage rapide en local (5 minutes)

### Prérequis
- **Node.js 18+** (recommandé : Node 20 ou 22+)
- **npm**

### Installation et lancement

```bash
# 1. Cloner le dépôt
git clone https://github.com/AidoudiMohamedNidhal/YassinePro.git
cd YassinePro

# 2. Installer les dépendances
npm install

# 3. (Optionnel) Copier le fichier d'environnement
cp .env.example .env.local

# 4. Lancer le serveur de développement
npm run dev
```

Ouvrez ensuite **[http://localhost:3000](http://localhost:3000)** dans votre navigateur.

> **Note :** Au premier lancement, la plateforme génère automatiquement `data/kuzan-db.json` avec des produits, partenaires, commandes et données de test réalistes. Pour réinitialiser les données de démo à tout moment, supprimez simplement le fichier `data/kuzan-db.json`.

### Scripts disponibles

```bash
npm run dev        # Serveur de développement (http://localhost:3000)
npm run typecheck  # Vérification TypeScript stricte
npm run build      # Compilation production optimisée
npm run start      # Lancement du build de production
```

---

## 4. Comptes de démonstration inclus

Rendez-vous sur **[http://localhost:3000/login](http://localhost:3000/login)** (des boutons d'accès en 1 clic sont aussi disponibles sur la page) :

| Rôle | Email | Mot de passe | Espace |
| :--- | :--- | :--- | :--- |
| **Super Admin (Direction)** | `admin@kuzan.tn` | `kuzan2026` | `/admin` (accès total + finances + Excel) |
| **Confirmateur (Call Center)** | `confirm@kuzan.tn` | `kuzan2026` | `/admin` (commandes & stock, sans coûts/profits) |
| **Partenaire Mohamed** | `mohamed@partner.tn` | `partner123` | `/partner` & boutique `/mohamed` |
| **Partenaire Sara** | `sara@partner.tn` | `partner123` | `/partner` & boutique `/sara` |
| **Partenaire en attente** | `ahmed@partner.tn` | `partner123` | À approuver dans `/admin` → onglet *Partenaires* |

**Exemples de suivi de commande (`/track`) :** `KZN-20261225-1004`, `KZN-20261220-1001`, ou téléphone `58112334`.
**Code promo actif de test :** `KUZAN10` (-10%).

---

## 5. Comment connecter la base de données Supabase (PostgreSQL + RLS)

Le projet fonctionne immédiatement en mode local (`data/kuzan-db.json`) pour tester et personnaliser rapidement. Pour passer en **production sur Supabase PostgreSQL**, suivez ces étapes :

### Étape 1 — Créer votre projet Supabase (100% propriété KUZAN)
1. Créez un compte sur [supabase.com](https://supabase.com) avec l'email officiel de KUZAN.
2. Cliquez sur **New Project**, nommez-le `kuzan-store`, définissez un mot de passe robuste et choisissez la région la plus proche de la Tunisie (**Europe West — Paris ou Frankfurt**).

### Étape 2 — Exécuter la migration SQL & les règles de sécurité (RLS)
1. Dans le tableau de bord Supabase, ouvrez **SQL Editor → New Query**.
2. Copiez l'intégralité du fichier **`supabase/migrations/001_initial_schema.sql`** et cliquez sur **Run**.
3. Cela crée automatiquement les **13 tables**, les index de performance, les vues sécurisées et toutes les **politiques Row Level Security (RLS)** :
   - `profiles`, `partners`, `governorates`, `suppliers`, `categories`, `products`, `offers`
   - `orders`, `order_items`, `order_status_history`
   - `commission_ledger`, `payouts`, `expenses`

### Étape 3 — Configurer les variables d'environnement (`.env.local`)
Dans Supabase, allez dans **Project Settings → API** (ou **Data API**) puis créez `.env.local` à la racine du projet :

```env
NEXT_PUBLIC_SITE_URL=https://kuzan.tn
NEXT_PUBLIC_WHATSAPP_NUMBER=216XXXXXXXX
KUZAN_SESSION_SECRET=generez-une-chaine-aleatoire-de-64-caracteres

NEXT_PUBLIC_SUPABASE_URL=https://VOTRE-PROJET.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=VOTRE_CLE_PUBLIQUE
SUPABASE_SECRET_KEY=VOTRE_CLE_SECRETE_SERVEUR
```

> ⚠️ **Important :** Ne commitez **jamais** `.env.local` ni `SUPABASE_SECRET_KEY` dans GitHub. Le fichier `.gitignore` protège déjà `.env*.local`.

### Étape 4 — Activer le driver Supabase dans le code
Installez le SDK officiel :
```bash
npm install @supabase/supabase-js @supabase/ssr
```
Puis branchez les fonctions de `src/lib/db.ts` et `src/lib/auth.ts` sur le client Supabase (les routes API `/api/*` et toute l'interface graphique restent inchangées).

---

## 6. Comment déployer sur Vercel et lier le domaine `kuzan.tn`

1. **Hébergement sur Vercel :**
   - Connectez-vous sur [vercel.com](https://vercel.com) avec votre compte GitHub.
   - Cliquez sur **Add New → Project** et importez le dépôt `AidoudiMohamedNidhal/YassinePro`.
   - Dans **Environment Variables**, ajoutez toutes les clés de votre `.env.local`.
   - Cliquez sur **Deploy** : votre site est en ligne avec SSL/HTTPS automatique.
2. **Configuration du domaine `kuzan.tn` :**
   - Achetez `kuzan.tn` auprès d'un registraire tunisien agréé (ATI / Oxahost / OVH / Topnet).
   - Dans Vercel : **Project Settings → Domains → Add `kuzan.tn` et `www.kuzan.tn`**.
   - Ajoutez les enregistrements DNS (`A` et `CNAME`) fournis par Vercel dans votre gestionnaire DNS (ou Cloudflare pour profiter gratuitement du pare-feu WAF / anti-DDoS).
   - Toutes les boutiques partenaires fonctionneront automatiquement sur `https://kuzan.tn/mohamed`, `https://kuzan.tn/sara`, etc.

---

## 7. Sécurité, Isolation des données & Sauvegardes

- **Zéro fuite de données confidentielles :** les prix d'achat (`costPriceMillimes`), marges nettes, fournisseurs et numéros complets des clients sont filtrés côté serveur avant tout envoi aux partenaires ou au public.
- **Sessions sécurisées :** cookies `HttpOnly`, `SameSite=Lax`, signés en **HMAC-SHA256**.
- **PostgreSQL RLS :** double couche de sécurité directement au niveau de la base de données dans `001_initial_schema.sql`.
- **Sauvegardes (Production) :** activer **Daily Backups / Point-in-Time Recovery (PITR)** sur Supabase Pro (~25 $/mois dès le lancement commercial), complété par des exports Excel réguliers depuis `/admin`.
- **Propriété 100% KUZAN :** le dépôt GitHub, le domaine `.tn`, l'hébergement Vercel et la base Supabase appartiennent exclusivement aux comptes de KUZAN.

---

## 8. Feuille de route (Évolutions futures)

La base de données et l'architecture sont déjà préparées pour la **Phase 2** :
- [ ] Personnalisation visuelle avancée de chaque boutique partenaire (colonne `theme_config` déjà présente).
- [ ] Connexion API directe aux sociétés de livraison tunisiennes (Aramex, First Delivery, Droppex, Navex...).
- [ ] Synchronisation automatique des stocks fournisseurs via API (`api_config` déjà prévu dans `suppliers`).
- [ ] Automatisation complète WhatsApp Cloud API (messages automatiques à chaque changement de statut).
- [ ] Application mobile (Flutter / React Native) connectée aux mêmes endpoints API.
- [ ] Outils IA de génération de descriptions produits et scripts publicitaires pour les partenaires.
